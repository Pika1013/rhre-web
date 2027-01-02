import { loadRemix, loadRemixJSON, emptyRemixJSON, cleanName, isMulti, DEFAULT_DB_COMMIT, TempoMap, subtitleKind, roundSemi } from './remix.js?v=31';
import { analyzeTempo, tempoPlan, placeExactPlan, placeFromPosition, planStart } from './tempo.js?v=6';
import { AudioEngine, Player, Previewer, renderWav, renderMix, mixEndSec, detectOnset, rhreMusicLeadIn, stretchedBuffer } from './audio.js?v=34';
import { customRegistry, gameFromJSON, parseLenientJSON } from './db.js?v=13';
import { t, setLang, applyStatic, getLang, loadLang, langReady, langPack, tEn, validLang, detectLang, PICK_TEXT, LANGS } from './i18n.js?v=126';
import { EditorView, fmtTime, LABELS, applyTheme, FONT, setCanvasFont, loadIcon, TEX_SIZE_KEY, texSizeOf } from './view.js?v=60';
import { makeZip, readZip } from './zip.js?v=6';
import { PLAYALONG_GAME_ID, PlayalongJudge, WINDOW } from './playalong.js?v=4';
import { openCalibration } from './calib.js?v=42';
import { openTapBeats, alignLabel } from './tapbeats.js?v=40';
import { canRenderFast, canRecord, renderVideoFast, recordVideoRealtime, makeVideoPreview } from './video.js?v=14';
import { CHANGELOG } from './changelog.js?v=136';
import { GAME_NAMES_JA } from './gamenames.js?v=2';
import { RoomClient, newRoomCode, cleanRoomCode, isRoomCode, PEER_COLORS } from './room.js?v=18';
import { SongShare, songHash, canShareSongs } from './songshare.js?v=11';
import { extractMp4Audio } from './mp4audio.js?v=1';
import { guessLang, slantInto } from './translate.js?v=4';
import { DISPLAY_GAME_ID, DISPLAY_TYPE, DISPLAY_KEY, displayOf } from './gamedisplay.js?v=1';

// みんなで編集のリンク（?room=合言葉）で開いたときの合言葉。iPhone の「ホーム画面に追加」の案内にも出す
const LINK_ROOM = (() => { const c = cleanRoomCode(new URLSearchParams(location.search).get('room')); return isRoomCode(c) ? c : ''; })();

const VERSION = '1.57.1';
const t2 = t; // ループの変数名 t と重ならないように
const CUSTOM_GAME_ID = 'custom_web';
// チャットを別のウィンドウに出している間（chatPip）は、そのウィンドウの中の要素も探す
let chatPip = null;
const $ = (id) => document.getElementById(id) || chatPip?.document.getElementById(id) || null;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const isAndroid = /Android/.test(navigator.userAgent);

const engine = new AudioEngine();
const player = new Player(engine);
const previewer = new Previewer(engine);

let remix = null;
let musicFile = null; // { bytes, filename, extension }
let musicBuf = null;
let extraFiles = [];
let fileName = 'remix.rhref';
let mode = 'stopped'; // stopped | playing | paused
let wheelMode = 'pitch'; // ブロックを選んでいるときのホイールで変えるもの（Tab で pitch ⇔ volume。RHRE fresh の ScrollMode）
// 公開の部屋が新しくできたお知らせの状態（再生を止めたときにも見るので、ここで作っておく）
const roomNotice = { timer: 0, last: 0, pending: 0 };
let pausedSec = 0;
let rewound = false; // 0拍目に戻したあと（プレイモードの判定を最初からにする）
let loading = false;
let metronome = false;
let metroOff = false; // メトロノームを裏拍で鳴らす（v1.57.0）
let multiSelect = false;
let armed = null; // 置こうとしているデータモデル（一覧で名前を押したもの）
let sw = null; // わたり鳥を自動で作っているとき（v1.45.0）：{ o: { down, up, pass, fdown, fup, fsucc }, marks: [{ beat, track }] }
let pasteArmed = false; // 貼り付ける場所を待っている
let clipboard = null; // { items: [{ json, dB, dT }], width, height }
let pasteSrc = null; // 今置こうとしているもの（clipboard か、保存したパターン { uuid, name, items, width, height }）
const textureImages = new Map(); // texHash → Image
const undoStack = [];
const redoStack = [];

const SNAPS = [[1, '1'], [0.5, '1/2'], [0.25, '1/4'], [0.125, '1/8'], [0.0625, '1/16'], [0.03125, '1/32']];
// 3 連符の目盛り（v1.33.0。本人「スナップに 1/6 と 1/12 を追加して欲しい。現在あるスナップの表の下に横線を追加して、その下に」）
// 1/24 は v1.35.0（本人「Snap 1/24 も 1/12 の右に入れて」）
const SNAPS3 = [[1 / 6, '1/6'], [1 / 12, '1/12'], [1 / 24, '1/24']];

// 並び：シリーズ → 保存したパターン → 特殊 → 使用中・お気に入り・最近・カスタム（検索は右端に固定）
const SERIES_TABS = [
  ['tengoku', 'GBA'], ['ds', 'DS'], ['fever', 'Wii'], ['megamix', '3DS'], ['groove', 'Groove'], ['side', 'サイド'],
  ['other', 'その他'], ['stored', '保存したパターン'], ['special', '特殊'], // 保存したパターンは本人の希望で「その他」と「特殊」の間
  ['used', '使用中'], ['fav', 'お気に入り'], ['recent', '最近'], ['custom', 'カスタム'],
];
let gamesIndex = [];

// ゲーム名：設定の「ゲーム名」が日本語なら日本語に（無い名前は英語のまま）
const gname = (en) => (settings.gameNamesJa && en && GAME_NAMES_JA[en]) || en;
// 検索用：カタカナをひらがなにそろえて小文字に（「からて」でも「カラテ家」が見つかるように）
const kana = (s) => String(s || '').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
// プレイアロングの例（「Fillbots, Screwbot Factory」など）の中のゲーム名。(GBA) などを外した名前でも引けるように
const GAME_BASE_JA = (() => {
  const strip = (x) => x.replace(/\s*\((GBA|DS|Wii|3DS|Wii\/3DS|Switch)\)$/, '');
  const m = new Map();
  for (const [en, ja] of Object.entries(GAME_NAMES_JA)) {
    const b = strip(en);
    if (b === en) continue;
    const j = strip(ja);
    m.set(b, m.has(b) && m.get(b) !== j ? null : j); // シリーズで日本語の名前が違うものは使わない
  }
  return m;
})();
function gnameText(text) {
  if (!settings.gameNamesJa || !text) return text;
  return text.split(', ').map((part) => {
    let best = '';
    for (const en of [...Object.keys(GAME_NAMES_JA), ...GAME_BASE_JA.keys()]) {
      if (en.length > best.length && part.startsWith(en) && /^($| |")/.test(part.slice(en.length)) && (GAME_NAMES_JA[en] || GAME_BASE_JA.get(en))) best = en;
    }
    return best ? (GAME_NAMES_JA[best] || GAME_BASE_JA.get(best)) + part.slice(best.length) : part;
  }).join(', ');
}

// 設定（ブラウザに保存）。lang はミニゲームの言語違い（声）をどれで出すか
const SETTINGS_KEY = 'rhre-web-settings';
const settings = (() => {
  try { return { lang: 'ja', ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch (_) { return { lang: 'ja' }; }
})();
// この端末で無音の <audio> がないと鳴らなかったことがあれば、次からも使う
if (settings.keepAlive) engine.useKeepAlive = true;
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) { /* 保存できない環境 */ } }
// 画面の言語（まだ選んでいない人は、ブラウザの言語に近いもの）
const uiLang = () => validLang(settings.uiLang) || (settings.uiLangChosen ? 'ja' : detectLang());
// ミニゲームの声の言語（設定の「ミニゲームの言語」にある言語だけ。中国語の声は無いので日本語）
const VOICE_LANGS = ['ja', 'en', 'ko', 'es', 'fr', 'it', 'de'];
const voiceLangFor = (l) => (VOICE_LANGS.includes(l) ? l : 'ja');
// 日本語・英語以外の訳は別のファイル。最初の画面を出す前に読み込む（つながらないときは 4 秒で諦めて英語で出し、届いたら切り替える）
let langLate = null;
if (!langReady(uiLang())) {
  const want = uiLang();
  const p = loadLang(want);
  if (!(await Promise.race([p, new Promise((r) => setTimeout(() => r(false), 4000))]))) langLate = p.then((ok) => ok && want);
}
setLang(uiLang()); // 案内画面（renderGate）などは applySettings より前に作るので、先に決めておく
let currentTab = 'used';
let playMode = false; // プレイモード（ボタンのキューに合わせて押して遊ぶ）
let judge = null;
let shownGame = null;

const view = new EditorView($('view'), {
  // プレイモード中とプレゼンテーション中は、トラックを編集できない（見る・スクロールだけ）
  canEdit: () => !!remix && mode !== 'playing' && !loading && !presenting && !playMode,
  // 再生位置（緑の旗）だけは、プレイモード中も動かせる
  canMovePlayback: () => !!remix && mode !== 'playing' && !loading && !presenting,
  // プレイモード中はトラックを上下に動かさない
  lockY: () => playMode,
  iconsOnly: () => presenting, // プレゼンテーション中はブロックの文字を出さず、ゲームのアイコンだけ
  playalongLabel: (e) => (getLang() !== 'ja' ? `Playalong ${e.name}` : objName(e.o)),
  isStretchable: (e) => !!remix && remix.isStretchable(e),
  onSelect: (ent, additive) => { if (!presenting && !playMode) selectEntity(ent, additive); },
  onPlace: (beat, track) => { if (playMode) return; pasteArmed ? pasteAt(beat, track) : placeArmed(beat, track); },
  validateMove: (dB, dT, copy) => (copy ? copyMoveValid(dB, dT) : moveValid(dB, dT) && tempoMovePlan(dB).ok),
  onMove: (dB, dT) => doMove(dB, dT),
  // ここからはマウス（RHRE fresh のパソコン版と同じ操作）
  onCopyMove: (dB, dT) => { if (!presenting && !playMode) copyMove(dB, dT); },
  onDeleteSelection: () => { if (!presenting && !playMode) deleteSelection(); },
  onWheelPitch: (dir) => {
    if (!remix || mode === 'playing' || playMode || presenting || loading) return;
    if (wheelMode === 'volume') changeVolume(dir * 5); else changeSemitone(dir); // 音量は 5% ずつ（RHRE fresh と同じ）
  },
  onEntityContext: (ent) => {
    if (presenting || playMode || mode === 'playing') return;
    if (ent.type === 'subtitleEntity') openTextEditor(ent);
    else if (ent.type === 'textureEntity') pickTexture(ent);
    else if (ent.type === DISPLAY_TYPE) openDisplayEditor(ent);
  },
  onRevealGame: (ent) => { if (!presenting && ent.game && !ent.game.id.startsWith('special') && ent.game.id !== DISPLAY_GAME_ID) showGameList(ent.game, ent.o); },
  validateResize: (ent, b, w) => !remix.collides(b, ent.track, w, ent.height, new Set([ent])),
  onResize: (ent, b, w) => {
    if (remix.collides(b, ent.track, w, ent.height, new Set([ent]))) { toast(t('ほかのブロックと重なるので、その長さにはできません'), 2500); return; }
    if (edit(() => { ent.beat = b; ent.width = w; })) setStatus(describe(ent));
  },
  onSetPlaybackStart: (beat) => {
    if (!remix) return;
    remix.playbackStart = beat;
    if (mode === 'playing') {
      const sec = remix.tempo.b2s(beat);
      startPlayback(sec);
      // プレイモードで途中に飛んだら、判定をそこからやり直す
      if (playMode) { resetJudge(); judge?.skipBefore(sec - 0.05); }
    }
    else { mode = 'stopped'; updateButtons(); updateTimebox(remix.tempo.b2s(beat), beat); }
    view.dirty = true;
    scheduleAutosave();
  },
  onMarkerTap: (beat, snapped, tol, additive) => {
    if (playMode) return;
    // 複数選択中（マウスは Shift）にテンポの印をタップ → 選ぶ・外す（v1.28.0）
    const tk = (multiSelect || additive) && remix && !presenting ? remix.near(remix.tempoTrackers, beat, tol) : null;
    if (tk) { toggleTempoSel(tk.beat); return; }
    openMarker(beat, snapped, tol);
  },
  onMarkerGrab: (kind) => setStatus(t(kind === 'tempo' ? 'テンポの印をつかみました。左右に動かしてください' : '音量の印をつかみました。左右に動かしてください')),
  validateMarkerMove: (kind, from, to) => !!remix && (kind === 'tempo' && tempoGroupDrag(from)
    ? tempoMovePlan(to - from).ok
    : !(kind === 'tempo' ? remix.tempoTrackers : remix.musicVolumes).some((m) => Math.abs(m.beat - to) < 1e-6 && Math.abs(m.beat - from) > 1e-6)),
  onMoveMarker: (kind, from, to) => moveMarker(kind, from, to),
  onTimeSigTap: (box) => { if (!playMode) openTsEditor(box); },
  isMultiSelect: () => multiSelect,
  onBoxStart: () => { multiSelect = true; updateCtxbar(); setStatus(t('範囲を指でなぞって選んでください')); },
  onBoxSelect: (hits, additive, opts = {}) => {
    if (!additive) { view.selection.clear(); view.tempoSel.clear(); }
    // 枠がテンポの段に届いていれば、その範囲のテンポの変更も（v1.28.0）
    for (const b of opts.tempos || []) {
      const had = view.isTempoSelected(b);
      if (opts.invert && had) dropTempoSel(b); else if (!had) view.tempoSel.add(b);
    }
    // 一部に触れたまとまりは全部。マウスで Ctrl を押していれば反転（選んでいるものは外す）
    const all = new Set();
    for (const h of hits) for (const m of groupMembers(h)) all.add(m);
    for (const m of all) { if (opts.invert && view.selection.has(m)) view.selection.delete(m); else view.selection.add(m); }
    // 指の範囲選択は、続けて選べる「複数選択」にする。マウスは RHRE fresh と同じく、次のクリックで選び直す
    if ((hits.length || opts.tempos?.length) && !opts.mouse) multiSelect = true;
    view.dirty = true;
    updateCtxbar();
    setStatus(selectionText());
  },
  textureImage: (ent) => textureImages.get(ent.extra?.texHash) || null,
  displayLabel: (ent) => displayLabelOf(ent),
  onSetMusicStart: (beat) => {
    if (!remix || playMode) return;
    if (roomStartLocked()) { roomStartLockedToast(); view.dirty = true; return; }
    // 秒を丸めると目盛りから少しずれるので、そのままの値で持つ
    const sec = remix.tempo.b2s(beat);
    // 自動検出で置いたテンポの変更も、曲と一緒に動かす（手で置いたテンポは動かさない）
    if (edit(() => { remix.musicStartSec = sec; remix.relocateAutoTempos(musicBuf?.rhreLeadIn || 0); })) setStatus(t('音楽開始を {t} にしました（元に戻すボタンで戻せます）', { t: fmtTime(sec) }));
  },
  onFlagTap: () => { setStatus(t('赤い旗（音楽開始）は、横にドラッグすると動かせます')); },
});

// ---------------------------------------------------------------- 表示まわり

function setStatus(text) { $('statusText').textContent = text; }

// ステータスバーの基本表示（編集のたびに数え直す）
let loadWarn = '';
let loadMissingN = 0;
function setLoadWarn(missing, failed) {
  const notes = [];
  if (missing) notes.push(t('見つからない ID {n} 件', { n: missing }));
  if (failed) notes.push(t('読めなかった音 {n} 件', { n: failed }));
  loadWarn = notes.length ? ' ／ ' + t('注意：{list}', { list: notes.join(getLang() === 'ja' ? '・' : ', ') }) : '';
}
function summaryText() {
  if (!remix) return '';
  return `${fileName} ／ ${fmtTime(remix.durationSec)} ／ ${t('ミニゲーム {g} 種・ブロック {n} 個', { g: usedGames().length, n: remix.entities.length })}${loadWarn}`;
}

let toastTimer = 0;
// お知らせは、タップするとすぐ消える
$('toast').addEventListener('pointerdown', (e) => { e.stopPropagation(); clearTimeout(toastTimer); $('toast').hidden = true; });
function toast(msg, ms = 6000, kind = '') {
  const el = $('toast');
  el.textContent = msg;
  el.className = kind;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

function showLoading(title, msg, frac) {
  $('loading').hidden = false;
  $('loadTitle').textContent = title;
  $('loadMsg').textContent = msg;
  $('loadMsg').classList.remove('err');
  $('loadBar').style.width = `${Math.round((frac ?? 0) * 100)}%`;
}

// 失敗したときの画面：何が起きたか（原因）と、詳しい情報
let errAfter = null;
function showErrorBox(title, cause, err, after) {
  $('loading').hidden = true;
  $('errTitle').textContent = title;
  $('errMsg').textContent = cause;
  const detail = err ? `${err.name && err.name !== 'Error' ? err.name + ': ' : ''}${err.message || String(err)}` : '';
  $('errDetail').textContent = detail ? `${t('詳しい情報')}：${detail}` : '';
  $('errDetail').hidden = !detail;
  errAfter = after || null;
  $('errModal').hidden = false;
}
$('errOk').addEventListener('click', () => {
  $('errModal').hidden = true;
  const f = errAfter;
  errAfter = null;
  f?.();
});
function showError(msg) { showErrorBox(t('開けませんでした'), msg, null, () => { if (!remix) newRemix(); }); }

// ファイルの先頭を見て、中身の種類を当てる
function sniffFile(bytes) {
  const b = bytes || new Uint8Array(0);
  const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (!b.length) return 'empty';
  if (b[0] === 0x50 && b[1] === 0x4b) return 'zip';
  if (at(0, 'ID3') || at(0, 'OggS') || at(0, 'fLaC') || (at(0, 'RIFF') && at(8, 'WAVE')) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio';
  if (at(4, 'ftyp')) return 'audio';
  if ((b[0] === 0x89 && at(1, 'PNG')) || (b[0] === 0xff && b[1] === 0xd8) || at(0, 'GIF8') || (at(0, 'RIFF') && at(8, 'WEBP'))) return 'image';
  if (at(0, '%PDF')) return 'pdf';
  for (let i = 0; i < Math.min(b.length, 64); i++) {
    if (b[i] === 0x7b || b[i] === 0x5b) return 'json';
    if (![0x20, 0x09, 0x0a, 0x0d, 0xef, 0xbb, 0xbf].includes(b[i])) break;
  }
  return 'unknown';
}
const isNetworkError = (e) => !navigator.onLine || /Failed to fetch|Load failed|NetworkError|network|を取得できません/i.test(`${e?.name} ${e?.message}`);
// 開けなかった理由を、分かる言葉に
function loadErrorCause(e, bytes) {
  const kind = bytes ? sniffFile(bytes) : null;
  if (kind === 'empty') return t('ファイルが空です（0 バイト）。保存やコピーが途中で止まった可能性があります。');
  if (kind === 'audio') return t('これは音楽（音声）ファイルです。音楽はメニューの「音楽を選ぶ」から読み込んでください。');
  if (kind === 'image') return t('これは画像ファイルです。RHRE fresh か RHRE Web で保存した .rhref ファイルを選んでください。');
  if (kind === 'pdf' || kind === 'json' || kind === 'unknown') return t('このファイルは .rhref（ZIP 形式）ではありません。RHRE fresh か RHRE Web で保存した .rhref ファイルを選んでください。');
  const msg = `${e?.message || ''}`;
  if (/RHRE2/.test(msg)) return t('RHRE2 の古い形式のファイルです。RHRE Web では開けません（RHRE3 / RHRE fresh で保存し直してください）。');
  if (/remix\.json/.test(msg)) return t('.rhref の中にリミックスのデータ（remix.json）がありません。別のアプリの ZIP か、壊れたファイルです。');
  if (e instanceof SyntaxError || /JSON/.test(msg)) return t('リミックスのデータ（remix.json）が壊れていて読めません。');
  if (/圧縮形式/.test(msg)) return t('この .rhref は、RHRE Web が読めない方法で圧縮されています。RHRE fresh で開いて保存し直すと開けるかもしれません。');
  if (isNetworkError(e)) return t('ミニゲームのデータをダウンロードできませんでした。インターネットにつながっているか確かめて、もう一度開いてください。');
  if (kind === 'zip') return t('ファイルが壊れているか、途中で切れています（ZIP を展開できませんでした）。');
  return t('読み込みの途中で問題が起きました。');
}
// iPhone のファイルに同じ名前があると「名前.rhref 2」のように拡張子の後ろに番号が付くので、「名前 2.rhref」に直す
function normalizeRemixName(name) {
  let n = String(name || '').trim() || 'remix.rhref';
  const m = /^(.*)\.rhref\s*\(?(\d+)\)?$/i.exec(n);
  if (m) n = `${m[1]} ${m[2]}.rhref`;
  n = n.replace(/\.rhref\s*\(?(\d+)\)?\.rhref$/i, ' $1.rhref').replace(/\.rhref\.(zip|bin|txt|dat)$/i, '.rhref');
  if (!/\.rhref$/i.test(n)) n = `${n.replace(/\.[^.\s]*$/, '')}.rhref`;
  return n;
}

function updateButtons() {
  const ready = !!remix && !loading;
  $('playBtn').disabled = !ready || mode === 'playing';
  $('pauseBtn').disabled = mode !== 'playing';
  $('stopBtn').disabled = mode === 'stopped';
  $('exportBtn').disabled = !ready;
  $('saveBtn').disabled = !ready;
  $('undoBtn').disabled = !ready || !undoStack.length;
  $('redoBtn').disabled = !ready || !redoStack.length;
  document.documentElement.classList.toggle('pa-playing', playMode && mode === 'playing');
  // 編集バーとプレゼンテーションの再生ボタンも同じ状態に
  for (const [c, id] of [['play', 'playBtn'], ['pause', 'pauseBtn'], ['stop', 'stopBtn']]) {
    for (const bar of [$('ctxbar'), $('presentCtl')]) {
      const b = bar.querySelector(`[data-c="${c}"]`);
      if (b) b.disabled = $(id).disabled;
    }
  }
  // 0拍目に戻るボタンはプレゼンテーションモードだけ
  $('presentCtl').querySelector('[data-c="rewind"]').disabled = !ready;
}

function updateTimebox(sec, beat) {
  $('timeText').textContent = fmtTime(sec);
  $('beatText').textContent = `Beat ${beat.toFixed(3)}`;
}

// 今のゲームの表示（プレゼンテーション・動画の左上、トラックの後ろのアイコン）に使う部品
view.displayDeps = { info: gameInfo, look: gameLook, image: (h) => textureImages.get(h) || null };
view.gameBoundaries = !!settings.gameBoundaries;

function describe(ent) {
  const parts = [];
  if (ent.game) parts.push(ent.o?.type === 'playalongEntity' ? t('プレイアロング') : gname(ent.game.name));
  parts.push(objName(ent.o) || ent.name);
  parts.push(t('拍 {b}', { b: +ent.beat.toFixed(3) }));
  if (ent.width) parts.push(t('長さ {w}', { w: +ent.width.toFixed(3) }));
  if (ent.semitone) parts.push(t('音程 {s}', { s: `${ent.semitone > 0 ? '+' : ''}${ent.semitone}` }));
  if (ent.volume !== 100) parts.push(t('音量 {v}%', { v: ent.volume }));
  if (!ent.o) parts.push('（データベースに無い ID）');
  return parts.join(' ／ ');
}

// 「[#FED900]yellow flower[] - launch」の色指定を反映する
// プレイアロングのキューの日本語名と、使われているゲームの例（RHRE fresh の一覧と同じ。ゲーム名は英語のまま）
const PA_TEXT = {
  press_A: ['A を押す', 'Fruit Basket'],
  press_B: ['B を押す', 'Ringside "pose for the fans"'],
  press_A_or_Dpad: ['A/十字を押す', "Shoot-'em-Up, First Contact"],
  press_Dpad: ['十字を押す', 'Blue Bear, Catchy Tune, Sick Beats'],
  press_Dpad_up: ['十字の上を押す', 'Sick Beats'],
  press_Dpad_down: ['十字の下を押す', 'Space Dance "let\'s sit down"'],
  press_Dpad_left: ['十字の左を押す', 'Marching Orders, Sick Beats'],
  press_Dpad_right: ['十字の右を押す', 'Space Dance "and pose"'],
  hold_A: ['A を押さえて離す', 'Fillbots, Screwbot Factory'],
  hold_B: ['B を押さえて離す', 'Flock Step, Super Samurai Slice'],
  hold_Dpad: ['十字を押さえて離す', null],
  releaseAndHold_A: ['A を離して押す', 'Glee Club'],
  releaseAndHold_Dpad: ['十字を離して押す', null],
  longPress_A: ['A を長押し', 'Glee Club transitions'],
  longPress_B: ['B を長押し', 'Samurai Slice (Fever) demon horde'],
  longPress_A_or_Dpad: ['A/十字を長押し', 'Rhythm Tweezers long pull'],
  longPress_Dpad: ['十字を長押し', null],
  longPress_Dpad_up: ['十字の上を長押し', null],
  longPress_Dpad_down: ['十字の下を長押し', null],
  longPress_Dpad_left: ['十字の左を長押し', 'Sweeper Stars Spin'],
  longPress_Dpad_right: ['十字の右を長押し', null],
  touch_tap: ['タッチ', 'Karate Man'],
  touch_flick: ['はじく', 'Rhythm Rally'],
  touch_slide: ['スライド', 'Love Lizards, Love Lab'],
  touch_quick_tap: ['すばやくタッチ', 'Moai Doo-Wop "pah"'],
  touch_tap_and_hold: ['タッチして離す', 'Fillbots'],
  touch_release_and_tap: ['離してタッチ', 'Glee Club'],
  longTap: ['長くタッチ', 'Glee Club transitions'],
};
const paText = (o) => (o?.type === 'playalongEntity' && o.id ? PA_TEXT[o.id.slice(PLAYALONG_GAME_ID.length + 1)] : null);
// 一覧やブロックに出す名前（日本語版ではプレイアロングを日本語に）
function objName(o) {
  if (o?.type === DISPLAY_TYPE) return t('ゲームの表示');
  const pt = paText(o);
  if (pt && getLang() === 'ja') return pt[0];
  return o?.name || o?.id || '';
}
// 一覧の名前の下に灰色で出す、使われているゲームの例
function objExample(o) {
  const pt = paText(o);
  if (!pt) return '';
  if (!pt[1]) return t('ゲームには無い操作');
  return `${t('例：')}${gnameText(pt[1])}`;
}

function richName(name) {
  const frag = document.createDocumentFragment();
  const re = /\[(#[0-9a-fA-F]{6}|[A-Z_]+)?\]/g;
  let last = 0, color = null, m;
  const push = (t) => {
    if (!t) return;
    const s = document.createElement('span');
    s.textContent = t;
    if (color && color.startsWith('#')) s.style.color = color;
    frag.appendChild(s);
  };
  while ((m = re.exec(name))) {
    push(name.slice(last, m.index));
    color = m[1] || null;
    last = re.lastIndex;
  }
  push(name.slice(last));
  return frag;
}

// ---------------------------------------------------------------- 編集の土台（元に戻す・自動保存）

function edit(fn) {
  if (!remix || loading) return false;
  if (playMode) { toast(t('プレイモード中は編集できません。下の段の「やめる」で戻ってから編集してください。'), 3500, 'info'); return false; }
  if (mode === 'playing') { toast(t('再生中は編集できません。■ で止めてから編集してください。'), 3500, 'info'); return false; }
  // 部屋に入る途中（つないでいる間）は、変更がほかの人に届かないので待ってもらう
  if (room.client && !room.active) { toast(t('つないでいます…'), 2000, 'info'); return false; }
  if (evLocked()) { evLockedToast(); return false; }
  const snap = remix.snapshot();
  const ms0 = remix.musicStartSec;
  const r = fn();
  if (r === false) return false;
  // 管理者が「音楽の開始位置は管理者だけ」にしているときは、音楽の開始位置は動かさない（念のため）
  if (remix.musicStartSec !== ms0 && roomStartLocked()) { remix.musicStartSec = ms0; roomStartLockedToast(); }
  remix.rebuild();
  if (room.active) roomLocalEdit(snap);
  else undoStack.push(snap);
  if (undoStack.length > 200) undoStack.shift();
  redoStack.length = 0;
  afterEdit();
  return true;
}

// タイムストレッチの音（基準のテンポの音を、置いた所のテンポに合わせて作り直したもの）を、編集画面が空いている間に
// 1 つずつ作っておく（再生を押したときに待たせないため。再生中は休む）
let stretchWarmTimer = 0;
// ---------------------------------------------------------------- 効果音を少しずつ読む（v1.48.0）
// 開くときは、再生開始の旗から 100 拍ぶんの効果音だけ読み込んで、すぐ使えるようにする。残りは裏で拍の順に読む。
// 再生したら、その位置から先の音をいちばん先に読む。再生が、まだ読めていない所に追いついたら、そこで止めて、読めたら続きから
const SOUND_FIRST_BEATS = 100;
const bgSounds = { gen: 0, queue: [], active: false };
let soundWait = 0; // 読み込みを待って止めている番号（ほかの操作をしたら、続きから再生しない）

// b0〜b1 拍にかかるブロックの音（ランダムの候補・イントロなども）
function soundsNear(b0, b1) {
  const out = new Set();
  const memo = new Map();
  for (const e of remix.entities) {
    if (!e.o || e.beat > b1 || e.beat + Math.max(0, e.width) < b0) continue;
    let us = memo.get(e.o);
    if (!us) memo.set(e.o, (us = remix.soundUrlsOf(e.o)));
    for (const u of us) out.add(u);
  }
  return [...out];
}
// すべての音を、beat から後ろの拍の順（そのあと、beat より前の所を近い順）に
function soundOrderFrom(beat) {
  const ents = remix.entities.filter((e) => e.o);
  const after = ents.filter((e) => e.beat + Math.max(0, e.width) >= beat).sort((a, b) => a.beat - b.beat);
  const before = ents.filter((e) => e.beat + Math.max(0, e.width) < beat).sort((a, b) => b.beat - a.beat);
  const out = new Set();
  const memo = new Map();
  for (const e of [...after, ...before]) {
    let us = memo.get(e.o);
    if (!us) memo.set(e.o, (us = remix.soundUrlsOf(e.o)));
    for (const u of us) out.add(u);
  }
  for (const u of remix.allSoundCues().keys()) out.add(u);
  return [...out];
}
function startBgSounds(urls) {
  const gen = ++bgSounds.gen;
  const db = remix.db;
  bgSounds.queue = urls.filter((u) => !engine.buffers.has(u));
  bgSounds.active = bgSounds.queue.length > 0;
  if (!bgSounds.active) return;
  const worker = async () => {
    while (gen === bgSounds.gen && bgSounds.queue.length) await engine.loadSound(bgSounds.queue.shift(), db);
  };
  Promise.all([0, 1, 2, 3].map(worker)).then(() => {
    if (gen !== bgSounds.gen) return;
    bgSounds.active = false;
    warmStretchSoon();
    const failed = [...remix.allSoundCues().keys()].filter((u) => engine.failedSounds?.has(u)).length;
    if (failed) { setLoadWarn(loadMissingN, failed); if (mode !== 'playing') setStatus(summaryText()); }
  });
}
function stopBgSounds() { bgSounds.gen++; bgSounds.queue = []; bgSounds.active = false; }
// 裏で読む順の、いちばん前に入れる
function bgFront(urls) {
  if (!bgSounds.active) return;
  const want = new Set(urls);
  const inQueue = bgSounds.queue.filter((u) => want.has(u));
  bgSounds.queue = [...urls.filter((u) => inQueue.includes(u)), ...bgSounds.queue.filter((u) => !want.has(u))];
}
// 鳴らす準備ができているか（読めなかった音は鳴らさずに進む。みんなで再生のときは待たない）
const soundReady = (url) => !bgSounds.active || room.together || engine.buffers.has(url) || !!engine.failedSounds?.has(url);
player.isReady = soundReady;
player.onStall = (sec) => waitSoundsThenPlay(sec);
// sec から先の音を読み込むまで止めて、読めたら続きから再生する
async function waitSoundsThenPlay(sec) {
  const id = ++soundWait;
  if (mode === 'playing') pause();
  pausedSec = sec;
  if (mode !== 'paused') mode = 'paused';
  const beat = remix.tempo.s2b(sec);
  view.playhead = beat;
  view.dirty = true;
  updateButtons();
  updateCtxbar();
  const msg = t('効果音を読み込み中です。読み込めたら続きから再生します');
  toast(msg, 60000, 'info');
  bgFront(soundsNear(beat - 2, beat + SOUND_FIRST_BEATS));
  await engine.loadSounds(soundsNear(beat - 2, beat + 16), remix.db);
  if ($('toast').textContent === msg) $('toast').hidden = true;
  if (id !== soundWait || mode !== 'paused' || pausedSec !== sec || !remix) return;
  startPlayback(sec);
}

function warmStretchSoon() {
  clearTimeout(stretchWarmTimer);
  stretchWarmTimer = setTimeout(() => {
    if (!remix) return;
    const list = remix.buildSoundEvents().filter((e) => e.stretch && engine.buffers.has(e.url));
    let i = 0;
    const step = () => {
      if (!remix || i >= list.length) return;
      if (mode === 'playing') { stretchWarmTimer = setTimeout(step, 500); return; }
      const e = list[i++];
      try { stretchedBuffer(engine.context, engine.buffers.get(e.url), e.stretch.tempo, e.stretch.semi); } catch (_) { /* 作れなければ鳴らすときに作る */ }
      stretchWarmTimer = setTimeout(step, 0);
    };
    step();
  }, 800);
}

function afterEdit() {
  remixKeep = true;
  for (const e of [...view.selection]) if (!remix.entities.includes(e)) view.selection.delete(e);
  if (mode === 'paused') { mode = 'stopped'; view.playhead = null; }
  view.dirty = true;
  updateButtons();
  updateCtxbar();
  if (currentTab === 'used' && !$('search').value) renderGrid();
  scheduleAutosave();
  guideCheck();
  warmStretchSoon();
  if (sw) { armed = swNextObj(); setStatus(swHint()); } // 元に戻したときも、次の合図を数え直す
}

function undo() {
  if (!remix || !undoStack.length || playMode) return;
  if (mode === 'playing') { toast(t('再生中は元に戻せません。'), 2500, 'info'); return; }
  if (evLocked()) { evLockedToast(); return; }
  if (room.active) { roomUndo(false); return; }
  redoStack.push(remix.snapshot());
  remix.restore(undoStack.pop());
  view.selection.clear();
  afterEdit();
}

function redo() {
  if (!remix || !redoStack.length || playMode) return;
  if (mode === 'playing') return;
  if (evLocked()) { evLockedToast(); return; }
  if (room.active) { roomUndo(true); return; }
  undoStack.push(remix.snapshot());
  remix.restore(redoStack.pop());
  view.selection.clear();
  afterEdit();
}

// IndexedDB に作業中のリミックスを保存（次に開いたとき続きから）
const store = {
  db: null,
  open() {
    if (this.db) return this.db;
    this.db = new Promise((res, rej) => {
      try {
        const req = indexedDB.open('rhre-web', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      } catch (e) { rej(e); }
    });
    return this.db;
  },
  async get(key) {
    try {
      const db = await this.open();
      return await new Promise((res, rej) => { const r = db.transaction('kv').objectStore('kv').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    } catch (_) { return undefined; }
  },
  async set(key, val) {
    try {
      const db = await this.open();
      await new Promise((res, rej) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error || new Error('aborted'));
      });
      return true;
    } catch (e) {
      storeFailed(key, e);
      return false;
    }
  },
  async keys() {
    try {
      const db = await this.open();
      return await new Promise((res, rej) => { const r = db.transaction('kv').objectStore('kv').getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    } catch (_) { return []; }
  },
  // まとめて書く（[[鍵, 中身], …]。null なら消す）。失敗したら例外を投げる（呼んだ側で知らせる）
  async putMany(pairs) {
    const db = await this.open();
    await new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      const os = tx.objectStore('kv');
      for (const [k, v] of pairs) { if (v == null) os.delete(k); else os.put(v, k); }
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error || new Error('aborted'));
    });
  },
};

// 端末への自動保存に失敗したら、原因を 1 回だけ知らせる（同じ原因で何度も出さない）
let storeWarned = '';
function storeFailed(key, e) {
  console.error('store', key, e);
  const name = e?.name || 'Error';
  if (storeWarned === name) return;
  storeWarned = name;
  const why = name === 'QuotaExceededError'
    ? t('端末の空き容量が足りません。')
    : (name === 'InvalidStateError' || name === 'SecurityError' || name === 'UnknownError')
      ? t('プライベートブラウズなどで、このサイトがデータを保存することを許可されていません。')
      : t('端末にデータを書き込めませんでした。');
  showErrorBox(t('自動保存に失敗しました'), `${why}${t('作業が消えないように、こまめに「保存」で .rhref に保存してください。')}`, e);
}

// ---- タブごとの自動保存（v1.50.0）：本人「みんなで編集のタブと個人のタブを開いていて、個人のタブを閉じたら消えた」。
// 前は自動保存の置き場所が 1 つだけで、同じブラウザのタブどうしで上書きしていた。置き場所（スロット）をタブごとに分ける。
// スロット '' は前からの 'remix'・'music'・'remixBeforeRoom'、ほかは 'remix@<id>' など。開いているタブはスロットの鍵（Web Locks）を持つ。
// 開いたとき：同じタブの読み込み直しなら自分のスロット、ほかは閉じたタブ（鍵を持つタブがいない）のスロットのうちいちばん新しいものの続きを開く。
// ほかの閉じたタブのスロットは「前のリミックス」に移して消す。閉じたタブがなければ、開いているタブのうち新しいもののコピーを開く（前と同じ）
let slot = null; // このタブのスロット（決まるまでは自動保存しない）
const slotKey = (base, id = slot) => (id ? `${base}@${id}` : base);
const SLOT_LOCK = 'rhre-slot:';
function holdSlot(id) {
  if (!navigator.locks?.request) return Promise.resolve(true);
  return new Promise((res) => {
    navigator.locks.request(SLOT_LOCK + id, { ifAvailable: true }, (lock) => { res(!!lock); return lock ? new Promise(() => {}) : undefined; }).catch(() => res(false));
  });
}
async function pickSlot() {
  const ids = new Set(['']);
  for (const k of await store.keys()) { const m = /^(?:remix|remixBeforeRoom)@(.+)$/.exec(String(k)); if (m) ids.add(m[1]); }
  let held = new Set();
  try { held = new Set(((await navigator.locks?.query?.())?.held || []).map((l) => l.name)); } catch (_) { /* 使えない */ }
  const all = [];
  for (const id of ids) {
    const rec = await store.get(slotKey('remix', id));
    const before = await store.get(slotKey('remixBeforeRoom', id));
    all.push({ id, rec: rec?.json ? rec : null, before: before?.rec?.json ? before : null, live: held.has(SLOT_LOCK + id) });
  }
  const byNew = (a, b) => (b.rec?.savedAt || 0) - (a.rec?.savedAt || 0);
  const dead = all.filter((x) => !x.live && (x.rec || x.before)).sort(byNew);
  let mine = null;
  let last = null;
  try { last = sessionStorage.getItem('rhreSlot'); } catch (_) { /* 使えない */ }
  const own = dead.find((x) => x.id === last);
  for (const x of own ? [own, ...dead.filter((y) => y !== own)] : dead) {
    if (await holdSlot(x.id)) { mine = x; break; }
  }
  if (!mine) {
    mine = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, rec: null };
    await holdSlot(mine.id);
  }
  slot = mine.id;
  try { sessionStorage.setItem('rhreSlot', slot); } catch (_) { /* 使えない */ }
  // ほかの閉じたタブの分は「前のリミックス」へ（古いものから入れて、新しいものが上に）
  let moved = 0;
  for (const x of dead.filter((y) => y !== mine).reverse()) {
    if (!(await holdSlot(x.id))) continue; // ちょうど開いたほかのタブが使った
    const music = (await store.get(slotKey('music', x.id))) || null;
    if (x.before) { await pushPrevRemix(x.before.rec, x.before.music); moved++; }
    if (x.rec && x.rec.keep !== false) { await pushPrevRemix(x.rec, music); moved++; }
    await store.putMany([[slotKey('remix', x.id), null], [slotKey('music', x.id), null], [slotKey('remixBeforeRoom', x.id), null]]);
  }
  // 閉じたタブがなく、ほかのタブが開いているとき：そのリミックスのコピーを開く
  const liveNew = all.filter((x) => x.live && x.rec).sort(byNew)[0];
  const copy = !mine.rec && !mine.before && liveNew ? { rec: liveNew.rec, music: (await store.get(slotKey('music', liveNew.id))) || null } : null;
  return { copy, moved };
}

let autosaveTimer = 0;
// 今のリミックスを取っておく価値があるか（v1.31.0）：開いただけのサンプル・新規は false。編集したら true
let remixKeep = true;
// .rhref に保存していない変更があるか（v1.50.0。タブを閉じる前に確かめる）
let unsavedChanges = false;
let autosavePending = false;
function scheduleAutosave() {
  if (!loading) unsavedChanges = true;
  autosavePending = true;
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(autosaveNow, 700);
}
// イベントでほかの人の作品を出している間（room.other）は、自分の自動保存に書かない
function autosaveNow() {
  clearTimeout(autosaveTimer);
  autosavePending = false;
  if (!remix || room.other || slot === null) return undefined;
  return store.set(slotKey('remix'), { json: remix.toJSON(musicFile), name: fileName, extra: extraFiles, savedAt: Date.now(), keep: remixKeep });
}
// タブを閉じる・読み込み直す前に、.rhref に保存していない変更があれば確かめる（文はブラウザが決める。iPhone の Safari などは出さない）
// ほかのタブに移る・閉じるときは、待たずに保存する（直前の変更が残るように）
const flushAutosave = () => { if (autosavePending) autosaveNow(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) flushAutosave(); });
window.addEventListener('pagehide', flushAutosave);
let leavingOnPurpose = false;
window.addEventListener('beforeunload', (e) => {
  if (leavingOnPurpose || !remix || !remixKeep || !unsavedChanges) return;
  e.preventDefault();
  e.returnValue = '';
});

// ---- 前のリミックス（v1.31.0）：本人「データが消えにくく直して」。自動保存は 1 つ分しかないので、
// 新規作成・開く・サンプルを開くなどでリミックスが入れ替わる前に、前のものを端末に取っておく（新しい 3 つまで）。
// 起動したときに自動保存を開けなかったときも、サンプルで上書きする前にここへ移すので消えない。メニューの「前のリミックス」から戻せる
const PREV_KEY = 'remixHistory';
const PREV_MAX = 3;
async function keepPrevRemix() {
  let rec, music;
  if (remix) {
    if (!remixKeep) return;
    rec = { json: remix.toJSON(musicFile), name: fileName, extra: extraFiles, savedAt: Date.now(), keep: true };
    music = musicFile && !musicFile.fromRoom ? musicFile : null;
  } else {
    // 開く前（起動したときに自動保存を開けなかったなど）：端末にある自動保存をそのまま移す
    rec = await store.get(slotKey('remix'));
    if (!rec?.json || rec.keep === false) return;
    music = (await store.get(slotKey('music'))) || null;
  }
  await pushPrevRemix(rec, music);
}
async function pushPrevRemix(rec, music) {
  if (!rec?.json) return;
  const same = JSON.stringify(rec.json);
  const list = ((await store.get(PREV_KEY)) || []).filter((h) => h?.rec?.json && JSON.stringify(h.rec.json) !== same);
  list.unshift({ rec, music: music || null, at: Date.now() });
  await store.set(PREV_KEY, list.slice(0, PREV_MAX));
}
async function openPrevList() {
  const list = (await store.get(PREV_KEY)) || [];
  const box = $('prevList');
  box.textContent = '';
  const mk = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
  if (!list.length) box.append(mk('p', 'note', t('まだありません')));
  for (const h of list) {
    const row = mk('div', 'prev-row');
    const info = mk('div', 'prev-info');
    let when = '';
    try { when = new Date(h.at).toLocaleString(getLang(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_) { when = new Date(h.at).toLocaleString(); }
    const n = (h.rec.json.entities || []).length;
    info.append(mk('b', '', h.rec.name || 'remix.rhref'), mk('span', '', `${when} ・ ${t('ブロック {n} 個', { n })}${h.music?.filename ? ` ・ ${h.music.filename}` : ''}`));
    const b = mk('button', 'btn primary', t('開く'));
    b.type = 'button';
    b.addEventListener('click', () => { $('prevModal').hidden = true; openPrevRemix(h.at); });
    row.append(info, b);
    box.append(row);
  }
  $('prevModal').hidden = false;
}
async function openPrevRemix(at) {
  const h = ((await store.get(PREV_KEY)) || []).find((x) => x.at === at);
  if (!h) return;
  const name = h.rec.name || 'remix.rhref';
  // 今のリミックスは withLoading の始めに一覧へ入る。開けたら、開いたものを一覧から外す
  await withLoading(name, async (onStatus) => {
    const res = await loadRemixJSON(h.rec.json, { onStatus });
    await applyLoaded(res, name, { music: h.music || null, extra: h.rec.extra || [], note: '前のリミックスを開きました' });
    await store.set(PREV_KEY, ((await store.get(PREV_KEY)) || []).filter((x) => x.at !== at));
  });
}
$('prevClose').addEventListener('click', () => { $('prevModal').hidden = true; });
function saveMusicToStore() {
  if (slot === null) return;
  if (!loading) unsavedChanges = true;
  store.set(slotKey('music'), musicFile && !musicFile.fromRoom ? musicFile : null);
}

// ---------------------------------------------------------------- 選ぶ・置く・動かす

function selectEntity(ent, additive) {
  if (!remix) return;
  const sel = view.selection;
  if (!ent) {
    if (!multiSelect && !additive) { sel.clear(); view.tempoSel.clear(); }
  } else if (multiSelect || additive) {
    const mem = groupMembers(ent); // まとまりは全部いっしょに選ぶ・外す
    if (sel.has(ent)) for (const m of mem) sel.delete(m); else for (const m of mem) sel.add(m);
  } else {
    sel.clear();
    view.tempoSel.clear();
    for (const m of groupMembers(ent)) sel.add(m);
  }
  view.dirty = true;
  updateCtxbar();
  if (sel.size === 1 && view.tempoSel.size) setStatus(selectionText());
  else if (sel.size === 1) {
    const e = [...sel][0];
    setStatus(describe(e));
    if (!armed && e.game && !e.game.id.startsWith('special') && e.game.id !== DISPLAY_GAME_ID) showGameList(e.game, e.o);
  } else if (sel.size > 1 && !view.tempoSel.size) setStatus(selectedWholeGroup() ? t('まとまり（{n} 個）を選択中', { n: sel.size }) : t('{n} 個を選択中', { n: sel.size }));
  else if (sel.size > 1 || view.tempoSel.size) setStatus(selectionText());
  else setStatus(armed ? armHint() : summaryText());
}

// ---------------------------------------------------------------- テンポの変更を複数選ぶ（v1.28.0）
// 本人「強さ 5 で自動検出したあと、スウィングをつけたい。テンポを複数選択できるようにして」。
// 選び方：範囲選択の枠をテンポの段まで広げる／テンポの段の空いている所を長押し（マウスはドラッグ）してなぞる／
// 複数選択中（マウスは Shift）に印をタップ。編集バーの「テンポ N 個」で、スウィングをまとめて変える・まとめて削除
function selectedTempos() {
  if (!remix) return [];
  return remix.tempoTrackers.filter((tk) => view.isTempoSelected(tk.beat));
}
// 消えた印（元に戻す・削除・動かしたもの）は選択から外す
function pruneTempoSel() {
  if (!remix) { view.tempoSel.clear(); return; }
  for (const b of [...view.tempoSel]) if (!remix.tempoTrackers.some((tk) => Math.abs(tk.beat - b) < 1e-6)) view.tempoSel.delete(b);
}
function dropTempoSel(beat) { for (const b of [...view.tempoSel]) if (Math.abs(b - beat) < 1e-6) view.tempoSel.delete(b); }
function selectionText() {
  const n = view.selection.size, m = view.tempoSel.size;
  if (n && m) return t('ブロック {n} 個・テンポの変更 {m} 個を選択中', { n, m });
  if (m) return t('テンポの変更 {m} 個を選択中', { m });
  return n ? t('{n} 個を選択中', { n }) : summaryText();
}
function toggleTempoSel(beat) {
  if (view.isTempoSelected(beat)) dropTempoSel(beat); else view.tempoSel.add(beat);
  multiSelect = true;
  view.dirty = true;
  updateCtxbar();
  setStatus(selectionText());
}
// v1.38.0（本人「テンポの複数選択で、削除とかもできるようにして」）：編集バーの削除・複製・「…」のコピー・切り取り・貼り付け、
// Delete キー、ブロックといっしょに動かす・選んだ印をドラッグしていっしょに動かす、も選んだテンポの変更に効く。
// 最初のテンポ（拍 0）は消したり動かしたりしない（写すのはできる）
const movableTempo = (tk) => !(tk.isImmutable || Math.abs(tk.beat) < 1e-6);
const roundBeat = (b) => Math.round(b * 1e6) / 1e6;
const tempoCopy = (tk, beat) => ({ beat: roundBeat(beat), bpm: tk.bpm, width: tk.width || 0, swingRatio: tk.swingRatio ?? 50, swingDivision: tk.swingDivision ?? 1 });
// 写したテンポの変更を置く（edit の中で）。同じ拍にあるものは置き換える。0 拍目と、それより前には置かない
function putTempos(list) {
  for (const c of list) {
    if (!(c.beat > 1e-6)) continue;
    remix.setTempo(c.beat, c.bpm, { width: c.width, swingRatio: c.swingRatio, swingDivision: c.swingDivision });
    const tk = remix.tempoTrackers.find((x) => Math.abs(x.beat - c.beat) < 1e-6);
    if (tk) { delete tk.auto; delete tk.songSec; } // 写したものは、音楽開始と一緒には動かさない
  }
}
function selectTempoBeats(list) {
  for (const c of list) if (c.beat > 1e-6 && !view.isTempoSelected(c.beat)) view.tempoSel.add(c.beat);
  view.dirty = true;
}
function dupText(n, m) {
  if (n && m) return t('ブロック {n} 個・テンポの変更 {m} 個を複製しました', { n, m });
  if (m) return t('テンポの変更 {m} 個を複製しました', { m });
  return t('{n} 個を複製しました', { n });
}
// 選んでいるテンポの変更を dB 拍だけ動かせるか。{ ok, moving（動かすもの）, why（'zero'：0 拍目より前／'taken'：ほかの印がある） }
function tempoMovePlan(dB) {
  pruneTempoSel();
  const moving = Math.abs(dB) > 1e-9 ? selectedTempos().filter(movableTempo) : [];
  const set = new Set(moving);
  for (const tk of moving) {
    const to = tk.beat + dB;
    if (to <= 1e-6) return { ok: false, moving, dB, why: 'zero' };
    if (remix.tempoTrackers.some((x) => !set.has(x) && Math.abs(x.beat - to) < 1e-6)) return { ok: false, moving, dB, why: 'taken' };
  }
  return { ok: true, moving, dB };
}
function tempoMoveToast(tm) {
  toast(t(tm.why === 'zero' ? 'テンポの変更は 0 拍目より後にしか動かせません' : 'その位置にはもう印があります'), 2500);
}
// edit の中で。動かしたテンポは、もう音楽開始と一緒には動かさない
function applyTempoMove(tm) {
  if (!tm.moving.length) return;
  for (const tk of tm.moving) { tk.beat = roundBeat(tk.beat + tm.dB); delete tk.auto; delete tk.songSec; }
  remix.tempoTrackers.sort((a, b) => a.beat - b.beat);
}
// 動かしたあと、選んでいる印を新しい拍に付け替える（edit で写しが作られても、拍で選び直す）
function reselectMovedTempos(tm) {
  if (!tm.moving.length) return;
  const olds = tm.moving.map((tk) => roundBeat(tk.beat - tm.dB));
  for (const b of olds) dropTempoSel(b);
  for (const tk of tm.moving) if (!view.isTempoSelected(tk.beat)) view.tempoSel.add(tk.beat);
  view.dirty = true;
  updateCtxbar();
}
// つかんだテンポの印が選んでいるもので、ほかにも選んでいるものがあるか
function tempoGroupDrag(from) {
  return view.isTempoSelected(from) && selectedTempos().filter(movableTempo).length > 1;
}
const fmtBeatShort = (b) => String(+(+b).toFixed(3));
function openTempoMulti() {
  pruneTempoSel();
  const list = selectedTempos();
  if (!list.length) { updateCtxbar(); return; }
  if (mode === 'playing') { toast(t('再生中は編集できません。■ で止めてから編集してください。'), 2500, 'info'); return; }
  const a = list[0].beat, b = list[list.length - 1].beat;
  $('tempoMultiInfo').textContent = list.length === 1
    ? t('選んだテンポの変更：1 個（拍 {a}）', { a: fmtBeatShort(a) })
    : t('選んだテンポの変更：{n} 個（拍 {a}〜{b}）', { n: list.length, a: fmtBeatShort(a), b: fmtBeatShort(b) });
  // みんな同じならその値、ばらばらなら「そのまま」
  const ratios = new Set(list.map((tk) => { const r = Number(tk.swingRatio); return [50, 60, 67, 75].includes(r) ? String(r) : 'keep'; }));
  const divs = new Set(list.map((tk) => (Number(tk.swingDivision) === 0.5 ? '0.5' : '1')));
  $('tmSwing').value = ratios.size === 1 ? [...ratios][0] : 'keep';
  $('tmSwingDiv').value = divs.size === 1 ? [...divs][0] : 'keep';
  // テンポの値（v1.38.0）：2 倍・半分・入れた数にそろえる
  $('tmBpm').value = 'keep';
  $('tmBpmVal').value = String(+list[0].bpm.toFixed(2));
  $('tmBpmVal').hidden = true;
  $('tmDel').disabled = !list.some((tk) => !(tk.isImmutable || Math.abs(tk.beat) < 1e-6));
  $('tempoMultiModal').hidden = false;
}
$('tmBpm').addEventListener('change', () => {
  $('tmBpmVal').hidden = $('tmBpm').value !== 'set';
  if (!$('tmBpmVal').hidden) { $('tmBpmVal').focus(); try { $('tmBpmVal').select(); } catch (_) { /* 選べない環境 */ } }
});
$('tmOk').addEventListener('click', () => {
  const list = selectedTempos();
  const r = $('tmSwing').value, dv = $('tmSwingDiv').value, bm = $('tmBpm').value;
  const setV = parseFloat($('tmBpmVal').value);
  if (bm === 'set' && !(setV >= 5 && setV <= 600)) { toast(t('テンポは 5〜600 の数で入れてください'), 2500); return; }
  $('tempoMultiModal').hidden = true;
  if (!list.length || (r === 'keep' && dv === 'keep' && bm === 'keep')) return;
  const beats = list.map((tk) => tk.beat);
  const bpmOf = (v) => (bm === 'x2' ? v * 2 : bm === 'half' ? v / 2 : setV);
  if (bm === 'x2' || bm === 'half') {
    const over = list.find((tk) => !(bpmOf(tk.bpm) >= 5 && bpmOf(tk.bpm) <= 600));
    if (over) { toast(t('テンポが 5〜600 を越えるので変えられません（♩={b}）', { b: +over.bpm.toFixed(2) }), 3000); return; }
  }
  if (edit(() => {
    for (const tk of [...remix.tempoTrackers]) {
      if (!beats.some((b) => Math.abs(b - tk.beat) < 1e-6)) continue;
      if (r !== 'keep') tk.swingRatio = Number(r);
      if (dv !== 'keep') tk.swingDivision = Number(dv);
      if (bm !== 'keep') {
        // 最初のテンポを変えたときは、リミックスの最初のテンポも（setTempo）。手で直したテンポは、もう音楽開始と一緒には動かさない
        remix.setTempo(tk.beat, Math.round(bpmOf(tk.bpm) * 1000) / 1000);
        delete tk.auto;
        delete tk.songSec;
      }
    }
  })) {
    setStatus(bm === 'keep'
      ? t('テンポの変更 {n} 個のスウィングを変えました（元に戻すボタンで戻せます）', { n: beats.length })
      : t('テンポの変更 {n} 個を変えました（元に戻すボタンで戻せます）', { n: beats.length }));
  }
});
$('tmDel').addEventListener('click', () => {
  const list = selectedTempos().filter((tk) => !(tk.isImmutable || Math.abs(tk.beat) < 1e-6));
  $('tempoMultiModal').hidden = true;
  if (!list.length) return;
  const beats = list.map((tk) => tk.beat);
  if (edit(() => { for (const b of beats) remix.removeTempo(b); })) {
    for (const b of beats) dropTempoSel(b);
    view.dirty = true;
    updateCtxbar();
    setStatus(t('テンポの変更を {n} 個削除しました（元に戻すボタンで戻せます）', { n: beats.length }));
  }
});
$('tmCancel').addEventListener('click', () => { $('tempoMultiModal').hidden = true; });

function placeAt(o, beat, track) {
  if (!o || !remix) return false;
  if (mode === 'playing') { toast(t('再生中は置けません。■ で止めてから置いてください。'), 3000, 'info'); return false; }
  const ent = remix.createEntity(o, beat, track);
  if (o.game?.isCustom) ent.isCustom = true; // RHRE fresh と同じく、カスタムのゲームの印を付けて保存する
  if (remix.collides(ent.beat, ent.track, ent.width, ent.height)) { toast(t('ほかのブロックと重なるので置けません'), 2200); return false; }
  // 拡張音源は、初めて置くときだけ注意を出す（PC 版の RHRE fresh には無い音なので）
  if (o.ext && !settings.extWarned) {
    confirmBox(t('拡張音源'), t('拡張音源は、RHRE Web だけにある効果音です。これを使ったリミックスを RHRE fresh で開くと、この音は鳴らず、赤い「MISSING ENTITY」の文字に置きかわります。'), t('置く'), () => {
      settings.extWarned = true;
      saveSettings();
      placeAt(o, beat, track);
    });
    return false;
  }
  if (!edit(() => { remix.entities.push(ent); })) return false;
  // 一覧から置いたときは編集モードにしない（続けて置ける）。置いた所だけ一瞬光らせる
  view.selection.clear();
  ent.flashAt = performance.now();
  updateCtxbar();
  setStatus(`${t('置きました')}：${describe(ent)}`);
  engine.loadSounds(remix.soundUrlsOf(o), remix.db);
  if (o.game && !o.game.id.startsWith('special') && o.game.id !== DISPLAY_GAME_ID) {
    settings.recent = [o.game.id, ...(settings.recent || []).filter((x) => x !== o.game.id)].slice(0, 30);
    saveSettings();
  }
  if (o.type === 'subtitleEntity') openTextEditor(ent);
  if (o.type === 'textureEntity') pickTexture(ent);
  if (o.type === DISPLAY_TYPE) openDisplayEditor(ent);
  return ent;
}

// ---------------------------------------------------------------- 一覧で名前を押してから、トラックをタップして置く

function armHint() { return t('「{name}」を置く：トラックの空いている所をタップ', { name: cleanName(objName(armed)) }); }

function setArmed(o, keepSw) {
  if (!keepSw) sw = null;
  armed = o;
  if (o) pasteArmed = false;
  view.armed = o && remix ? { width: remix.model.defaultWidth(o), height: remix.model.height(o, remix.trackCount) } : null;
  view.hover = null;
  view.dirty = true;
  for (const row of $('list').querySelectorAll('.item')) row.classList.toggle('sel', sw ? row.dataset.id === SW_ROW : !!o && row.dataset.id === o.id);
  updateCtxbar();
  setStatus(sw ? swHint() : o ? armHint() : summaryText());
  if (o && remix) engine.loadSounds(remix.soundUrlsOf(o), remix.db);
}

function placeArmed(beat, track) {
  if (!armed) return;
  if (sw) { swPlace(beat, track); return; }
  placeAt(armed, beat, track);
  updateCtxbar();
}

// ---------------------------------------------------------------- 合図からプレイヤーの動きを自動で作る（v1.45.0 わたり鳥、v1.46.0 まほうつかい）
// 本人（わたり鳥）「リーダー側の動きをおけば、自動でプレイヤー側が作られる。リーダー側の down と up もタップしていくだけで交互に切り替わる。
// ある程度おいて終了ボタンを押せば自動で作られる」。（まほうつかい）「sprout が合図で grow がプレイヤー。長さとかはわたり鳥と同じでいい」。
// （クイズ v1.46.0）本人のテンプレ「合図：host - A → host - +／プレイヤー：contestant - A → contestant - +／終わりに置くもの：なし」。
// （ポリリズム v1.46.0）A と + に決まった順番がないので（pick）、編集バーの「A」「+」で選んだほうを置く（本人「1でいこう」）。
// 一覧のいちばん上の「合図から自動で作る」を押すと、トラックをタップするたびに合図（calls）を順に置く（2 つあれば交互）。
// 「完成」で、拍の順に合図を付け直す（endLast のゲームは、最後が calls の最後で終わる数だけ。わたり鳥は up で終わる）。pass があれば最後の合図と同じ拍に置く。
// プレイヤーの動き（resp。合図と同じ並び）を、最後の合図がある小節の次の小節の 1 拍目から（本人）、respPass があればプレイヤーの最後と同じ拍に置く。
// ゲームを足すときは AUTO_GAMES に足すだけ（id は data.json の * の後ろ。label は下の文に出す短い名前）
const AUTO_GAMES = {
  synchroWings: { calls: ['leaderdown', 'leaderup'], labels: ['down', 'up'], resp: ['flockdown', 'flockup'], pass: 'passover', respPass: 'success', endLast: true },
  wizardWaltz: { calls: ['plant'], labels: ['sprout'], resp: ['grow'] },
  quizShow: { calls: ['hostA', 'hostDPad'], labels: ['A', '+'], resp: ['contestantA', 'contestantDPad'] }, // クイズ（3DS）
  quizShowGba: { calls: ['hostA', 'hostDPad'], labels: ['A', '+'], resp: ['contestantA', 'contestantDPad'] }, // クイズ（GBA）
  polyrhythm: { calls: ['aSpring', 'dPadSpring'], labels: ['A', '+'], resp: ['aWidget', 'dPadWidget'], pick: true },
};
const SW_ROW = 'rhreweb:autoMake';
// sw：{ game, def, calls: [o], resp: [o], pass, respPass, marks: [{ beat, track }] }
function swObjs(game) {
  const def = AUTO_GAMES[game?.id];
  if (!def) return null;
  const f = (k) => (k ? game.objects.find((o) => o.id.endsWith('/' + k)) : undefined);
  const calls = def.calls.map(f), resp = def.resp.map(f);
  const pass = f(def.pass), respPass = f(def.respPass);
  if (![...calls, ...resp].every(Boolean) || calls.length !== resp.length || (def.pass && !pass) || (def.respPass && !respPass)) return null;
  return { game, def, calls, resp, pass, respPass };
}
const isSwCall = (e) => !!sw && sw.calls.includes(e.o);
// 自分で置いた合図のうち、今も残っているもの（元に戻す・やり直すをしても、同じ所にあれば数える）。拍の順
function swAlive() {
  if (!sw || !remix) return [];
  const out = [];
  for (const m of sw.marks) {
    const e = remix.entities.find((x) => isSwCall(x) && Math.abs(x.beat - m.beat) < 1e-6 && x.track === m.track);
    if (e && !out.includes(e)) out.push(e);
  }
  return out.sort((a, b) => a.beat - b.beat || a.track - b.track);
}
const swNextIdx = () => (sw.def.pick ? sw.pick : swAlive().length % sw.calls.length);
const swNextObj = () => sw.calls[swNextIdx()];
const swGameName = () => gname(sw.game.group || sw.game.name);
function swHint() {
  if (sw.def.pick) return t('{game}：編集バーで合図（{cues}）を選んで、トラックをタップして置いてください（今は「{next}」）。置き終わったら「完成」', { game: swGameName(), cues: sw.def.labels.join('・'), next: sw.def.labels[swNextIdx()] });
  return t('{game}：トラックをタップして、合図を置いてください（次は「{next}」）。置き終わったら「完成」', { game: swGameName(), next: sw.def.labels[swNextIdx()] });
}
// 編集バーで合図を選ぶ（pick のゲーム）
function swPick(i) {
  if (!sw?.def.pick || !sw.calls[i]) return;
  sw.pick = i;
  setArmed(swNextObj(), true);
}
function startSw(game) {
  const o = swObjs(game);
  if (!o || !remix) return;
  if (pasteArmed) pasteArmed = false;
  sw = { ...o, marks: [], pick: 0 };
  view.selection.clear(); view.tempoSel.clear(); multiSelect = false;
  for (const x of swAllObjs()) engine.loadSounds(remix.soundUrlsOf(x), remix.db);
  setArmed(swNextObj(), true);
}
const swAllObjs = () => [...sw.calls, ...sw.resp, sw.pass, sw.respPass].filter(Boolean);
function swPlace(beat, track) {
  armed = swNextObj();
  const ent = placeAt(armed, beat, track);
  if (ent) sw.marks.push({ beat: ent.beat, track: ent.track });
  setArmed(swNextObj(), true);
}
function swCancel() { setArmed(null); }
function swFinish() {
  if (!sw || !remix) return;
  const lead = swAlive();
  const n = sw.calls.length;
  if (!lead.length) { toast(t('先に合図を置いてください'), 2500, 'info'); return; }
  if (sw.def.endLast && lead.length % n) { toast(t('最後は「{last}」で終わるように、あと {n} つ置いてください', { last: sw.def.labels[n - 1], n: n - (lead.length % n) }), 3000, 'info'); return; }
  const first = lead[0].beat, last = lead[lead.length - 1].beat;
  const K = remix.measureAt(last).end - first; // プレイヤーの最初の動きは、最後の合図がある小節の次の小節の 1 拍目
  const ignore = new Set(lead);
  const plan = [];
  // その拍・トラックに置けるか（今あるブロックと、これから置くもの）
  const free = (o, beat, track) => {
    const w = remix.model.defaultWidth(o), h = remix.model.height(o, remix.trackCount);
    if (remix.collides(beat, track, w, h, ignore)) return false;
    return !plan.some((p) => beat < p.beat + Math.max(p.w, 1e-4) - 1e-6 && p.beat < beat + Math.max(w, 1e-4) - 1e-6 && track < p.track + p.h && p.track < track + h);
  };
  // 決めたトラックが空いていなければ、近いトラックから探す（turn pass は上を先に）
  const put = (o, beat, pref) => {
    const order = [pref];
    for (let d = 1; d < remix.trackCount; d++) order.push(pref - d, pref + d);
    for (const tr of order) {
      if (tr < 0 || tr >= remix.trackCount || !free(o, beat, tr)) continue;
      plan.push({ o, beat, track: tr, w: remix.model.defaultWidth(o), h: remix.model.height(o, remix.trackCount) });
      return true;
    }
    return false;
  };
  const lastTr = lead[lead.length - 1].track;
  let ok = true;
  // 何番目の合図か（pick のゲームは置いたものそのまま、ほかは拍の順に付け直す）
  const idx = (e, i) => (sw.def.pick ? Math.max(0, sw.calls.indexOf(e.o)) : i % n);
  lead.forEach((e, i) => { ok = ok && put(sw.calls[idx(e, i)], e.beat, e.track); });
  if (sw.pass) ok = ok && put(sw.pass, last, lastTr - 1);
  lead.forEach((e, i) => { ok = ok && put(sw.resp[idx(e, i)], e.beat + K, e.track); });
  if (sw.respPass) ok = ok && put(sw.respPass, last + K, lastTr - 1);
  if (!ok) { toast(t('ほかのブロックと重なるので作れません。空いている所に置き直してください'), 3500); return; }
  const made = [];
  if (!edit(() => {
    remix.entities = remix.entities.filter((e) => !ignore.has(e));
    for (const p of plan) { const ent = remix.createEntity(p.o, p.beat, p.track); remix.entities.push(ent); made.push(ent); }
  })) return;
  const name = swGameName();
  for (const x of swAllObjs()) engine.loadSounds(remix.soundUrlsOf(x), remix.db);
  setArmed(null);
  // できたものを選んでおく（まとめて動かせるように）
  view.selection.clear();
  for (const e of made) if (remix.entities.includes(e)) view.selection.add(e);
  view.dirty = true;
  updateCtxbar();
  setStatus(t('{game}を作りました', { game: name }));
}

function moveValid(dB, dT) {
  const sel = view.selection;
  for (const e of sel) if (remix.collides(e.beat + dB, e.track + dT, e.width, e.height, sel)) return false;
  return true;
}

// Alt を押しながら動かしたコピー（もとのブロックは残す。重なるときは何もしない＝RHRE fresh と同じ）
function copyMoveValid(dB, dT) {
  for (const e of view.selection) if (remix.collides(e.beat + dB, e.track + dT, e.width, e.height)) return false;
  return true;
}
function copyMove(dB, dT) {
  if (!copyMoveValid(dB, dT)) return;
  const copies = [...view.selection].map((e) => { const c = remix.entFromJSON(remix.entToJSON(e)); c.beat += dB; c.track += dT; return c; });
  regroup(copies, 'remap'); // まとまりは、もとと別のまとまりに
  const tcopies = selectedTempos().map((tk) => tempoCopy(tk, tk.beat + dB)); // 選んでいるテンポの変更も写す（v1.38.0）
  if (!edit(() => { remix.entities.push(...copies); putTempos(tcopies); })) return;
  view.selection.clear();
  for (const c of copies) view.selection.add(c);
  if (tcopies.length) view.tempoSel.clear();
  selectTempoBeats(tcopies);
  updateCtxbar();
  setStatus(dupText(copies.length, tcopies.filter((c) => c.beat > 1e-6).length));
}

function doMove(dB, dT) {
  if (!moveValid(dB, dT)) { toast(t('ほかのブロックと重なるので動かせません'), 2200); return; }
  // 選んでいるテンポの変更も、同じだけ前後に動かす（v1.38.0）
  const tm = tempoMovePlan(dB);
  if (!tm.ok) { tempoMoveToast(tm); return; }
  if (!edit(() => { for (const e of view.selection) { e.beat += dB; e.track += dT; } applyTempoMove(tm); })) return;
  reselectMovedTempos(tm);
  const sel = [...view.selection];
  if (sel.length === 1 && !tm.moving.length) setStatus(describe(sel[0]));
  else if (tm.moving.length) setStatus(selectionText());
}

// 選んでいるブロックと、選んでいるテンポの変更（v1.38.0。最初のテンポは消せないので残す）を消す
function deleteSelection() {
  const sel = view.selection;
  pruneTempoSel();
  const tbeats = selectedTempos().filter(movableTempo).map((tk) => tk.beat);
  const n = sel.size, m = tbeats.length;
  if (!n && !m) { if (view.tempoSel.size) toast(t('最初のテンポは削除できません'), 2500, 'info'); return; }
  if (edit(() => {
    if (n) remix.entities = remix.entities.filter((e) => !sel.has(e));
    for (const b of tbeats) remix.removeTempo(b);
  })) {
    sel.clear();
    for (const b of tbeats) dropTempoSel(b);
    view.dirty = true;
    updateCtxbar();
    setStatus(n && m ? t('ブロック {n} 個・テンポの変更 {m} 個を削除しました（元に戻すボタンで戻せます）', { n, m })
      : m ? t('テンポの変更を {n} 個削除しました（元に戻すボタンで戻せます）', { n: m })
        : t('{n} 個を削除しました（元に戻すボタンで戻せます）', { n }));
  }
}

// ---- まとまり（v1.22.0、YouTube のコメントから）：設定の「保存したパターンをまとめて置く」をオンにすると、
// 保存したパターンを置いたブロックに同じ印（extra.rhreWebGroup）を付ける。どれか 1 つを押すと、同じ印のブロックが全部選ばれる。
// 印は .rhref にもそのまま残る（RHRE fresh は知らない項目を読み飛ばすので開ける。RHRE fresh で保存し直すと消える）。
// 貼り付け・複製では、もとのまとまりとつながらないよう印を付け替える。編集バーの「…」の「まとまりを解く」で外せる
const GROUP_KEY = 'rhreWebGroup';
const groupOf = (e) => (e?.extra && typeof e.extra[GROUP_KEY] === 'string' ? e.extra[GROUP_KEY] : '');
function groupMembers(e) {
  const g = groupOf(e);
  return g && remix ? remix.entities.filter((x) => groupOf(x) === g) : [e];
}
const newGroupId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
// how：'remap'＝まとまりは保ったまま新しい印に／'one'＝全部を 1 つの新しいまとまりに／'strip'＝印を外す
function regroup(ents, how) {
  const map = new Map();
  const one = how === 'one' && ents.length > 1 ? newGroupId() : '';
  for (const c of ents) {
    if (!c.extra) c.extra = {};
    const g = groupOf(c);
    if (how === 'one' && one) c.extra[GROUP_KEY] = one;
    else if (how === 'remap' && g) {
      if (!map.has(g)) map.set(g, newGroupId());
      c.extra[GROUP_KEY] = map.get(g);
    } else delete c.extra[GROUP_KEY];
  }
}
// 選んでいるものが、ちょうど 1 つのまとまり全部か
function selectedWholeGroup() {
  const sel = [...view.selection];
  if (sel.length < 2) return '';
  const g = groupOf(sel[0]);
  return g && sel.every((e) => groupOf(e) === g) && groupMembers(sel[0]).length === sel.length ? g : '';
}
function ungroupSelection() {
  const sel = [...view.selection].filter((e) => groupOf(e));
  if (!sel.length) return;
  if (!edit(() => { for (const e of sel) delete e.extra[GROUP_KEY]; })) return;
  setStatus(t('まとまりを解きました。ブロックを 1 つずつ選べます'));
}

// 選んでいるテンポの変更もいっしょに写す（v1.38.0。tempos：[{ dB, bpm, width, swingRatio, swingDivision }]）
function copySelection() {
  const sel = [...view.selection];
  pruneTempoSel();
  const tsel = selectedTempos();
  if (!sel.length && !tsel.length) return;
  const minB = Math.min(...sel.map((e) => e.beat), ...tsel.map((tk) => tk.beat));
  const minT = sel.length ? Math.min(...sel.map((e) => e.track)) : 0;
  clipboard = {
    items: sel.map((e) => ({ json: remix.entToJSON(e), dB: e.beat - minB, dT: e.track - minT })),
    tempos: tsel.map((tk) => ({ ...tempoCopy(tk, 0), dB: tk.beat - minB })),
    // テンポの変更だけのときも、貼り付ける場所の枠が見えるように、1 拍・1 トラックはとる
    width: Math.max(...sel.map((e) => e.beat + e.width), ...tsel.map((tk) => tk.beat + Math.max(1, tk.width || 0))) - minB,
    height: sel.length ? Math.max(...sel.map((e) => e.track + e.height)) - minT : 1,
  };
  startPaste();
  const n = sel.length, m = tsel.length;
  setStatus(n && m ? t('ブロック {n} 個・テンポの変更 {m} 個をコピーしました。貼り付ける場所をタップしてください', { n, m })
    : m ? t('テンポの変更 {m} 個をコピーしました。貼り付ける場所をタップしてください', { m })
      : t('{n} 個をコピーしました。貼り付ける場所をタップしてください', { n }));
}

// src：貼り付けるもの（はじめはコピーしたもの。保存したパターンもここから置く）
function startPaste(src = clipboard) {
  if (!src) return;
  if (armed) setArmed(null);
  pasteSrc = src;
  pasteArmed = true;
  view.armed = { width: src.width, height: src.height };
  view.dirty = true;
  updateCtxbar();
  setStatus(src.uuid ? t('「{name}」を置く：トラックの空いている所をタップ', { name: src.name }) : t('貼り付ける場所をタップしてください（続けて貼れます）'));
  if (currentTab === 'stored' && !$('search').value) showStoredList();
}

function pasteAt(beat, track) {
  const src = pasteSrc || clipboard;
  if (!src) return;
  const tr = clamp(track, 0, Math.max(0, remix.trackCount - src.height));
  const items = src.items.map((it) => {
    const c = remix.entFromJSON(it.json);
    c.beat = beat + it.dB;
    c.track = tr + it.dT;
    return c;
  });
  // 保存したパターンは、設定でオンならひとまとまりにする（オフなら印を外す）。コピーしたものは、まとまりを新しい印に付け替える
  regroup(items, src.uuid ? (settings.groupPatterns ? 'one' : 'strip') : 'remap');
  if (items.some((c) => remix.collides(c.beat, c.track, c.width, c.height))) {
    toast(t(src.uuid ? 'ほかのブロックと重なるので置けません' : 'ほかのブロックと重なるので貼り付けられません'), 2500);
    return;
  }
  // コピーしたテンポの変更（v1.38.0）。同じ拍にあるテンポの変更は置き換える。0 拍目より前には置かない
  const temps = (src.tempos || []).map((it) => ({ ...it, beat: roundBeat(beat + it.dB) }));
  if (!items.length && !temps.some((c) => c.beat > 1e-6)) { toast(t('0 拍目より前には貼り付けられません'), 2500); return; }
  if (!edit(() => { remix.entities.push(...items); putTempos(temps); })) return;
  view.selection.clear();
  view.tempoSel.clear();
  if (src.uuid) {
    // 保存したパターンは、一覧から置いたときと同じく編集モードにしない（続けて置ける）。置いた所だけ一瞬光らせる
    const now = performance.now();
    for (const c of items) c.flashAt = now;
    for (const c of items) if (c.o) engine.loadSounds(remix.soundUrlsOf(c.o), remix.db);
    updateCtxbar();
    setStatus(`${t('置きました')}：${src.name}`);
    return;
  }
  for (const c of items) view.selection.add(c);
  selectTempoBeats(temps);
  const m = temps.filter((c) => c.beat > 1e-6).length;
  if (m) multiSelect = true; // テンポの変更を選んだまま続けて操作できるように
  updateCtxbar();
  setStatus(m && items.length ? t('ブロック {n} 個・テンポの変更 {m} 個を貼り付けました', { n: items.length, m })
    : m ? t('テンポの変更 {m} 個を貼り付けました', { m }) : t('{n} 個を貼り付けました', { n: items.length }));
}

// 選んでいるブロックのうち、分けられるものを全部分ける（v1.57.0 から、いくつ選んでいても。分けられないものはそのまま）
function splitSelection() {
  const sel = [...view.selection].filter((e) => remix.model.canSplit(e.o));
  if (!sel.length) { toast(t('このブロックは分けられません'), 2200, 'info'); return; }
  const ignore = new Set(sel);
  const all = [];
  for (const e of sel) {
    const kids = remix.model.children(e.o, e.beat, e.track, e.width, e.semitone, e.volume, remix.trackCount).map((j) => remix.entFromJSON(j));
    if (groupOf(e)) for (const k of kids) { if (!k.extra) k.extra = {}; k.extra[GROUP_KEY] = groupOf(e); }
    // 子どうしの重なりは RHRE でも起きうるので、外のブロックとの重なりだけ確かめる
    for (const k of kids) {
      if (remix.collides(k.beat, k.track, k.width, k.height, ignore)) { toast(t('分けると、ほかのブロックと重なります'), 2500); return; }
      ignore.add(k);
    }
    all.push(...kids);
  }
  const gone = new Set(sel);
  if (!edit(() => { remix.entities = remix.entities.filter((x) => !gone.has(x)); remix.entities.push(...all); })) return;
  // 分けたら、選んでいるものをすべて外す（「複数選択」もオフ。本人の希望。v1.43.2）
  view.selection.clear();
  view.tempoSel.clear();
  multiSelect = false;
  view.dirty = true;
  updateCtxbar();
  setStatus(t('{n} 個に分けました', { n: all.length }));
}

// 選んでいるテンポの変更も、ブロックと同じだけ後ろに写す（v1.38.0。テンポの変更は 1 拍の幅があるものとして数える）
function duplicateSelection() {
  const sel = [...view.selection];
  pruneTempoSel();
  const tsel = selectedTempos();
  if (!sel.length && !tsel.length) return;
  const minB = Math.min(...sel.map((e) => e.beat), ...tsel.map((tk) => tk.beat));
  const maxE = Math.max(...sel.map((e) => e.beat + e.width), ...tsel.map((tk) => tk.beat + Math.max(1, tk.width || 0)));
  const step = view.snap > 0 ? view.snap : 0.25;
  const span = Math.max(step, Math.ceil((maxE - minB) / step - 1e-9) * step);
  for (let k = 1; k <= 32; k++) {
    // 複製の置き場所も目盛りにぴったり合わせる
    const off = Math.round((minB + span * k) / step) * step - minB;
    if (sel.every((e) => !remix.collides(e.beat + off, e.track, e.width, e.height))) {
      const copies = sel.map((e) => { const c = remix.entFromJSON(remix.entToJSON(e)); c.beat += off; return c; });
      regroup(copies, 'remap'); // 複製は、もとのまとまりとは別のまとまりにする
      const tcopies = tsel.map((tk) => tempoCopy(tk, tk.beat + off));
      if (edit(() => { remix.entities.push(...copies); putTempos(tcopies); })) {
        view.selection.clear();
        for (const c of copies) view.selection.add(c);
        if (tcopies.length) view.tempoSel.clear(); // 複製したほうを選ぶ（ブロックと同じ）
        selectTempoBeats(tcopies);
        updateCtxbar();
        setStatus(dupText(copies.length, tcopies.length));
      }
      return;
    }
  }
  toast(t('複製を置ける空きが見つかりませんでした'), 2500);
}

function changeSemitone(d) {
  const targets = [...view.selection].filter((e) => remix.canRepitch(e));
  if (!targets.length) { toast(t('選んだブロックは音程を変えられません'), 2200, 'info'); return; }
  // 画面揺れは RHRE fresh と同じく ±24 まで（ほかは ±36）
  edit(() => { for (const e of targets) e.semitone = e.type === 'shakeEntity' ? clamp(e.semitone + d, -24, 24) : roundSemi(clamp(e.semitone + d, -36, 36)); });
  previewSelection();
}

// 音程を数字で入れる（v1.53.0。0.01 きざみの小数＝微分音も）。画面揺れは強さ（%）なので入れない。
// 編集バーの音程の数字を押すと、その下に数字のキーボード（アプリの中のもの）を出す。パソコンはキーボードの数字でも打てる
const semiTypeTargets = () => [...view.selection].filter((e) => remix.canRepitch(e) && e.type !== 'shakeEntity');
let semiPad = null; // { text, fresh }（fresh：まだ打っていない。最初に打った数字で置き換える）
const SEMI_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'sign', '0', '.'];
function renderSemiPad() {
  const p = $('semiPad');
  const disp = p.querySelector('.semipad-disp');
  disp.textContent = semiPad.text || ' ';
  disp.classList.toggle('fresh', semiPad.fresh && !!semiPad.text);
}
function openSemiPad(anchor) {
  const targets = semiTypeTargets();
  if (!targets.length || !anchor) return;
  const v = targets[0].semitone;
  semiPad = { text: targets.every((e) => e.semitone === v) ? String(v) : '', fresh: true };
  const p = $('semiPad');
  p.innerHTML = `<div class="semipad-disp"></div>`
    + SEMI_KEYS.map((k) => `<button type="button" data-k="${k}">${k === 'sign' ? '+/−' : k}</button>`).join('')
    + `<button type="button" data-k="bs" aria-label="${esc(t('1 文字消す'))}">${ICON.backspace}</button>`
    + `<button type="button" class="semipad-ok" data-k="ok">${esc(t('決定'))}</button>`;
  p.setAttribute('aria-label', t('音程を数字で入れる'));
  renderSemiPad();
  p.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
  p.style.top = `${Math.max(6, Math.min(window.innerHeight - h - 6, r.bottom + 6))}px`;
}
function closeSemiPad() { semiPad = null; const p = $('semiPad'); if (p) p.hidden = true; }
function semiPadKey(k) {
  if (!semiPad) return;
  let s = semiPad.fresh ? '' : semiPad.text;
  if (k === 'ok') { commitSemiPad(); return; }
  if (k === 'bs') s = (semiPad.fresh ? semiPad.text : s).slice(0, -1);
  else if (k === 'sign') { const base = semiPad.fresh ? semiPad.text : s; s = base.startsWith('-') ? base.slice(1) : `-${base}`; }
  else if (k === '.') { if (!s.includes('.')) s = (s === '' || s === '-' ? s + '0' : s) + '.'; }
  else if (/^[0-9]$/.test(k)) {
    const dec = s.split('.')[1];
    if (dec != null && dec.length >= 2) return; // 0.01 きざみまで
    s = s === '0' ? k : s === '-0' ? `-${k}` : s + k;
  }
  semiPad.text = s;
  semiPad.fresh = false;
  renderSemiPad();
}
function commitSemiPad() {
  const raw = semiPad?.text ?? '';
  const v = /^-?(\d+\.?\d*|\.\d+)$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isFinite(v) || v < -36 || v > 36) { toast(t('音程は -36〜36 の数で入れてください'), 2500); return; }
  closeSemiPad();
  const targets = semiTypeTargets();
  if (!targets.length) return;
  const s = roundSemi(v);
  if (targets.every((e) => e.semitone === s)) return;
  edit(() => { for (const e of targets) e.semitone = s; });
  previewSelection();
}
$('semiPad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) semiPadKey(b.dataset.k); });
document.addEventListener('pointerdown', (e) => { if (semiPad && !e.target.closest('#semiPad, [data-c="semiType"]')) closeSemiPad(); });
// 出している間のキーボード：数字・小数点・マイナス・1 文字消す・Enter で決定・Esc でやめる（ほかのキーは編集に使わない）
window.addEventListener('keydown', (e) => {
  if (!semiPad || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.isComposing) return;
  if (/^[0-9.]$/.test(e.key)) semiPadKey(e.key);
  else if (e.key === '-' || e.key === '+') semiPadKey('sign');
  else if (e.key === 'Backspace' || e.key === 'Delete') semiPadKey('bs');
  else if (e.key === 'Enter') semiPadKey('ok');
  else if (e.key === 'Escape') closeSemiPad();
}, true);

// 画像のブロックの絵の大きさ（v1.31.0）：トラックの段ぜんぶの高さに対する %。100 のときは書かない（前と同じファイルのまま）
function changeTexSize(d) {
  const targets = [...view.selection].filter((e) => e.type === 'textureEntity');
  if (!targets.length) return;
  edit(() => {
    for (const e of targets) {
      const v = Math.min(100, Math.max(10, texSizeOf(e) + d));
      e.extra = e.extra || {};
      if (v === 100) delete e.extra[TEX_SIZE_KEY];
      else e.extra[TEX_SIZE_KEY] = v;
    }
  });
}
function changeVolume(d) {
  const targets = [...view.selection].filter((e) => remix.hasVolume(e));
  if (!targets.length) { toast(t('選んだブロックは音量を変えられません'), 2200, 'info'); return; }
  edit(() => { for (const e of targets) e.volume = clamp(e.volume + d, 0, 300); });
}

// 音程を変えたとき、1つだけ選んでいればその音を鳴らして確かめられるようにする
function previewSelection() {
  const sel = [...view.selection];
  if (sel.length !== 1 || !sel[0].o) return;
  const e = sel[0];
  engine.unlock();
  const evs = remix.buildSoundEvents(() => 0).filter((ev) => ev.ent === e);
  if (!evs.length) return;
  const t0 = Math.min(...evs.map((ev) => ev.start));
  previewer.play(evs.map((ev) => ({ ...ev, start: ev.start - t0, end: ev.end - t0 })));
}

const ICON = {
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  backspace: '<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7z"/><path d="M12 9l5 6M17 9l-5 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6" fill="#fff"/><circle cx="12" cy="12" r="1.6" fill="#fff"/><circle cx="19" cy="12" r="1.6" fill="#fff"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 0 0 0 12"/></svg>',
};

function updateCtxbar() {
  const bar = $('ctxbar');
  const show = (on) => { bar.hidden = !on; $('toolbar').hidden = on; };
  closeMore();
  if (!remix || !$('coachBar').hidden) { show(false); return; }
  if (sw) { // 合図から自動で作っているとき（v1.45.0）：やめる・元に戻す・やり直す・完成（次の羽は下の文に）
    const playing = mode === 'playing';
    const n = swAlive().length;
    const scroll0 = bar.querySelector('.ctx-scroll')?.scrollLeft || 0;
    bar.innerHTML = `<div class="ctx-scroll"><span class="grp"><button class="tb" data-c="swx" title="${esc(t('やめる'))}" aria-label="${esc(t('やめる'))}">${ICON.close}</button><span class="lbl">${esc(swGameName())}</span></span>`
      + `<span class="grp"><button class="tb" data-c="undo" title="${esc(t('元に戻す'))}" aria-label="${esc(t('元に戻す'))}"${undoStack.length && !playing ? '' : ' disabled'}>${ICON.undo}</button>`
      + `<button class="tb" data-c="redo" title="${esc(t('やり直す'))}" aria-label="${esc(t('やり直す'))}"${redoStack.length && !playing ? '' : ' disabled'}>${ICON.redo}</button></span>`
      + (sw.def.pick ? `<span class="grp">${sw.def.labels.map((lb, i) => `<button class="txtbtn${sw.pick === i ? ' on' : ''}" data-c="swp${i}" aria-pressed="${sw.pick === i}">${esc(lb)}</button>`).join('')}</span>` : '')
      + `<span class="grp"><button class="txtbtn on" data-c="swok"${playing || !n ? ' disabled' : ''}>${esc(t('完成'))}</button></span></div>`
      + `<span class="grp ctx-transport">${['pause', 'play', 'stop'].map((c) => { const id = c + 'Btn'; const lb = { pause: '一時停止', play: '再生', stop: '停止' }[c]; return `<button class="tb tr-${c}" data-c="${c}" title="${esc(t(lb))}" aria-label="${esc(t(lb))}"${$(id).disabled ? ' disabled' : ''}>${$(id).innerHTML}</button>`; }).join('')}</span>`;
    bar.querySelector('.ctx-scroll').scrollLeft = scroll0;
    show(true);
    return;
  }
  const sel = [...view.selection];
  // 保存したパターンを置こうとしているときは、一覧から置くときと同じく編集バーを出さない
  const pasting = pasteArmed && !pasteSrc?.uuid;
  pruneTempoSel();
  const tsel = view.tempoSel.size;
  if (!sel.length && !multiSelect && !pasting && !tsel) { show(false); return; }
  const one = sel.length === 1 ? sel[0] : null;
  // 再生中も編集バーは出したまま（右端の再生・一時停止・停止を使えるように）。編集のボタンだけ押せなくする
  const playing = mode === 'playing';
  const dis = sel.length && !playing ? '' : ' disabled';
  // 削除・複製は、テンポの変更だけを選んでいても押せる（v1.38.0）
  const disAny = (sel.length || tsel) && !playing ? '' : ' disabled';
  const grp = (html) => `<span class="grp">${html}</span>`;
  const btn = (c, icon, label, extra = '', d = dis) => `<button class="tb${extra}" data-c="${c}" title="${esc(t(label))}" aria-label="${esc(t(label))}"${d}>${icon}</button>`;
  const cnt = sel.length || !tsel ? `<span class="lbl">${sel.length}${t('個') === '個' ? '個' : ' ' + t('個')}</span>` : '';
  let html = grp(`<button class="tb" data-c="clear" title="${esc(t('選択をやめる'))}" aria-label="${esc(t('選択をやめる'))}">${ICON.close}</button>${cnt}`)
    + grp(`<button class="tb" data-c="undo" title="${esc(t('元に戻す'))}" aria-label="${esc(t('元に戻す'))}"${undoStack.length && !playing ? '' : ' disabled'}>${ICON.undo}</button>`
      + `<button class="tb" data-c="redo" title="${esc(t('やり直す'))}" aria-label="${esc(t('やり直す'))}"${redoStack.length && !playing ? '' : ' disabled'}>${ICON.redo}</button>`)
    + grp(btn('del', ICON.trash, '削除', ' danger', disAny) + btn('dup', ICON.copy, '複製', '', disAny) + `<button class="tb" data-c="more" title="${esc(t('その他の操作'))}" aria-label="${esc(t('その他の操作'))}">${ICON.more}</button>`)
    + grp(`<button class="txtbtn${multiSelect ? ' on' : ''}" data-c="multi" aria-pressed="${multiSelect}">${esc(t('複数選択'))}</button>`)
    + (tsel ? grp(`<button class="txtbtn tempo-sel" data-c="tempos"${playing ? ' disabled' : ''}>${esc(t('テンポ {n} 個', { n: tsel }))}</button>`) : '');
  // 字幕・画像を1つ選んでいるときは、それ専用のボタン
  if (one?.type === 'subtitleEntity') html += grp(`<button class="txtbtn" data-c="text"${playing ? ' disabled' : ''}>${esc(t('文字を編集'))}</button>`);
  if (one?.type === 'textureEntity') html += grp(`<button class="txtbtn" data-c="image"${playing ? ' disabled' : ''}>${esc(t('画像を選ぶ'))}</button>`);
  // 画像の絵の大きさ（v1.31.0）：トラックの段ぜんぶの高さを 100% として、10% ずつ
  if (sel.some((e) => e.type === 'textureEntity')) {
    const ts = sel.filter((e) => e.type === 'textureEntity').map(texSizeOf);
    const val = ts.every((v) => v === ts[0]) ? `${ts[0]}%` : '…';
    html += grp(`<span class="hint">${esc(t('絵の大きさ'))}</span>${btn('tex-', ICON.minus, '絵の大きさ')}<span class="val"><small>${esc(t('絵の大きさ'))}</small>${val}</span>${btn('tex+', ICON.plus, '絵の大きさ')}`);
  }
  if (one?.type === DISPLAY_TYPE) html += grp(`<button class="txtbtn" data-c="display"${playing ? ' disabled' : ''}>${esc(t('表示を変える'))}</button>`);
  // 音程・音量は、変えられるブロックがあるときだけ
  if ((!sel.length && !tsel) || sel.some((e) => remix.canRepitch(e))) {
    // 画面揺れは、音程ではなく揺れの強さを % で（RHRE fresh の ShakeEntity.getTextForSemitone）
    const semi = !one ? '…' : one.type === 'shakeEntity' ? `${Math.round(2 ** (one.semitone / 12) * 100)}%` : one.semitone > 0 ? `+${one.semitone}` : `${one.semitone}`;
    // 音程の数字は、押すと数字で入れられる（v1.53.0。画面揺れだけのときは強さの % なので、押せない）
    const semiVal = sel.some((e) => remix.canRepitch(e) && e.type !== 'shakeEntity')
      ? `<button class="val semival" data-c="semiType" title="${esc(t('音程を数字で入れる'))}" aria-label="${esc(t('音程を数字で入れる'))}"${dis}><small>${esc(t('音程'))}</small>${semi}</button>`
      : `<span class="val"><small>${esc(t('音程'))}</small>${semi}</span>`;
    html += grp(`<span class="hint">${esc(t('音程'))}</span>${btn('semi-', ICON.minus, '音程')}${semiVal}${btn('semi+', ICON.plus, '音程')}`);
  }
  if ((!sel.length && !tsel) || sel.some((e) => remix.hasVolume(e))) {
    const vol = one ? `${one.volume}%` : '…';
    html += grp(`<span class="hint">${esc(t('音量'))}</span>${btn('vol-', ICON.minus, '音量')}<span class="val"><small>${esc(t('音量'))}</small>${vol}</span>${btn('vol+', ICON.plus, '音量')}`);
  }
  // 右端に、上のツールバーと同じ 一時停止・再生・停止
  const tr = (c, id, label) => `<button class="tb tr-${c}" data-c="${c}" title="${esc(t(label))}" aria-label="${esc(t(label))}"${$(id).disabled ? ' disabled' : ''}>${$(id).innerHTML}</button>`;
  // 再生のボタンの左までを横にスクロールする枠に入れる（v1.40.0）。position: sticky は、ページを回しているときの iPhone で右端に残らない
  const scroll = bar.querySelector('.ctx-scroll')?.scrollLeft || 0;
  bar.innerHTML = `<div class="ctx-scroll">${html}</div>`
    + `<span class="grp ctx-transport">${tr('pause', 'pauseBtn', '一時停止')}${tr('play', 'playBtn', '再生')}${tr('stop', 'stopBtn', '停止')}</span>`;
  bar.querySelector('.ctx-scroll').scrollLeft = scroll;
  show(true);
}

// 「…」：コピー・貼り付け・分解（あまり使わないものはここにまとめる）
function openMore(anchor) {
  const m = $('moreMenu');
  const sel = [...view.selection];
  const canSplit = sel.some((e) => remix.model.canSplit(e.o));
  m.innerHTML = `<button data-m="copy"${sel.length || view.tempoSel.size ? '' : ' disabled'}>${esc(t('コピー'))}</button>`
    + `<button data-m="paste"${clipboard ? '' : ' disabled'}>${esc(t('貼り付け'))}</button>`
    + `<button data-m="split"${canSplit ? '' : ' disabled'}>${esc(t('分解'))}</button>`
    + `<button data-m="store"${sel.length ? '' : ' disabled'}>${esc(t('パターンとして保存'))}</button>`
    + (sel.some((e) => groupOf(e)) ? `<button data-m="ungroup">${esc(t('まとまりを解く'))}</button>` : '');
  m.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth;
  m.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
  m.style.top = `${r.bottom + 6}px`;
}
function closeMore() { const m = $('moreMenu'); if (m) m.hidden = true; }
$('ctxbar').addEventListener('click', (e) => {
  const c = e.target.closest('[data-c]')?.dataset.c;
  if (!c) return;
  switch (c) {
    case 'disarm': setArmed(null); break;
    case 'swx': swCancel(); break;
    case 'swok': swFinish(); break;
    case 'swp0': swPick(0); break;
    case 'swp1': swPick(1); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'play': play(); break;
    case 'pause': pause(); break;
    case 'stop': stopPlayback(); break;
    case 'del': deleteSelection(); break;
    case 'dup': duplicateSelection(); break;
    case 'semi-': changeSemitone(-1); break;
    case 'semi+': changeSemitone(1); break;
    case 'semiType': { const b = e.target.closest('[data-c]'); if (semiPad) closeSemiPad(); else openSemiPad(b); break; }
    case 'vol-': changeVolume(-10); break;
    case 'vol+': changeVolume(10); break;
    case 'tex-': changeTexSize(-10); break;
    case 'tex+': changeTexSize(10); break;
    case 'multi': multiSelect = !multiSelect; updateCtxbar(); if (multiSelect) setStatus(t('範囲を指でなぞって選んでください')); break;
    case 'more': { const m = $('moreMenu'); if (!m.hidden) closeMore(); else openMore(e.target.closest('[data-c]')); break; }
    case 'text': openTextEditor([...view.selection][0]); break;
    case 'image': pickTexture([...view.selection][0]); break;
    case 'display': openDisplayEditor([...view.selection][0]); break;
    case 'tempos': openTempoMulti(); break;
    case 'clear': multiSelect = false; pasteArmed = false; view.selection.clear(); view.tempoSel.clear(); view.dirty = true; if (armed) setArmed(null); else { view.armed = null; updateCtxbar(); setStatus(summaryText()); } break;
  }
});

// ---------------------------------------------------------------- ピッカー（ミニゲーム一覧とパターン一覧）

function buildTabs() {
  const tabs = $('tabs');
  for (const [key, label] of SERIES_TABS) {
    const b = document.createElement('button');
    b.className = 'tab';
    b.dataset.tab = key;
    b.textContent = t(label);
    b.dataset.ja = label;
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => {
      $('search').value = '';
      currentTab = key;
      if (key === 'stored') closeFeatureTip('tipStored'); // 開いたら、お知らせはもう出さない
      renderGrid();
    });
    tabs.appendChild(b);
  }
  $('search').addEventListener('input', () => renderGrid());
}

function usedGames() {
  const seen = new Map();
  if (!remix) return [];
  for (const e of remix.entities) {
    if (!e.game || e.game.id.startsWith('special') || e.game.id === DISPLAY_GAME_ID) continue;
    if (!seen.has(e.game.id)) seen.set(e.game.id, { id: e.game.id, name: e.game.name, first: e.beat });
  }
  return [...seen.values()];
}
// 「使用中」の最後に並べる、ミニゲームでないもの（v1.34.0。本人「End Remix とプレイアロングも「使用中」タブに表示するようにして」）。
// 置いてあるときだけ。押すとその一覧を開き、いちばん前のブロックの所へ動く。ミニゲームの数には入れない
function usedSpecials() {
  if (!remix) return [];
  let pa = null, end = null;
  for (const e of remix.entities) {
    if (e.type === 'playalongEntity' || e.game?.id === PLAYALONG_GAME_ID) { if (pa == null || e.beat < pa) pa = e.beat; }
    else if (e.type === 'endEntity') { if (end == null || e.beat < end) end = e.beat; }
  }
  const out = [];
  if (pa != null) out.push({ key: '__playalong', label: t('プレイアロング'), first: pa, open: () => openPlayalongList() });
  if (end != null) out.push({ key: '__special', label: 'End Remix', first: end, open: () => openSpecial() });
  return out;
}

// 同じミニゲームの言語違い（Air Rally の EN / JA など）は1つのアイコンにまとめる（デスクトップ版の group と同じ）
const LANG_LABEL = { ja: '日本語', en: 'English', ko: '한국어', es: 'Español', fr: 'Français', it: 'Italiano', de: 'Deutsch' };
const groupKey = (g) => `${g.series}|${g.group}`;

function groupsOf(list) {
  const map = new Map();
  for (const g of list) {
    const k = groupKey(g);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(g);
  }
  return [...map.values()].map((variants) => ({ variants, rep: pickVariant(variants) }));
}

function pickVariant(variants) {
  return variants.find((v) => v.language === settings.lang)
    || variants.find((v) => v.groupDefault)
    || variants.find((v) => !v.language)
    || variants[0];
}

function variantsOf(gid) {
  const me = gamesIndex.find((g) => g.id === gid);
  if (!me) return [];
  const k = groupKey(me);
  return gamesIndex.filter((g) => groupKey(g) === k);
}

function variantLabel(v, all) {
  if (v.language) return LANG_LABEL[v.language] || v.language.toUpperCase();
  const base = all.find((x) => x.groupDefault) || all[0];
  const extra = gname(v.name).replace(gname(base?.group || ''), '').replace(/[()（）]/g, '').trim();
  return extra || t('標準');
}

function renderGrid() {
  const grid = $('gameGrid');
  grid.textContent = '';
  const q = $('search').value.trim().toLowerCase();
  for (const tb of $('tabs').querySelectorAll('.tab')) {
    const on = !q && tb.dataset.tab === currentTab;
    tb.classList.toggle('on', on);
    if (on) tb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  if (!remix) return;
  const used = new Set(usedGames().map((g) => g.id));
  let tiles; // [{ id, name, first?, variants? }]
  let specialTiles = []; // 「使用中」の最後の End Remix・プレイアロング
  if (!q && currentTab === 'used') {
    tiles = usedGames();
    specialTiles = usedSpecials();
    if (!tiles.length && !specialTiles.length) { grid.innerHTML = `<div class="empty">${esc(t('まだ何も置いていません。上のタブからミニゲームを選んでください。'))}</div>`; return; }
  } else if (!q && currentTab === 'special') {
    const b = document.createElement('button');
    b.className = 'game txt';
    b.textContent = t('終わり・字幕・画像など');
    b.addEventListener('click', () => openSpecial());
    grid.appendChild(b);
    // ボタンを押して遊ぶキュー（プレゼンテーションモードで遊べる）
    const pb = document.createElement('button');
    pb.className = 'game txt';
    pb.textContent = t('プレイアロング');
    pb.addEventListener('click', () => openPlayalongList());
    grid.appendChild(pb);
    openSpecial();
    return;
  } else if (!q && currentTab === 'custom') {
    renderCustomGrid(grid);
    return;
  } else if (!q && currentTab === 'stored') {
    renderStoredGrid(grid);
    return;
  } else if (!q && (currentTab === 'fav' || currentTab === 'recent')) {
    const ids = currentTab === 'fav' ? (settings.favs || []) : (settings.recent || []);
    tiles = ids.map((id) => customGameById(id) || gamesIndex.find((g) => g.id === id))
      .filter(Boolean).map((g) => ({ id: g.id, name: g.name }));
    if (!tiles.length) {
      grid.innerHTML = `<div class="empty">${esc(t(currentTab === 'fav' ? 'パターン一覧の上の ☆ を押すと、ここに並びます。' : '置いたミニゲームが、ここに新しい順で並びます。'))}</div>`;
      return;
    }
  } else {
    let list;
    if (q) list = gamesIndex.filter((g) => !g.id.startsWith('special') && (g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q) || g.hints.some((h) => String(h).toLowerCase().includes(q))
      || [g.name, g.group].some((n) => GAME_NAMES_JA[n] && kana(GAME_NAMES_JA[n]).includes(kana(q)))));
    else if (currentTab === 'other') list = gamesIndex.filter((g) => (g.series === 'other' || g.noDisplay) && !g.id.startsWith('special'));
    else list = gamesIndex.filter((g) => g.series === currentTab && !g.noDisplay);
    tiles = groupsOf(list)
      .map(({ variants, rep }) => ({ id: rep.id, name: rep.group || rep.name, order: rep.order, variants }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
      .slice(0, q ? 80 : 400);
    // 検索では、フォルダごと入れたカスタム効果音も名前で引く
    if (q) tiles.unshift(...customRegistry.packs.filter((g) => (g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)) && !tiles.some((x) => x.id === g.id)).map((g) => ({ id: g.id, name: g.name })));
  }
  if (!tiles.length && !specialTiles.length) { grid.innerHTML = `<div class="empty">${esc(t('見つかりませんでした。'))}</div>`; return; }
  const shownKey = shownGame ? variantsOf(shownGame.id).map((v) => v.id) : [];
  for (const t of tiles) {
    const ids = t.variants ? t.variants.map((v) => v.id) : [t.id];
    const b = document.createElement('button');
    b.className = 'game' + (ids.some((id) => shownKey.includes(id) || shownGame?.id === id) ? ' sel' : '');
    b.title = gname(t.name);
    b.setAttribute('aria-label', gname(t.name));
    b.dataset.gids = ids.join(' ');
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    if (t.id === CUSTOM_GAME_ID) { b.classList.add('txt'); b.textContent = t2('カスタム'); b.onclick = () => openGame(t.id); grid.appendChild(b); continue; }
    const cg = customGameById(t.id);
    if (cg) { grid.appendChild(customTile(cg)); continue; }
    img.src = `${remix.db.base}games/${t.id}/icon.png`;
    img.onerror = () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = remix.db.rawUrl(img.src); } };
    b.appendChild(img);
    if (currentTab !== 'used' && ids.some((id) => used.has(id))) { const m = document.createElement('span'); m.className = 'mark'; b.appendChild(m); }
    if (t.variants && t.variants.length > 1) { const n = document.createElement('span'); n.className = 'vcount'; n.textContent = t.variants.length; b.appendChild(n); }
    b.addEventListener('click', () => openGame(t.id, !q && currentTab === 'used' ? t.first : null));
    grid.appendChild(b);
  }
  for (const sp of specialTiles) {
    const b = document.createElement('button');
    b.className = 'game txt' + (shownGame?.id === sp.key ? ' sel' : '');
    b.textContent = sp.label;
    b.dataset.gids = sp.key; // 開いている一覧の枠（showGameList が付け外しする）
    b.addEventListener('click', () => {
      sp.open();
      view.centerOn(sp.first + view.visibleBeats * 0.3);
    });
    grid.appendChild(b);
  }
}

// RHRE fresh の「Special Entities」（End Remix）と「Visual Effects」（字幕・曲名・アーティスト名・画像・画面揺れ）を、
// それぞれ見出しを付けて 1 つの一覧に並べる
const SPECIAL_SETS = [['special', ['endEntity']], ['specialVfx', ['subtitleEntity', 'textureEntity', 'shakeEntity']]];
async function openSpecial() {
  const games = await Promise.all(SPECIAL_SETS.map(([id]) => remix.db.loadGame(id).catch(() => null)));
  const extra = SPECIAL_SETS.map(([id, types], i) => ({ title: games[i]?.name || id, objects: (games[i]?.objects || []).filter((o) => types.includes(o.type)) }));
  // RHRE Web だけのブロック（ゲームの表示）
  const dg = remix.db.games.get(DISPLAY_GAME_ID);
  if (dg) extra.push({ title: t('RHRE Web だけ'), objects: dg.objects });
  showGameList({ id: '__special', name: t('特殊'), nameKey: '特殊', objects: [] }, null, null, extra);
}

function openPlayalongList() {
  const g = remix.db.games.get(PLAYALONG_GAME_ID);
  if (!g) return;
  showGameList({ id: '__playalong', name: t('プレイアロング'), nameKey: 'プレイアロング', objects: g.objects });
  setStatus(t('好きな段に置けます。左上のメニューの「プレイモード」で遊べます'));
}

async function openGame(gid, jumpBeat, highlightObj) {
  const cg = customGameById(gid);
  if (cg) {
    showGameList(cg, highlightObj);
    setStatus(t('{name} ／ 名前を押してから、トラックの空いている所をタップすると置けます', { name: customLabel(cg) }));
    if (jumpBeat != null) view.centerOn(jumpBeat + view.visibleBeats * 0.3);
    return;
  }
  setStatus(t('読み込み中…'));
  try {
    // Rockers・Guitar Lessons の言語のない版（ギターのコードなど）は、言語の版の一番下に入れてあるので、言語の版を開く
    const bases = sharedBasesOf(gid);
    if (bases && bases.includes(gid)) {
      const langs = variantsOf(gid).filter((v) => !bases.includes(v.id));
      gid = (langs.find((v) => v.language === settings.lang) || langs.find((v) => v.language === 'en') || langs[0])?.id || gid;
    }
    const game = await remix.db.loadGame(gid);
    let extra = null;
    if (bases && !bases.includes(gid)) {
      const all = variantsOf(gid);
      const sets = await Promise.all(bases.map((id) => remix.db.loadGame(id).catch(() => null)));
      extra = sets.filter(Boolean).map((g) => ({ title: variantLabel(all.find((v) => v.id === g.id) || g, all).replace(/^[-–\s]+/, ''), objects: g.objects }));
    }
    showGameList(game, highlightObj, null, extra);
    setStatus(t('{name} ／ 名前を押してから、トラックの空いている所をタップすると置けます', { name: gname(game.name) }));
    if (jumpBeat != null) view.centerOn(jumpBeat + view.visibleBeats * 0.3);
  } catch (e) {
    toast(t('{g} を読み込めませんでした', { g: gid }), 3000);
  }
}

const KIND = { shakeEntity: '画面揺れ', pitchBenderEntity: 'ピッチベンド', musicDistortEntity: '特殊', pattern: 'パターン', keepTheBeat: '繰り返し', equidistant: '等間隔', randomCue: 'ランダム', multiCue: '複合', pitchDependent: '音程別', endEntity: '終わり', subtitleEntity: '字幕', textureEntity: '画像', playalongEntity: 'ボタン' };
const PV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
const DEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';

function renderListHead(game) {
  const head = $('listHead');
  head.textContent = '';
  if (!game.id.startsWith('__')) {
    const fav = (settings.favs || []).includes(game.id);
    const st = document.createElement('button');
    st.className = 'star' + (fav ? ' on' : '');
    st.textContent = fav ? '★' : '☆';
    st.title = t(fav ? 'お気に入りから外す' : 'お気に入りに入れる');
    st.setAttribute('aria-label', st.title);
    st.addEventListener('click', () => {
      const list = settings.favs || [];
      settings.favs = list.includes(game.id) ? list.filter((x) => x !== game.id) : [game.id, ...list];
      saveSettings();
      renderListHead(game);
      if (currentTab === 'fav') renderGrid();
    });
    head.appendChild(st);
  }
  const title = document.createElement('span');
  title.className = 'lh-title';
  // 特殊・プレイアロングの見出しは、言語を切り替えたときに描き直すので、そのときの言語で
  title.textContent = game.nameKey ? t(game.nameKey) : game.isCustom ? customLabel(game) : gname(game.name);
  head.appendChild(title);
  // カスタム効果音は、端末から消せる
  if (game.isCustom) {
    const del = document.createElement('button');
    del.className = 'chip';
    del.textContent = t('消す');
    del.title = t('このカスタム効果音を端末から消す');
    del.addEventListener('click', () => confirmBox(t('カスタム効果音を消す'),
      t('「{name}」をこの端末から消します。置いてあるブロックは残りますが、音は鳴らなくなります。', { name: customLabel(game) }), t('消す'), () => removeCustomGame(game)));
    head.appendChild(del);
  }
  // 言語のない版（Rockers の「標準」など）は言語の版に入っているので、切り替えには出さない
  const vs = variantsOf(game.id).filter((v) => !isSharedBase(v.id));
  if (vs.length > 1) {
    for (const v of [...vs].sort((a, b) => (a.language ? 0 : 1) - (b.language ? 0 : 1) || String(a.language).localeCompare(String(b.language)))) {
      const c = document.createElement('button');
      c.className = 'chip' + (v.id === game.id ? ' on' : '');
      c.textContent = variantLabel(v, vs);
      c.title = gname(v.name);
      c.addEventListener('click', () => openGame(v.id));
      head.appendChild(c);
    }
  }
}

// 一覧に出す項目と並び：パターンなど → Music Distortion（DJ School）→ キューなど
const LIST_TYPES = ['endEntity', 'subtitleEntity', 'textureEntity', 'shakeEntity', 'playalongEntity', 'musicDistortEntity', 'pitchBenderEntity', DISPLAY_TYPE];
const listRank = (o) => (isMulti(o) ? 0 : o.type === 'musicDistortEntity' ? 1 : 2);
function listObjects(objs, filter) {
  let out = objs.filter((o) => !o.hidden && (o.type === 'cue' || isMulti(o) || LIST_TYPES.includes(o.type)));
  if (filter) out = out.filter(filter);
  return out.sort((a, b) => listRank(a) - listRank(b));
}

// 言語ごとの版の一番下に、言語のない版の項目（ギターのコードなど）も並べるゲーム（グループの名前 → 言語のない版。この順に並べる）
const SHARED_BASE = {
  Rockers: ['rockers'],
  'Guitar Lessons': ['guitarLessonDist', 'guitarLessonDoremi', 'guitarLessonEnv'],
};
function sharedBasesOf(gid) {
  const me = gamesIndex.find((g) => g.id === gid);
  return (me && SHARED_BASE[me.group]) || null;
}
const isSharedBase = (gid) => !!sharedBasesOf(gid)?.includes(gid);

// extra：一番下に足す項目のまとまり [{ title, objects }]。2 つ以上あるときは、まとまりごとに見出しを付ける
function showGameList(game, highlightObj, filter, extra) {
  if (game.id === '__stored') { showStoredList(); return; }
  // 別のミニゲームに変えたときは、右のリストを一番上から（同じゲームを描き直すときは、そのままの位置）
  const changed = !shownGame || shownGame.id !== game.id;
  shownGame = game;
  renderListHead(game);
  const ids = new Set([game.id, ...variantsOf(game.id).map((v) => v.id)]);
  for (const b of $('gameGrid').children) b.classList?.toggle('sel', !!b.dataset?.gids && b.dataset.gids.split(' ').some((id) => ids.has(id)));
  const used = new Set(remix.entities.map((e) => e.o));
  const hid = game.isCustom ? hiddenCustom() : null; // 部屋の中で一覧から消したカスタム効果音（v1.56.0）
  const objs = listObjects(game.objects.filter((o) => !o.ext && !hid?.has(o.id)), filter);
  const heads = new Map(); // この項目の前に見出しを出す
  for (const set of extra || []) {
    const add = listObjects(set.objects || [], filter).filter((o) => !objs.includes(o));
    if (add.length && extra.length > 1) heads.set(add[0], set.title);
    objs.push(...add);
  }
  // 拡張音源（RHRE Web だけの効果音）は、見出しを付けて一番下に
  const ext = listObjects(game.objects.filter((o) => o.ext), filter);
  if (ext.length) { heads.set(ext[0], t('拡張音源')); objs.push(...ext); }
  const list = $('list');
  list.textContent = '';
  // 合図から自動で作れるゲーム：いちばん上に「合図から自動で作る」（v1.45.0）
  const auto = !filter && swObjs(game);
  if (auto) {
    const row = document.createElement('div');
    row.className = 'item' + (sw ? ' sel' : '');
    row.dataset.id = SW_ROW;
    const main = document.createElement('button');
    main.className = 'main';
    main.innerHTML = `<span class="arrow">➜</span><span class="txt"><span class="nm">${esc(t('合図から自動で作る'))}</span>`
      + `<span class="ex">${esc(auto.def.pick ? t('編集バーで合図（{cues}）を選んでトラックにタップして置き、「完成」を押すと、プレイヤーの動きを次の小節から自動で置きます', { cues: auto.def.labels.join('・') })
        : t('合図（{cues}）をトラックに順にタップして置き、「完成」を押すと、プレイヤーの動きを次の小節から自動で置きます', { cues: auto.def.labels.join('・') }))}</span>`
      + `<span class="tags"><span class="kind">${esc(t('自動'))}</span></span></span>`;
    main.addEventListener('click', () => { if (sw) setArmed(null); else startSw(game); });
    row.append(main);
    list.appendChild(row);
  }
  for (const o of objs) {
    if (heads.has(o)) {
      const h = document.createElement('div');
      h.className = 'list-sec';
      h.textContent = heads.get(o);
      list.appendChild(h);
    }
    const row = document.createElement('div');
    // パターンなどではない、ただのキューは文字を灰色に
    row.className = 'item' + (o.type === 'cue' ? ' cue' : '') + ((armed ? armed === o : o === highlightObj) ? ' sel' : '');
    row.dataset.id = o.id;
    const main = document.createElement('button');
    main.className = 'main';
    main.title = t('押してからトラックをタップすると置けます');
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '➜';
    const txt = document.createElement('span');
    txt.className = 'txt';
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.appendChild(richName(objName(o)));
    txt.appendChild(nm);
    const ex = objExample(o);
    if (ex) { const exEl = document.createElement('span'); exEl.className = 'ex'; exEl.textContent = ex; txt.appendChild(exEl); }
    if (KIND[o.type] || used.has(o)) {
      const tags = document.createElement('span');
      tags.className = 'tags';
      if (KIND[o.type]) { const k = document.createElement('span'); k.className = 'kind'; k.textContent = t(KIND[o.type]); tags.appendChild(k); }
      if (used.has(o)) { const u = document.createElement('span'); u.className = 'used'; u.textContent = t('使用中'); tags.appendChild(u); }
      txt.appendChild(tags);
    }
    main.append(arrow, txt);
    main.addEventListener('click', () => { setArmed(armed === o ? null : o); });
    row.append(main);
    if (remix.model.hasSound(o)) {
      const pv = document.createElement('button');
      pv.className = 'pv';
      pv.title = t('試聴');
      pv.setAttribute('aria-label', t('{n} を試聴', { n: cleanName(o.name) }));
      pv.innerHTML = PV_SVG;
      pv.addEventListener('click', () => preview(o));
      row.appendChild(pv);
    }
    // 1 つずつ入れた音・data.json の無いフォルダの音は、1 つずつ消せる（v1.56.0）
    if (canRemoveOne(game, o)) {
      const del = document.createElement('button');
      del.className = 'pv del';
      del.title = t('消す');
      del.setAttribute('aria-label', t('{n} を消す', { n: cleanName(o.name) }));
      del.innerHTML = DEL_SVG;
      del.addEventListener('click', () => removeCustomSound(game, o));
      row.appendChild(del);
    }
    list.appendChild(row);
    if (o === highlightObj) requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest' }));
  }
  if (!objs.length) list.innerHTML = `<div class="empty">${esc(t('表示できる項目がありません。'))}</div>`;
  if (changed && !highlightObj) list.scrollTop = 0;
}

async function preview(o) {
  engine.unlock();
  const urls = remix.soundUrlsOf(o);
  await engine.loadSounds(urls, remix.db);
  const beat = view.playhead ?? remix.playbackStart;
  previewer.play(remix.previewEvents(o, remix.tempo.tempoAt(beat)));
  setTimeout(() => { if (mode !== 'playing') engine.stopKeepAlive(); }, 5000);
}

// ---------------------------------------------------------------- 読み込み・新規

let musicError = null;
async function applyLoaded(res, name, { music, extra, note } = {}) {
  remix = res.remix;
  fileName = normalizeRemixName(name);
  extraFiles = extra || [];
  musicFile = music || null;
  musicBuf = null;
  remix.musicPresent = !!musicFile;
  undoStack.length = 0;
  redoStack.length = 0;
  multiSelect = false;
  armed = null;
  sw = null;
  pasteArmed = false;
  view.armed = null;
  await loadTexturesFromExtra();
  view.setRemix(remix);
  shownGame = null;
  currentTab = 'used';
  $('search').value = '';
  renderGrid();
  $('listHead').textContent = t('パターン');
  $('list').innerHTML = `<div class="empty">${esc(t('ミニゲームを選ぶと、パターンが並びます。名前を押してからトラックの空いている所をタップすると置けます。スピーカーのボタンで試聴できます。'))}</div>`;
  // 効果音は、再生開始の旗から 100 拍ぶんだけ先に読み、残りは裏で（v1.48.0）
  stopBgSounds();
  const sounds = soundsNear(remix.playbackStart - 2, remix.playbackStart + SOUND_FIRST_BEATS);
  const failed = await engine.loadSounds(sounds, remix.db, (d, total) => showLoading(name, t('効果音を読み込み中 {d} / {n}', { d, n: total }), 0.25 + 0.75 * (d / total)));
  startBgSounds(soundOrderFrom(remix.playbackStart));
  warmStretchSoon();
  if (musicFile) {
    showLoading(name, t('音楽を読み込み中…'), 1);
    try {
      const b = musicFile.bytes;
      musicBuf = await engine.decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
      musicBuf.rhreLeadIn = rhreMusicLeadIn(b, musicBuf);
    } catch (e) {
      failed.push('music');
      musicError = e;
    }
  }
  $('loading').hidden = true;
  if (musicError) {
    const ext = (musicFile?.extension || '').toUpperCase();
    showErrorBox(t('音楽を読み込めませんでした'), t('リミックスは開けましたが、入っている音楽（{ext}）をこの端末では再生できませんでした。形式が対応していないか、音楽のデータが壊れています。メニューの「音楽を選ぶ」で入れ直せます。', { ext: ext || '?' }), musicError);
    musicError = null;
  }
  loadMissingN = res.missing?.length || 0;
  setLoadWarn(loadMissingN, failed.length);
  setStatus(summaryText());
  $('version').textContent = `RHRE Web v${VERSION} ／ DB v${remix.raw.databaseVersion ?? '?'}`;
  $('helpDiag').textContent = `データベース: ${remix.db.commit}${res.missing?.length ? ' ／ 見つからない ID: ' + res.missing.slice(0, 6).join(', ') : ''}`;
  updateTimebox(remix.tempo.b2s(remix.playbackStart), remix.playbackStart);
  updateCtxbar();
  if (note) toast(t(note), 3500, 'info');
  // カスタム効果音を使っているのに、この端末に無いとき
  // 部屋に入ったときは出さない（部屋のサーバーが効果音を扱えれば、部屋の人から届く。v1.54.0）
  if (!(room.client && room.info.snd) && remix.entities.some((e) => !e.o && (e.isCustom || /^custom_/.test(e.id)))) {
    toast(t('このリミックスはカスタム効果音を使っています。「カスタム」のタブで、同じフォルダ（または zip）を追加すると鳴ります。'), 7000, 'info');
  }
  if (metronome) loadMetronomeSound();
}

// remix.js から来る読み込みの途中の文（日本語）を、画面の言語に
function loadStatusText(msg) {
  const m = /^ミニゲームの定義を読み込み中 (\d+)\/(\d+)（(.*)）$/.exec(msg);
  return m ? t('ミニゲームの定義を読み込み中 {d}/{n}（{g}）', { d: m[1], n: m[2], g: m[3] }) : t(msg);
}
async function withLoading(name, job, bytes, { roomJob = false, keep = true, backup = true } = {}) {
  const replacing = room.active && !roomJob;
  if (replacing && !(room.allowLoad > Date.now())) { toast(t('部屋にいる間は、ほかのリミックスを開けません。先に「みんなで編集」から部屋を抜けてください。'), 4000, 'info'); return; }
  room.allowLoad = 0;
  stopPlayback();
  loading = true;
  updateButtons();
  showLoading(name, t('開いています…'), 0);
  try {
    // 入れ替わる前のリミックスを「前のリミックス」に取っておく（部屋にいる間は、部屋の巻き戻しと入る前のリミックスがあるので取らない）
    if (backup && !roomJob && !room.client) await keepPrevRemix().catch((e) => console.error('keepPrevRemix', e));
    await job((msg, f) => showLoading(name, loadStatusText(msg), f * 0.25));
    remixKeep = keep;
    scheduleAutosave();
    saveMusicToStore();
    unsavedChanges = false;
    // 部屋にいるとき：開いたリミックスを、部屋のリミックスとして全員に送る
    if (replacing && room.active && remix) roomReplaceRemix();
  } catch (e) {
    console.error(e);
    showErrorBox(t('開けませんでした'), loadErrorCause(e, bytes), e, () => { if (!remix) newRemix(); });
  } finally {
    loading = false;
    updateButtons();
    view.dirty = true;
  }
}

function openBuffer(ab, name, opts = {}) {
  name = normalizeRemixName(name);
  return withLoading(name, async (onStatus) => {
    const res = await loadRemix(ab, { onStatus });
    await applyLoaded(res, name, { music: res.music, extra: res.extraFiles });
  }, new Uint8Array(ab, 0, Math.min(ab.byteLength, 64)), opts);
}

// サンプルは開くたびに、どれか 1 つをランダムに
const SAMPLES = ['sample.rhref', 'sample2.rhref'];
async function openSample() {
  try {
    const file = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    const res = await fetch('samples/' + file);
    if (!res.ok) throw new Error(`サンプルが見つかりません (${res.status})`);
    await openBuffer(await res.arrayBuffer(), file, { keep: false });
  } catch (e) {
    showErrorBox(t('開けませんでした'), isNetworkError(e) ? t('サンプルをダウンロードできませんでした。インターネットにつながっているか確かめてください。') : t('サンプルを開けませんでした。'), e);
  }
}

function newRemix() {
  return withLoading(t('新しいリミックス'), async (onStatus) => {
    const res = await loadRemixJSON(emptyRemixJSON(), { onStatus });
    await applyLoaded(res, 'remix.rhref', { note: '新しいリミックスです。下の「GBA」などのタブからミニゲームを選んで置いてください。' });
    currentTab = 'tengoku';
    renderGrid();
  }, undefined, { keep: false });
}

// src：ほかのタブのリミックスのコピーを開くとき { rec, music }（ないときは、このタブのスロット）
async function openAutosave(src) {
  const rec = src ? src.rec : await store.get(slotKey('remix'));
  if (!rec?.json) return false;
  const music = src ? src.music : await store.get(slotKey('music'));
  await withLoading(rec.name || 'remix.rhref', async (onStatus) => {
    const res = await loadRemixJSON(rec.json, { onStatus });
    await applyLoaded(res, rec.name || 'remix.rhref', { music: music || null, extra: rec.extra || [], note: '前回の続きを開きました（自動保存）' });
  }, undefined, { backup: false, keep: rec.keep !== false });
  return !!remix;
}

// ---------------------------------------------------------------- 保存

function buildRhref() {
  // 部屋でほかの人から届いた曲は、保存するファイルに入れない（曲を持っている人のファイルにだけ入る）
  const music = musicFile && !musicFile.fromRoom ? musicFile : null;
  const json = remix.toJSON(music);
  // 画像のブロックと、ゲームの表示のブロック（自分で決めた画像）が使う画像
  const used = usedTexKeys();
  json.textures = [...used];
  const files = [{ name: 'remix.json', data: new TextEncoder().encode(JSON.stringify(json)) }];
  if (music) files.push({ name: 'music.bin', data: music.bytes });
  for (const f of extraFiles) {
    const m = /^(.+)\.png$/i.exec(f.name);
    if (m && !used.has(m[1])) continue;
    files.push(f);
  }
  return makeZip(files, 'Rhythm Heaven Remix Editor Refresh savefile - RHRE Web');
}

let saveUrl = null;
function save() {
  if (!remix || loading) return;
  const name = normalizeRemixName((fileName || 'remix.rhref').replace(/[\\/:*?"<>|]/g, '_'));
  let blob;
  try {
    blob = buildRhref();
  } catch (e) {
    console.error(e);
    const mem = e instanceof RangeError || /memory|allocation|too large/i.test(e?.message || '');
    showErrorBox(t('保存できませんでした'), mem
      ? t('ファイルを作る途中でメモリが足りなくなりました。ほかのアプリやタブを閉じてから、もう一度保存してください。')
      : t('.rhref ファイルを作る途中で問題が起きました。'), e);
    return;
  }
  const size = blob.size > 1048576 ? `${(blob.size / 1048576).toFixed(1)} MB` : `${Math.ceil(blob.size / 1024)} KB`;
  const showLink = () => {
    if (saveUrl) URL.revokeObjectURL(saveUrl);
    saveUrl = URL.createObjectURL(blob);
    const a = $('saveLink');
    a.href = saveUrl;
    a.download = name;
    $('saveMsg').textContent = t('{name}（{size}）。下のボタンで保存します。RHRE fresh でそのまま開けます。', { name, size });
    $('saveModal').hidden = false;
  };
  if (!isTouch || isAndroid) {
    try {
      if (saveUrl) URL.revokeObjectURL(saveUrl);
      saveUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = saveUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      unsavedChanges = false;
      toast(`${t('保存しました')}：${name}`, 2500, 'info');
    } catch (e) {
      console.error(e);
      showErrorBox(t('保存できませんでした'), t('ダウンロードを始められませんでした。ブラウザの設定でダウンロードが止められていないか確かめてください。'), e);
    }
    return;
  }
  try {
    const file = new File([blob], name, { type: 'application/octet-stream' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }) // 文字（title）は渡さない。渡すと iPhone の「ファイルに保存」で .txt も保存される
        .then(() => { unsavedChanges = false; toast(`${t('保存しました')}：${name}`, 2500, 'info'); })
        .catch((err) => {
          if (err?.name === 'AbortError') return; // 自分で閉じた
          console.error(err);
          showLink();
          const why = err?.name === 'NotAllowedError'
            ? t('共有の画面を開くことをブラウザに止められました。')
            : t('共有の画面でエラーが起きました。');
          $('saveMsg').textContent = `${why}${t('代わりに下のボタンで保存してください。')}（${err?.name || ''}${err?.message ? ': ' + err.message : ''}）`;
        });
      return;
    }
  } catch (e) { console.error(e); /* 共有できなければリンクで */ }
  showLink();
}

// ---------------------------------------------------------------- テンポ・音楽のダイアログ

// トラックの下の段をタップ → テンポ／拍子／音楽の音量を1つの画面で（近くに印があればそれを編集）
let markerCtx = null;
function openMarker(beat, snapped, tol) {
  if (!remix) return;
  if (mode === 'playing') { toast(t('再生中は編集できません。■ で止めてから編集してください。'), 2500, 'info'); return; }
  const tempo = remix.near(remix.tempoTrackers, beat, tol);
  const ts = remix.near(remix.timeSignatures, beat, tol);
  const vol = remix.near(remix.musicVolumes, beat, tol);
  markerCtx = { beat: snapped, tempo, ts, vol };
  setMarkerKind(tempo ? 'tempo' : vol ? 'vol' : ts ? 'ts' : 'tempo');
  $('markerModal').hidden = false;
}

// テンポ・音量の印をドラッグで動かしたとき
function moveMarker(kind, from, to) {
  if (!remix) return;
  // 選んでいるテンポの変更の印を動かしたときは、選んでいるもの全部を同じだけ動かす（v1.38.0）
  if (kind === 'tempo' && tempoGroupDrag(from)) {
    const tm = tempoMovePlan(to - from);
    if (!tm.ok) { tempoMoveToast(tm); return; }
    if (edit(() => applyTempoMove(tm))) {
      reselectMovedTempos(tm);
      setStatus(t('テンポの変更 {m} 個を動かしました', { m: tm.moving.length }));
    }
    return;
  }
  const list = kind === 'tempo' ? remix.tempoTrackers : remix.musicVolumes;
  if (list.some((m) => Math.abs(m.beat - to) < 1e-6)) { toast(t('その位置にはもう印があります'), 2500); return; }
  const b = +to.toFixed(3);
  if (edit(() => remix.moveMarker(kind, from, to))) setStatus(t(kind === 'tempo' ? 'テンポを拍 {b} に動かしました' : '音量の変化を拍 {b} に動かしました', { b }));
}

// 拍子の大きな数字をタップ → 数字の上に入力欄を出して、そのままキーボードで入れる
let tsEd = null;
const tsInput = $('tsEdit');
function placeTsEditor() {
  if (!tsEd || !remix) return;
  const ts = remix.timeSignatures.find((x) => Math.abs(x.beat - tsEd.beat) < 1e-6);
  if (!ts) { closeTsEditor(false); return; }
  const b = view.timeSigBox(ts, tsEd.part);
  const r = $('view').getBoundingClientRect();
  const s = b.size;
  Object.assign(tsInput.style, {
    left: `${Math.round(r.left + b.x - 6)}px`,
    top: `${Math.round(r.top + b.cy - s * 0.55)}px`,
    width: `${Math.round(Math.max(b.w, s * 1.15) + 14)}px`,
    height: `${Math.round(s * 1.1)}px`,
    fontSize: `${Math.round(s)}px`,
  });
}
function openTsEditor(box) {
  if (!remix || mode === 'playing') return;
  closeTsEditor(true);
  tsEd = { beat: box.ts.beat, part: box.part, opened: performance.now() };
  tsInput.value = String(box.part === 'top' ? box.ts.perMeasure : box.ts.unit);
  tsInput.hidden = false;
  placeTsEditor();
  view.tsEditing = { beat: tsEd.beat, part: tsEd.part };
  view.dirty = true;
  tsInput.focus();
  try { tsInput.setSelectionRange(0, tsInput.value.length); } catch (_) { /* 選べない環境 */ }
  setStatus(t(box.part === 'top' ? '1小節の拍数を入れてください' : '音符（2・4・8・16）を入れてください'));
}
function closeTsEditor(commit) {
  if (!tsEd) return;
  const ed = tsEd;
  tsEd = null;
  tsInput.hidden = true;
  view.tsEditing = null;
  view.dirty = true;
  if (!commit || !remix) return;
  const ts = remix.timeSignatures.find((x) => Math.abs(x.beat - ed.beat) < 1e-6);
  const raw = tsInput.value.trim();
  if (!ts || !raw) return;
  const v = parseInt(raw, 10);
  if (ed.part === 'top') {
    if (!(v >= 1 && v <= 64)) { toast(t('拍数は 1〜64 の数で入れてください'), 2500); return; }
    if (v !== ts.perMeasure && edit(() => remix.setTimeSignature(ts.beat, v, ts.unit))) setStatus(t('拍子を {n}/{u} にしました', { n: v, u: ts.unit }));
  } else {
    if (![2, 4, 8, 16].includes(v)) { toast(t('音符は 2・4・8・16 のどれかで入れてください'), 2500); return; }
    if (v !== ts.unit && edit(() => remix.setTimeSignature(ts.beat, ts.perMeasure, v))) setStatus(t('拍子を {n}/{u} にしました', { n: ts.perMeasure, u: v }));
  }
}
tsInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); tsInput.blur(); }
  else if (e.key === 'Escape') { e.preventDefault(); closeTsEditor(false); }
});
tsInput.addEventListener('input', () => { tsInput.value = tsInput.value.replace(/[^0-9]/g, '').slice(0, 2); });
tsInput.addEventListener('blur', () => closeTsEditor(true));
// iPhone でキーボードを確実に出す：指を離した瞬間にもう一度入力欄へ
$('view').addEventListener('touchend', (e) => {
  if (tsEd && performance.now() - tsEd.opened < 800) {
    e.preventDefault();
    if (document.activeElement !== tsInput) tsInput.focus();
  }
}, { passive: false });
$('view').addEventListener('pointerdown', () => { if (tsEd && performance.now() - tsEd.opened > 300) tsInput.blur(); });
$('view').addEventListener('wheel', () => { if (tsEd) tsInput.blur(); }, { passive: true });
window.addEventListener('resize', placeTsEditor);
window.visualViewport?.addEventListener('resize', placeTsEditor);

function setMarkerKind(kind) {
  markerCtx.kind = kind;
  for (const b of document.querySelectorAll('#markerModal [data-mt]')) b.classList.toggle('on', b.dataset.mt === kind);
  $('mtTempo').hidden = kind !== 'tempo';
  $('mtTs').hidden = kind !== 'ts';
  $('mtVol').hidden = kind !== 'vol';
  const fmtB = (b) => +b.toFixed(3);
  let existing = null, first = false;
  if (kind === 'tempo') {
    existing = markerCtx.tempo;
    first = !!existing && (existing.isImmutable || Math.abs(existing.beat) < 1e-6);
    const b = existing ? existing.beat : markerCtx.beat;
    $('markerInfo').textContent = existing ? t('拍 {b} のテンポです。', { b: fmtB(b) }) + (first ? t('最初のテンポなので削除はできません。') : t('印を長押しすると、左右に動かせます。')) : t('拍 {b} から、このテンポに変わります。', { b: fmtB(b) });
    $('tempoInput').value = String(+(existing ? existing.bpm : remix.tempo.tempoAt(b)).toFixed(2));
    $('rampInput').value = String(existing ? existing.width : 0);
    const ratio = existing ? Number(existing.swingRatio) : 50;
    $('swingSelect').value = [50, 60, 67, 75].includes(ratio) ? String(ratio) : '50';
    $('swingDiv').value = existing && Number(existing.swingDivision) === 0.5 ? '0.5' : '1';
  } else if (kind === 'ts') {
    existing = markerCtx.ts;
    first = !!existing && Math.abs(existing.beat) < 1e-6;
    const b = existing ? existing.beat : Math.round(markerCtx.beat);
    $('markerInfo').textContent = (existing ? t('拍 {b} の拍子です。', { b: fmtB(b) }) + (first ? t('最初の拍子なので削除はできません。') : '') : t('拍 {b} から、この拍子になります。', { b: fmtB(b) })) + t('大きな数字をタップしても変えられます。');
    const cur = existing || remix.measureAt(b);
    $('tsBeats').value = String(existing ? existing.perMeasure : cur.perMeasure || 4);
    $('tsUnit').value = String(existing ? existing.unit : 4);
  } else {
    existing = markerCtx.vol;
    const b = existing ? existing.beat : markerCtx.beat;
    $('markerInfo').textContent = existing ? t('拍 {b} の音楽の音量です。', { b: fmtB(b) }) + t('印を長押しすると、左右に動かせます。') : t('拍 {b} から、音楽の音量が変わります。', { b: fmtB(b) });
    $('volInput').value = String(existing ? existing.volume : Math.round(remix.musicVolumeAt(b + 1e-6) * 100));
    $('volRamp').value = String(existing ? existing.width : 0);
  }
  $('markerDel').hidden = !existing || first;
}
for (const b of document.querySelectorAll('#markerModal [data-mt]')) b.addEventListener('click', () => setMarkerKind(b.dataset.mt));

$('markerOk').addEventListener('click', () => {
  const k = markerCtx.kind;
  if (k === 'tempo') {
    const v = parseFloat($('tempoInput').value);
    if (!(v >= 5 && v <= 600)) { toast(t('テンポは 5〜600 の数で入れてください'), 2500); return; }
    const b = markerCtx.tempo ? markerCtx.tempo.beat : markerCtx.beat;
    const width = Math.max(0, parseFloat($('rampInput').value) || 0);
    edit(() => {
      remix.setTempo(b, Math.round(v * 1000) / 1000, { width, swingRatio: Number($('swingSelect').value), swingDivision: Number($('swingDiv').value) });
      // 自分で直したテンポは、もう音楽開始と一緒には動かさない
      const tk = remix.tempoTrackers.find((x) => Math.abs(x.beat - b) < 1e-6);
      if (tk) { delete tk.auto; delete tk.songSec; }
    });
  } else if (k === 'ts') {
    const n = clamp(parseInt($('tsBeats').value, 10) || 4, 1, 64);
    const u = Number($('tsUnit').value) || 4;
    const b = markerCtx.ts ? markerCtx.ts.beat : Math.round(markerCtx.beat);
    edit(() => remix.setTimeSignature(b, n, u));
  } else {
    const v = parseFloat($('volInput').value);
    if (!(v >= 0 && v <= 200)) { toast(t('音量は 0〜200 の数で入れてください'), 2500); return; }
    const b = markerCtx.vol ? markerCtx.vol.beat : markerCtx.beat;
    const width = Math.max(0, parseFloat($('volRamp').value) || 0);
    edit(() => remix.setMusicVolume(b, Math.round(v), width));
  }
  $('markerModal').hidden = true;
});
$('markerDel').addEventListener('click', () => {
  const k = markerCtx.kind;
  if (k === 'tempo' && markerCtx.tempo) edit(() => remix.removeTempo(markerCtx.tempo.beat));
  if (k === 'ts' && markerCtx.ts) edit(() => remix.removeTimeSignature(markerCtx.ts.beat));
  if (k === 'vol' && markerCtx.vol) edit(() => remix.removeMusicVolume(markerCtx.vol.beat));
  $('markerModal').hidden = true;
});
$('markerCancel').addEventListener('click', () => { $('markerModal').hidden = true; });

function openMusicStart() {
  if (!remix) return;
  if (roomStartLocked()) { roomStartLockedToast(); return; }
  $('musicStartInput').value = String(+remix.musicStartSec.toFixed(3));
  $('musicAuto').hidden = guide.on && guide.step === 'start';
  $('musicInfo').textContent = musicFile
    ? t('「{f}」が鳴り始める時刻（秒）です。赤い旗をドラッグしても動かせます。', { f: musicFile.filename })
    : t('まだ音楽を選んでいません。先にメニューの「音楽を選ぶ」から選んでください。');
  $('musicModal').hidden = false;
}
$('musicAlign').addEventListener('click', () => { $('musicStartInput').value = String(+remix.tempo.b2s(remix.playbackStart).toFixed(3)); });
$('musicAuto').addEventListener('click', () => {
  if (!musicBuf) { toast(t('先に音楽を選んでください'), 2500, 'info'); return; }
  $('musicStartInput').value = String(+(remix.tempo.b2s(0) - detectOnset(musicBuf) - (musicBuf.rhreLeadIn || 0)).toFixed(3));
});
$('musicOk').addEventListener('click', () => {
  const v = parseFloat($('musicStartInput').value);
  if (!Number.isFinite(v)) { toast(t('秒を数で入れてください'), 2500); return; }
  edit(() => { remix.musicStartSec = v; remix.relocateAutoTempos(musicBuf?.rhreLeadIn || 0); });
  $('musicModal').hidden = true;
});
$('musicCancel').addEventListener('click', () => { $('musicModal').hidden = true; });

$('musicInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f || !remix) return;
  const ok = await loadMusicBytes(new Uint8Array(await f.arrayBuffer()), f.name, { manualStart: guide.on });
  if (ok) { const p = parseSongName(f.name); roomOfferSong(() => askTempo({ bpm: p.bpm })); }
});

let confirmAction = null;
let confirmCancelAction = null;
// altLabel を渡すと、2 つ目のボタン（altLabel、押すと onCancel）を出す。そのときの左上の × は、何もせずに閉じるだけ
// （渡さないときは、× ＝「やめる」で onCancel）
let confirmAltAction = null;
function confirmBox(title, msg, okLabel, fn, onCancel, altLabel) {
  $('confirmTitle').textContent = title;
  $('confirmMsg').textContent = msg;
  $('confirmOk').textContent = okLabel;
  $('confirmAlt').hidden = !altLabel;
  $('confirmAlt').textContent = altLabel || '';
  confirmAction = fn;
  confirmAltAction = altLabel ? onCancel || null : null;
  confirmCancelAction = altLabel ? null : onCancel || null;
  $('confirmModal').hidden = false;
}
function closeConfirm() { $('confirmModal').hidden = true; confirmAction = null; confirmAltAction = null; confirmCancelAction = null; confirmBack(); }
// 確かめの画面を、別のウィンドウに出したチャットの中に出す（閉じたら元に戻す）
let confirmHome = null;
function confirmToPip() {
  const el = $('confirmModal');
  if (!chatPip || !el || confirmHome) return;
  confirmHome = { el, parent: el.parentNode, next: el.nextSibling };
  chatPip.document.body.appendChild(el);
}
function confirmBack() {
  const h = confirmHome;
  if (!h) return;
  confirmHome = null;
  h.parent.insertBefore(h.el, h.next && h.next.parentNode === h.parent ? h.next : null);
}
$('confirmOk').addEventListener('click', () => { const f = confirmAction; closeConfirm(); f?.(); });
$('confirmAlt').addEventListener('click', () => { const f = confirmAltAction; closeConfirm(); f?.(); });
$('confirmCancel').addEventListener('click', () => { const f = confirmCancelAction; closeConfirm(); f?.(); });

// ---------------------------------------------------------------- 再生

let watchTimer = 0;
function watchAudio() {
  const ctx = engine.ctx;
  if (!ctx) return;
  const t0 = ctx.currentTime;
  clearTimeout(watchTimer);
  watchTimer = setTimeout(() => {
    if (mode !== 'playing') return;
    if (ctx.state !== 'running' || ctx.currentTime - t0 < 0.2) {
      const st = ctx.state;
      stopPlayback();
      engine.stale = true;
      // 鳴らなかった端末では、次の ▶ から無音の <audio> も使う（覚えておく）
      if (!engine.useKeepAlive) { engine.useKeepAlive = true; settings.keepAlive = true; saveSettings(); }
      toast(t('音を開始できませんでした（状態: {s}）。もう一度 ▶ を押してください。続くときはアプリを閉じて開き直してください。', { s: st }), 9000);
    }
  }, 900);
}

// 再生中は画面が消えないようにする（Screen Wake Lock。iPhone は iOS 16.4 以降の Safari、ホーム画面のアプリは iOS 18.4 以降）。
// 一時停止・停止・最後まで行ったら放す。アプリが裏に回ると端末が自動で放すので、戻ってきて再生中ならまた頼む
let playWake = null, playWakeAsking = false;
async function keepScreenOn() {
  if (playWake || playWakeAsking || !navigator.wakeLock || document.hidden) return;
  playWakeAsking = true;
  try {
    const w = await navigator.wakeLock.request('screen');
    w.addEventListener('release', () => { if (playWake === w) playWake = null; });
    if (mode === 'playing') playWake = w; else w.release().catch(() => {});
  } catch (_) { /* できない端末・ブラウザでは何もしない */ }
  playWakeAsking = false;
}
function letScreenSleep() {
  const w = playWake;
  playWake = null;
  w?.release().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'playing') keepScreenOn(); });

function startPlayback(fromSec) {
  previewer.stop();
  if (bgSounds.active && !room.together) {
    const beat = remix.tempo.s2b(fromSec);
    bgFront(soundsNear(beat - 2, beat + SOUND_FIRST_BEATS));
    if (soundsNear(beat - 2, beat + 16).some((u) => !soundReady(u))) { mode = 'stopped'; waitSoundsThenPlay(fromSec); return; }
  }
  soundWait++;
  player.metronome = metronome;
  player.metroOff = metroOff;
  player.onEnd = () => {
    mode = 'stopped';
    room.together = false;
    letScreenSleep();
    view.playhead = null;
    view.dirty = true;
    engine.stopKeepAlive();
    updateButtons();
    updateCtxbar();
    updateTimebox(remix.tempo.b2s(remix.playbackStart), remix.playbackStart);
  };
  player.start(remix, musicBuf, fromSec);
  mode = 'playing';
  keepScreenOn();
  updateButtons();
  updateCtxbar();
  watchAudio();
}

function play() {
  if (!remix || loading || mode === 'playing') return;
  // イベントの評価：主催者の ▶ は、みんなで再生
  if (room.other && room.ev?.phase === 'judge' && room.you?.host && mode !== 'paused') { roomPlayTogether(); return; }
  engine.unlock(); // iPhone ではタップの中で音を有効にする必要がある（await より前に呼ぶ）
  $('toast').hidden = true;
  const fresh = mode !== 'paused';
  const from = fresh ? remix.tempo.b2s(remix.playbackStart) : pausedSec;
  startPlayback(from);
  if (playMode && (fresh || rewound)) { resetJudge(); judge?.skipBefore(from - 0.05); }
  rewound = false;
}

// 0拍目に戻る：再生中ならそこから続けて再生。止まっているときは 0拍目で一時停止にして、次の ▶ はそこから
function rewind() {
  if (!remix || loading) return;
  const from = remix.tempo.b2s(0);
  view.momentum = null;
  view.lastUser = 0;
  view.scrollBeat = -(view.W * 0.3) / view.ppb;
  view.dirty = true;
  $('subtitle').hidden = true;
  if (mode === 'playing') {
    startPlayback(from);
    if (playMode) { resetJudge(); judge?.skipBefore(from - 0.05); }
    return;
  }
  previewer.stop();
  pausedSec = from;
  mode = 'paused';
  rewound = true;
  view.playhead = 0;
  updateTimebox(from, 0);
  updateButtons();
  updateCtxbar();
}

function pause() {
  if (mode !== 'playing') return;
  player.pause();
  pausedSec = player.pausedAt;
  mode = 'paused';
  roomApplyDeferred();
  flushRoomNotice();
  letScreenSleep();
  engine.stopKeepAlive();
  updateButtons();
  updateCtxbar();
}

function stopPlayback() {
  rewound = false;
  soundWait++; // 効果音の読み込みを待っていたら、続きから再生しない
  player.stop();
  previewer.stop();
  engine.stopKeepAlive();
  if (mode !== 'stopped' && remix) {
    // 停止したら時間の表示は再生開始位置に戻すが、画面のスクロールはそのまま
    updateTimebox(remix.tempo.b2s(remix.playbackStart), remix.playbackStart);
  }
  mode = 'stopped';
  roomApplyDeferred();
  flushRoomNotice();
  if (room.together) { if (room.you?.host) room.client?.stop(); room.together = false; }
  letScreenSleep();
  view.playhead = null;
  view.resetEffects();
  $('subtitle').hidden = true;
  updateButtons();
  updateCtxbar();
}

// 画面の中央下の字幕（曲名・アーティスト名は view.js の帯で出す）
function updateSubtitle(beat) {
  const active = remix.subtitles.filter((s) => beat >= s.beat && beat < s.beat + s.width);
  const el = $('subtitle');
  const text = active.map((s) => s.subtitle).join('\n');
  if (text) { if (el.textContent !== text) el.textContent = text; el.hidden = false; }
  else el.hidden = true;
}

// 画面の遅れ（設定の「編集画面」。ワイヤレスイヤホンなどで音が遅れて届くとき、再生バー・ブロックが光る時刻・字幕・時間の表示を
// 同じだけ遅らせて、聞こえる音に合わせる。はじめは 0＝今までどおり。プレイアロングの判定は paTime で別に合わせる）
const visualLag = () => clamp(Number(settings.avDelay) || 0, 0, 500) / 1000;

function frame(now) {
  if (remix && mode === 'playing') {
    const t = player.time - visualLag() * (player.speed || 1); // 画面に出す時刻
    const beat = remix.tempo.s2b(t);
    view.playhead = beat;
    view.follow(beat);
    const vis = player.takeVisual(t); // 光らせないときも、たまらないように取り出す
    if (settings.cueFlash !== false) for (const { ent, leaf } of vis) { // 設定の「キューを光らせる」（v1.44.0。はじめは光らせる）
      if (!leaf || (leaf.beat >= ent.beat - 1e-6 && leaf.beat < ent.beat + ent.width + 1e-6)) ent.flashAt = now;
      if (leaf) (ent.leafFlash ||= []).push({ ...leaf, at: now });
    }
    view.updateEffects(beat, now); // 画面揺れ・曲名の帯
    view.dirty = true;
    updateTimebox(Math.max(t, player.t0), remix.tempo.s2b(Math.max(t, player.t0)));
    updateSubtitle(beat);
    if (playMode && judge) judge.update(paTime(false), paTime(true));
  } else if (remix && mode === 'paused') {
    view.playhead = remix.tempo.s2b(pausedSec);
  }
  // 揺れるのは再生中だけ（RHRE fresh も PLAYING のときだけ）
  if (mode !== 'playing' && view.shake) { view.shake = null; view.dirty = true; }
  if (playMode && judge) syncHolding();
  if (room.active) roomTick(now);
  keyScroll(now);
  view.stepMomentum(now);
  if (guide.on) positionCoachRing();
  if (view.dirty && !videoJob) {
    view.dirty = false;
    view.draw(now);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- ボタン

function doAction(act) {
  // イベント：ほかの人の作品は保存・書き出しできない。曲は主催者が決めたもの
  if (room.other && ['save', 'export', 'video'].includes(act)) { toast(t('ほかの人の作品は、保存や書き出しができません'), 3000, 'info'); return; }
  if (room.ev && !room.you?.host && ['musicRemove', 'musicStart'].includes(act)) { toast(t('イベントの曲は、主催者が決めます'), 3000, 'info'); return; }
  switch (act) {
    case 'new':
      if (room.active) { roomNeedHost('new', () => { roomAllowLoad(); newRemix(); }); break; }
      confirmBox(t('新規作成'), t('今のリミックスを閉じて、新しく始めますか？今のリミックスは、メニューの「前のリミックス」から戻せます。'), t('新規作成'), () => newRemix());
      break;
    case 'open':
      if (room.active) { roomNeedHost('open', () => { roomAllowLoad(); $('fileInput').click(); }, { gesture: true }); break; }
      $('fileInput').click();
      break;
    case 'sample':
      if (room.active) { roomNeedHost('sample', () => { roomAllowLoad(); openSample(); }); break; }
      confirmBox(t('サンプルを開く'), t('今のリミックスを閉じて、サンプルを開きますか？今のリミックスは、メニューの「前のリミックス」から戻せます。'), t('開く'), () => openSample());
      break;
    case 'prev': openPrevList(); break;
    case 'save': openSave(); break;
    case 'export': exportWav(); break;
    case 'video': openVideoExport(); break;
    case 'music': openSongPicker(); break;
    case 'tapTempo': openTapTempo('menu'); break;
    case 'tapBeats': openTapBeatsWin(); break;
    case 'autoTempo':
      // 曲を選んだあとで（部屋の曲でも）、テンポを自動検出する。音楽の開始位置は動かさない
      if (!musicBuf) { toast(t('音楽は選ばれていません'), 2000, 'info'); break; }
      askTempo(null, { later: true });
      $('tempoAskAuto').click();
      break;
    case 'guide': startGuide(); break;
    case 'musicStart': openMusicStart(); break;
    case 'editKeys': openEditKeys(); break;
    case 'musicRemove':
      if (!musicFile) { toast(t('音楽は選ばれていません'), 2000, 'info'); break; }
      confirmBox(t('音楽を外す'), t('「{f}」を外しますか？', { f: musicFile.filename }), t('外す'), () => {
        musicFile = null; musicBuf = null; remix.musicPresent = false; view.dirty = true; saveMusicToStore(); scheduleAutosave();
      });
      break;
    case 'help': openHelp(); break;
    case 'news': openNews(newsSince); break;
    case 'tracks': roomNeedHost('tracks', openTracks); break;
    case 'flipTracks':
      // v1.9.7 までの RHRE Web はトラックを上から数えていたので、そのころ作ったリミックスは上下が逆に見える。ワンタップで直せるように
      roomNeedHost('flip', () => confirmBox(t('トラックの上下を反転'), t('すべてのブロックの段を、上下ひっくり返しますか？ RHRE Web v1.9.7 までに作ったリミックスは、上下が逆に見えます（RHRE fresh と向きをそろえたため）。元に戻すボタンで戻せます。'), t('反転する'), () => {
        if (edit(() => { for (const e of remix.entities) e.track = remix.trackCount - e.track - e.height; })) {
          toast(t('トラックの上下を反転しました'), 2500, 'info');
        }
      }));
      break;
    case 'present': startPresentation(); break;
    case 'room': openRoomModal(); break;
    case 'playmode': setPlayMode(!playMode); break;
    case 'tour': startTour(); break;
  }
}

$('menuBtn').addEventListener('click', () => { closeFeatureTip('tipCollab'); $('menuModal').hidden = false; });
$('menuModal').addEventListener('click', (e) => {
  if (e.target === $('menuModal')) { $('menuModal').hidden = true; return; }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  $('menuModal').hidden = true;
  if (act !== 'close') doAction(act);
});
$('newBtn').addEventListener('click', () => doAction('new'));
$('openBtn').addEventListener('click', () => doAction('open'));
$('saveBtn').addEventListener('click', () => doAction('save'));
$('exportBtn').addEventListener('click', () => doAction('export'));
$('musicBtn').addEventListener('click', () => doAction('music'));
$('undoBtn').addEventListener('click', undo);
$('redoBtn').addEventListener('click', redo);

$('fileInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  let ab;
  try {
    ab = await f.arrayBuffer();
  } catch (err) {
    console.error(err);
    showErrorBox(t('開けませんでした'), t('ファイルを読み取れませんでした。iCloud などにあって端末にまだダウンロードされていないか、読み取りが許可されていない可能性があります。ファイル App で一度開いてから、もう一度選んでください。'), err);
    return;
  }
  if (await isCustomSoundZip(ab, f.name)) { importCustomZip(f); return; }
  openBuffer(ab, f.name);
});
// .zip の中に remix.json が無ければ、カスタム効果音のフォルダとして読む
async function isCustomSoundZip(ab, name) {
  if (!/\.zip$/i.test(name)) return false;
  try {
    const zip = await readZip(ab);
    return !zip.has('remix.json') && zip.names.some((n) => PACK_AUDIO.test(n));
  } catch (_) { return false; }
}
$('playBtn').addEventListener('click', play);
$('pauseBtn').addEventListener('click', pause);
$('stopBtn').addEventListener('click', stopPlayback);
// メトロノームの音（RHRE fresh と同じく、データベースの countInEn/cowbell）を読み込んでおく
async function loadMetronomeSound() {
  if (!remix) return;
  try {
    const id = 'countInEn/cowbell';
    await remix.db.ensureAll([id]);
    const o = remix.db.get(id);
    if (!o) return;
    const url = remix.db.soundUrl(o);
    await engine.loadSounds([url], remix.db);
    player.metronomeUrl = url;
  } catch (_) { /* 読めなければ、代わりの音で鳴らす */ }
}
function setMetronome(on) {
  metronome = on;
  player.metronome = metronome;
  view.metronome = metronome; // Play-Yan も（RHRE fresh と同じく、メトロノームを入れているときだけ）
  view.dirty = true;
  if (metronome) loadMetronomeSound();
  $('metroBtn').classList.toggle('on', metronome);
  $('metroBtn').classList.toggle('ura', metroOff); // 裏拍のときは紫
  $('metroBtn').setAttribute('aria-pressed', String(metronome));
}
// 押すと入／切。長押しすると、iPhone のフリック入力のように左右に四角が出て、左へ滑らせて離すと表拍・右は裏拍（メトロノームも入る）。
// まん中で離すと、押したときと同じ入／切。長押しを待たずに左右へ滑らせてもよい（v1.57.0）。
// 長押しかは、時計（setTimeout）ではなく指の動きの時刻で決める（読み込みの途中などで時計が遅れても、同じように動く）
const METRO_HOLD_MS = 350, METRO_FLICK_PX = 20;
let metroHold = null; // { id, x, y, t, timer, flick, sel }
let metroNoClick = 0; // この時刻（performance.now）までの次の click は、押したことにしない
function metroFlickShow() {
  const box = $('metroFlick');
  const [l, , r] = box.children;
  l.textContent = t('表');
  r.textContent = t('裏');
  for (const el of [l, r]) el.classList.toggle('long', el.textContent.length > 3);
  box.hidden = false;
  const bt = $('metroBtn').getBoundingClientRect();
  const w = box.offsetWidth, h = box.offsetHeight;
  box.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, bt.left + bt.width / 2 - w / 2))}px`;
  box.style.top = `${Math.max(4, Math.min(innerHeight - h - 4, bt.top + bt.height / 2 - h / 2))}px`;
}
function metroFlickSel(sel) {
  for (const el of $('metroFlick').children) el.classList.toggle('sel', el.dataset.m === sel);
}
// 左右どちらに滑らせたか（'0' 表拍・'1' 裏拍・'c' まん中・null 上下に大きく外れた）
const metroDir = (dx, dy) => (dx <= -METRO_FLICK_PX ? '0' : dx >= METRO_FLICK_PX ? '1' : Math.abs(dy) < 40 ? 'c' : null);
function metroFlickStart(h) {
  if (h.flick) return;
  h.flick = true;
  clearTimeout(h.timer);
  metroFlickShow();
  metroFlickSel(h.sel);
}
function metroFlickEnd() {
  const h = metroHold;
  if (h) clearTimeout(h.timer);
  metroHold = null;
  $('metroFlick').hidden = true;
}
$('metroBtn').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  metroFlickEnd();
  metroNoClick = 0;
  const h = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, flick: false, sel: 'c' };
  h.timer = setTimeout(() => { if (metroHold === h) metroFlickStart(h); }, METRO_HOLD_MS);
  metroHold = h;
  try { $('metroBtn').setPointerCapture(e.pointerId); } catch (_) { /* そのまま */ }
});
$('metroBtn').addEventListener('pointermove', (e) => {
  const h = metroHold;
  if (!h || e.pointerId !== h.id) return;
  const dx = e.clientX - h.x, dy = e.clientY - h.y;
  h.sel = metroDir(dx, dy);
  if (!h.flick && (e.timeStamp - h.t >= METRO_HOLD_MS || Math.hypot(dx, dy) > 10)) metroFlickStart(h);
  if (h.flick) metroFlickSel(h.sel);
});
$('metroBtn').addEventListener('pointerup', (e) => {
  const h = metroHold;
  if (!h || e.pointerId !== h.id) return;
  const flick = h.flick || e.timeStamp - h.t >= METRO_HOLD_MS;
  const sel = metroDir(e.clientX - h.x, e.clientY - h.y);
  metroFlickEnd();
  if (!flick) return; // 普通に押した：click で入／切
  metroNoClick = performance.now() + 1000;
  if (sel === '0' || sel === '1') {
    metroOff = sel === '1';
    player.setMetroOff(metroOff);
    setMetronome(true);
  } else if (sel === 'c') setMetronome(!metronome);
});
$('metroBtn').addEventListener('pointercancel', (e) => { if (metroHold?.id === e.pointerId) metroFlickEnd(); });
// 長押しのメニューも出さない（ボタンの上では画面やバーも動かさない：index.html の touch-action: none）
$('metroBtn').addEventListener('touchmove', (e) => { if (metroHold) e.preventDefault(); }, { passive: false });
$('metroBtn').addEventListener('contextmenu', (e) => e.preventDefault());
$('metroBtn').addEventListener('click', () => {
  if (performance.now() < metroNoClick) { metroNoClick = 0; return; }
  setMetronome(!metronome);
});
// スナップ：押すと選択肢が出る（1〜1/32）。選んだものは覚えておく
function setSnap(v) {
  const hit = [...SNAPS, ...SNAPS3].find(([n]) => Math.abs(n - v) < 1e-9) || SNAPS[2];
  view.snap = hit[0];
  view.dirty = true;
  $('snapVal').textContent = hit[1];
  settings.snap = hit[0];
  saveSettings();
}
function closeSnapMenu() { $('snapMenu').hidden = true; }
$('snapBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const m = $('snapMenu');
  if (!m.hidden) { closeSnapMenu(); return; }
  const item = ([v, label]) => `<button data-snap="${v}" class="${v === view.snap ? 'on' : ''}" role="menuitemradio" aria-checked="${v === view.snap}">${label}</button>`;
  // 今までの表の下に横線、その下に 3 連符（1/6・1/12・1/24）
  m.innerHTML = SNAPS.map(item).join('') + '<hr class="snap-sep" role="separator">' + SNAPS3.map(item).join('');
  m.hidden = false;
  const r = $('snapBtn').getBoundingClientRect();
  const w = m.offsetWidth;
  m.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
  m.style.top = `${r.bottom + 6}px`;
});
$('snapMenu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-snap]');
  if (!b) return;
  setSnap(Number(b.dataset.snap));
  closeSnapMenu();
});
document.addEventListener('pointerdown', (e) => { if (!$('snapMenu').hidden && !e.target.closest('#snapMenu, #snapBtn')) closeSnapMenu(); });
setSnap(Number(settings.snap) || 0.25);

// 下のピッカー：背の低い画面（横向きのスマホ）では最初から畳む。向きごとに押した状態を覚える
const panelPref = { short: null, tall: null };
const isShort = () => window.innerHeight < 430;
function applyPanel() {
  const key = isShort() ? 'short' : 'tall';
  const collapsed = panelPref[key] ?? isShort();
  $('panel').classList.toggle('collapsed', collapsed);
  $('panelToggle').classList.toggle('collapsed', collapsed);
  $('panelToggle').setAttribute('aria-expanded', String(!collapsed));
  // ドラッグで決めた高さ（縦向き・横向きそれぞれ）
  const saved = settings.panelH?.[key];
  if (!collapsed && saved) setPanelHeight(saved); else $('panel').style.height = '';
  view.compactTop = !collapsed;
  view.dirty = true;
}

// ゲーム一覧の高さ：境目のつまみを上下にドラッグ。ダブルタップで元の高さに
function panelMaxH() {
  const top = $('topbar').getBoundingClientRect().bottom;
  return Math.max(110, window.innerHeight - top - $('status').offsetHeight - 120);
}
function setPanelHeight(h) { $('panel').style.height = `${Math.round(clamp(h, 100, panelMaxH()))}px`; }
{
  const grip = $('panelGrip');
  let lastDown = 0;
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const key = isShort() ? 'short' : 'tall';
    const now = performance.now();
    if (now - lastDown < 320) {
      lastDown = 0;
      if (settings.panelH) delete settings.panelH[key];
      saveSettings();
      applyPanel();
      return;
    }
    lastDown = now;
    try { grip.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
    const y0 = e.clientY, h0 = $('panel').getBoundingClientRect().height;
    grip.classList.add('dragging');
    const move = (ev) => setPanelHeight(h0 - (ev.clientY - y0));
    const up = () => {
      grip.classList.remove('dragging');
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      const h = $('panel').getBoundingClientRect().height;
      if (Math.abs(h - h0) > 2) { settings.panelH = { ...(settings.panelH || {}), [key]: Math.round(h) }; saveSettings(); }
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });
}
$('panelToggle').addEventListener('click', () => {
  panelPref[isShort() ? 'short' : 'tall'] = !$('panel').classList.contains('collapsed');
  applyPanel();
});
window.addEventListener('resize', applyPanel);
applyPanel();

// 全画面（iPad・PC など対応している環境だけボタンを出す。iPhone はホーム画面に追加、Android は案内画面から全画面に）
const root = document.documentElement;
const fsSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const inStandalone = root.classList.contains('in-twa') || window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const androidGate = root.classList.contains('gate-android');
$('fsBtn').hidden = !fsSupported || inStandalone || androidGate;

// ---- ブラウザで開いたスマホ向けの案内画面
// iPhone：ホーム画面に追加するまで使えない（作業中のものだけは保存できる）
$('gateSave').addEventListener('click', () => openSave());
// Android：全画面にして使う。全画面が解けたら、もう一度案内を出す
let gateFsFailed = false;
function enterFullscreen() {
  // 全画面にできなくても（断られた・対応していない）、案内は閉じてそのまま使えるようにする
  root.classList.remove('gate-android');
  setTimeout(maybeStartTour, 300);
  try {
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    const p = req ? req.call(root, { navigationUI: 'hide' }) : null;
    if (!req) gateFsFailed = true;
    if (p && p.catch) p.catch(() => { gateFsFailed = true; });
    if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } catch (_) { gateFsFailed = true; }
  applyPanel();
}
$('gateFs').addEventListener('click', enterFullscreen);
const onFsChange = () => {
  if (!androidGate || gateFsFailed) return;
  if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
    $('gateTitleA').textContent = t('全画面に戻る');
    $('gateFs').textContent = t('全画面に戻る');
    root.classList.add('gate-android');
  }
};
document.addEventListener('fullscreenchange', onFsChange);
document.addEventListener('webkitfullscreenchange', onFsChange);
// Chrome などがアプリとして入れられると言ってきたら、ボタンを出す
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  $('gateInstall').hidden = false;
});
const installedNote = () => { $('gateInstall').hidden = true; $('gateAndroidNote').textContent = t('追加しました。ホーム画面（アプリ一覧）の RHRE Web から開くと、いつも全画面です。'); };
$('gateInstall').addEventListener('click', async () => {
  if (!installEvt) return;
  const ev = installEvt;
  installEvt = null;
  try {
    ev.prompt();
    const r = await ev.userChoice;
    if (r?.outcome === 'accepted') installedNote();
    else $('gateInstall').hidden = true;
  } catch (_) { $('gateInstall').hidden = true; }
});
window.addEventListener('appinstalled', installedNote);
// サービスワーカー：使ったものを端末に保存して、ネットがなくても使えるようにする（Android ではインストールにも要る）。
// 手元で試すとき（http://localhost）は、URL に ?sw を付けたときだけ
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) {
  navigator.serviceWorker.register('sw.js').then((reg) => reg.update?.()).catch(() => {});
}
// 端末の空きが少なくなっても、保存した効果音などを消さないでほしいとブラウザに頼む（アプリとして使っているときだけ）
if (inStandalone) { try { navigator.storage?.persist?.().catch(() => {}); } catch (_) { /* 未対応 */ } }

// Android の「戻る」：開いている画面やメニューを閉じる（何も開いていなければ普通に戻る）
if (isAndroid) {
  try { history.pushState({ rhre: 1 }, ''); } catch (_) { /* 無視 */ }
  window.addEventListener('popstate', () => {
    const open = [...document.querySelectorAll('.modal:not([hidden]), .popover:not([hidden])')];
    if (!open.length) return;
    open[open.length - 1].hidden = true;
    try { history.pushState({ rhre: 1 }, ''); } catch (_) { /* 無視 */ }
  });
}
// 長押しで出るブラウザのメニュー（画像を保存など）を出さない。文字の入力欄だけは残す
document.addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea')) e.preventDefault(); });
$('fsBtn').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch (_) { /* 断られたらそのまま */ }
});

function openHelp() {
  $('helpAudio').textContent = `音の状態: ${engine.state} ／ ${inStandalone ? 'ホーム画面アプリ' : 'ブラウザ'} ／ ogg: ${engine.usedWasm ? 'WASM（予備）' : 'ブラウザ内蔵'}`;
  // 説明は画面の言語に合わせる（翻訳の仕組みでは訳さず、日本語と英語は index.html に、ほかの言語は js/lang/ に別に書いてある）
  const l = getLang();
  const help = langPack()?.help;
  $('helpJa').hidden = l !== 'ja';
  $('helpEn').hidden = l === 'ja' || !!help;
  $('helpX').hidden = !help;
  if (help && $('helpX').dataset.lang !== l) { $('helpX').innerHTML = help; $('helpX').dataset.lang = l; }
  $('helpModal').hidden = false;
}
$('helpBtn').addEventListener('click', openHelp);

// 設定画面
$('settingsBtn').addEventListener('click', () => {
  $('langSelect').value = settings.lang;
  renderThemeGrid();
  renderFontList();
  applyBackgroundOptions();
  $('paOffset').value = String(Number(settings.paOffset) || 0);
  $('paOffsetVal').textContent = `${Number(settings.paOffset) || 0}ms`;
  $('paTouchOffset').value = String(Number(settings.paTouchOffset) || 0);
  $('paTouchOffsetVal').textContent = `${Number(settings.paTouchOffset) || 0}ms`;
  $('uiLangSelect').value = getLang();
  $('gameNamesSelect').value = settings.gameNamesJa ? 'ja' : 'en';
  $('playYanToggle').checked = settings.playYan !== false;
  $('cueFlashToggle').checked = settings.cueFlash !== false;
  fillChatSoundUi();
  $('roomNoticeToggle').checked = settings.roomNotice !== false;
  $('roomPushToggle').checked = !!settings.roomPush;
  if (!$('roomPushToggle').disabled) roomPushNote(pushCan() ? '' : roomPushUnsupported());
  $('gameBoundariesToggle').checked = !!settings.gameBoundaries;
  $('groupPatternsToggle').checked = !!settings.groupPatterns;
  $('avDelay').value = String(clamp(Number(settings.avDelay) || 0, 0, 500));
  $('avDelayVal').textContent = `${$('avDelay').value}ms`;
  // 「自動で合わせる」は、ブラウザが出力の遅れを教えてくれるときだけ（パソコンの Chrome など。iPhone の Safari は教えない）
  $('avAutoRow').hidden = !('outputLatency' in ((window.AudioContext || window.webkitAudioContext)?.prototype || {}));
  showSettingsSection(settingsSection);
  $('settingsModal').hidden = false;
});
// 設定の左のメニュー（言語・見た目・編集画面・プレイアロング）。最後に開いた項目を覚えておく
let settingsSection = 'lang';
const settingsTabs = [...document.querySelectorAll('#settingsModal .set-tab')];
function showSettingsSection(sec) {
  settingsSection = sec;
  for (const b of settingsTabs) {
    const on = b.dataset.sec === sec;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  for (const s of document.querySelectorAll('#settingsModal .set-sec')) s.hidden = s.dataset.sec !== sec;
  $('setPane').scrollTop = 0;
}
for (const b of settingsTabs) {
  b.addEventListener('click', () => showSettingsSection(b.dataset.sec));
  b.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const next = settingsTabs[(settingsTabs.indexOf(b) + d + settingsTabs.length) % settingsTabs.length];
    showSettingsSection(next.dataset.sec);
    next.focus();
  });
}
// メトロノームのプレイやん（入れていないときは、メトロノームを入れても出さない）
view.showPlayYan = settings.playYan !== false;
$('playYanToggle').addEventListener('change', () => {
  settings.playYan = $('playYanToggle').checked;
  saveSettings();
  view.showPlayYan = settings.playYan;
  view.dirty = true;
});
// キューを光らせる（再生中に鳴ったブロックを一瞬光らせる・動画の書き出しも同じ。はじめは光らせる。v1.44.0）
$('cueFlashToggle').addEventListener('change', () => {
  settings.cueFlash = $('cueFlashToggle').checked;
  saveSettings();
  if (!settings.cueFlash && remix) for (const e of remix.entities) { e.flashAt = 0; e.leafFlash = []; }
  view.dirty = true;
});
// チャットの音（v1.57.0）：みんなで編集の部屋で、ほかの人のチャットが届いたら鳴らす。はじめは鳴らさない（本人の希望）。
// 設定で、短い機械音や、リズム天国の効果音（ミニゲームを選んでから、そのゲームの効果音を選ぶ）にできる。
// settings.chatSound：なし（鳴らさない）・'beep'・'rh:<効果音の ID>'。settings.chatSoundGame：選んだミニゲーム（設定の画面で出し直すため）
const CHAT_SOUND_GAP_MS = 800; // 続けて届いたときは、これより短い間には鳴らさない
const CHAT_SOUND_MAX_S = 3; // 長い効果音は 3 秒で止める
let chatSoundAt = 0;
const chatSoundId = () => (typeof settings.chatSound === 'string' && settings.chatSound.startsWith('rh:') ? settings.chatSound.slice(3) : null);
// リズム天国の効果音の音を読む（読めなければ null）
async function chatSoundBuffer(id) {
  const db = remix?.db;
  if (!db || !id) return null;
  try {
    await db.ensureAll([id]);
    const o = db.get(id);
    if (!o || (o.type || 'cue') !== 'cue') return null;
    const url = db.soundUrl(o);
    if (!engine.buffers.get(url)) await engine.loadSounds([url], db);
    return engine.buffers.get(url) || null;
  } catch (_) { return null; }
}
function chatBeep(ctx) {
  const t0 = ctx.currentTime + 0.01;
  for (const [f, dt] of [[1046.5, 0], [1568, 0.09]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.12);
    o.connect(g);
    g.connect(engine.master);
    o.start(t0 + dt);
    o.stop(t0 + dt + 0.13);
  }
}
// trial：設定の画面で試しに鳴らす（押したときなので、音を使えるようにしてから鳴らす）
async function playChatSound(trial = false) {
  const v = settings.chatSound || 'off';
  if (v === 'off') return;
  if (!trial) {
    const now = performance.now();
    if (now - chatSoundAt < CHAT_SOUND_GAP_MS) return;
    chatSoundAt = now;
  }
  if (trial) engine.unlock();
  const ctx = trial ? engine.context : engine.ctx;
  if (!ctx || (!trial && ctx.state !== 'running')) return;
  if (trial) { try { await ctx.resume(); } catch (_) { /* そのまま */ } }
  const id = chatSoundId();
  if (!id) { chatBeep(ctx); return; }
  const buf = await chatSoundBuffer(id);
  if (!buf) { if (trial) toast(t('この効果音を読み込めませんでした'), 2500); return; }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  src.connect(g);
  g.connect(engine.master);
  const t0 = ctx.currentTime + 0.01;
  src.start(t0);
  if (buf.duration > CHAT_SOUND_MAX_S) {
    g.gain.setValueAtTime(1, t0 + CHAT_SOUND_MAX_S - 0.3);
    g.gain.linearRampToValueAtTime(0, t0 + CHAT_SOUND_MAX_S);
    src.stop(t0 + CHAT_SOUND_MAX_S + 0.02);
  }
  src.onended = () => { try { g.disconnect(); } catch (_) { /* 済み */ } };
}
// 設定の画面：1 つ目の選ぶ欄は「機械音・鳴らさない・ミニゲーム」、ミニゲームを選んだら 2 つ目にそのゲームの効果音
function fillChatSoundUi() {
  const sel = $('chatSoundSel');
  sel.textContent = '';
  const add = (parent, value, text) => { const op = document.createElement('option'); op.value = value; op.textContent = text; parent.appendChild(op); return op; };
  add(sel, 'off', t('鳴らさない'));
  add(sel, 'beep', t('機械音'));
  // ミニゲームの欄と、ゲームを選ぶ画面の「その他」のタブと同じもの（カウントイン・Extra Sound Effects。v1.57.1、本人「「その他」の音も入れて」）
  // 言葉ちがいで同じ名前のゲームは、名前のあとに言葉を足して見分ける
  const lang = getLang();
  const all = gamesIndex.filter((g) => !g.id.startsWith('special'));
  const same = new Map();
  for (const g of all) same.set(g.name, (same.get(g.name) || 0) + 1);
  const games = all
    .map((g) => ({ id: g.id, other: g.series === 'other' || !!g.noDisplay,
      name: gname(g.name) + (g.language && same.get(g.name) > 1 ? ` · ${LANG_LABEL[g.language] || g.language.toUpperCase()}` : '') }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  for (const [label, other] of [[t('リズム天国の効果音'), false], [t('その他'), true]]) {
    const grp = document.createElement('optgroup');
    grp.label = label;
    for (const g of games) if (g.other === other) add(grp, `g:${g.id}`, g.name);
    sel.appendChild(grp);
  }
  const id = chatSoundId();
  const gid = id ? settings.chatSoundGame || id.split(/[_/]/)[0] : null;
  sel.value = settings.chatSound === 'beep' ? 'beep' : gid && games.some((g) => g.id === gid) ? `g:${gid}` : 'off';
  fillChatSoundCues(sel.value.startsWith('g:') ? sel.value.slice(2) : null, id);
}
let chatCueFill = 0;
async function fillChatSoundCues(gid, pickId) {
  const row = $('chatSoundCueRow');
  const cue = $('chatSoundCue');
  const my = ++chatCueFill;
  row.hidden = !gid;
  if (!gid) return null;
  cue.textContent = '';
  cue.disabled = true;
  const wait = document.createElement('option');
  wait.textContent = t('読み込み中…');
  cue.appendChild(wait);
  let game = null;
  try { game = await remix.db.loadGame(gid); } catch (_) { /* 下で */ }
  if (my !== chatCueFill) return null;
  cue.textContent = '';
  const objs = game ? listObjects(game.objects, (o) => (o.type || 'cue') === 'cue') : [];
  for (const o of objs) {
    const op = document.createElement('option');
    op.value = o.id;
    op.textContent = objName(o);
    cue.appendChild(op);
  }
  cue.disabled = !objs.length;
  if (!objs.length) { const op = document.createElement('option'); op.textContent = t('この効果音を読み込めませんでした'); cue.appendChild(op); return null; }
  cue.value = pickId && objs.some((o) => o.id === pickId) ? pickId : objs[0].id;
  return cue.value;
}
function setChatSound(v, gid) {
  if (!v || v === 'off') delete settings.chatSound; else settings.chatSound = v;
  if (gid) settings.chatSoundGame = gid; else delete settings.chatSoundGame;
  saveSettings();
}
$('chatSoundSel').addEventListener('change', async () => {
  const v = $('chatSoundSel').value;
  if (!v.startsWith('g:')) {
    fillChatSoundCues(null);
    setChatSound(v);
    if (v === 'beep') playChatSound(true);
    return;
  }
  const gid = v.slice(2);
  const id = await fillChatSoundCues(gid, null);
  if ($('chatSoundSel').value !== v || !id) return;
  setChatSound(`rh:${id}`, gid);
  playChatSound(true);
});
$('chatSoundCue').addEventListener('change', () => {
  const v = $('chatSoundSel').value;
  if (!v.startsWith('g:') || !$('chatSoundCue').value) return;
  setChatSound(`rh:${$('chatSoundCue').value}`, v.slice(2));
  playChatSound(true);
});
$('chatSoundTry').innerHTML = PV_SVG;
$('chatSoundTry').addEventListener('click', () => playChatSound(true));
// 画面の遅れ（ワイヤレスイヤホン用）
$('avDelay').addEventListener('input', () => { settings.avDelay = Number($('avDelay').value); $('avDelayVal').textContent = `${settings.avDelay}ms`; });
$('avDelay').addEventListener('change', () => saveSettings());
// 自動で合わせる：ブラウザが知っている出力の遅れ（outputLatency・baseLatency）を 10ms 単位で入れる
$('avAuto').addEventListener('click', async () => {
  engine.unlock();
  const ctx = engine.context;
  try { await ctx.resume(); } catch (_) { /* 動かせなければそのまま */ }
  await new Promise((r) => setTimeout(r, 250)); // 動き出してから遅れがわかる
  // outputLatency（イヤホン・スピーカーまでの遅れ）が分からないブラウザ・端末では、測れないことにする（baseLatency はブラウザの中の小さな遅れだけ）
  const out = Number(ctx.outputLatency) || 0;
  const lat = out + (Number(ctx.baseLatency) || 0);
  if (!(out > 0)) { toast(t('このブラウザでは遅れを測れません。再生しながら、つまみで合わせてください'), 3500, 'info'); return; }
  const ms = clamp(Math.round(lat * 100) * 10, 0, 500);
  settings.avDelay = ms;
  saveSettings();
  $('avDelay').value = String(ms);
  $('avDelayVal').textContent = `${ms}ms`;
  toast(t('{n}ms にしました', { n: ms }), 2500, 'info');
});
// 保存したパターンをまとめて置く（はじめはオフ＝今までどおり 1 つずつ）
$('groupPatternsToggle').addEventListener('change', () => {
  settings.groupPatterns = $('groupPatternsToggle').checked;
  saveSettings();
});
// トラックの後ろにゲームのアイコン（RHRE fresh の Game Boundaries。はじめはオフ）
$('gameBoundariesToggle').addEventListener('change', () => {
  settings.gameBoundaries = $('gameBoundariesToggle').checked;
  saveSettings();
  view.gameBoundaries = settings.gameBoundaries;
  view.dirty = true;
});
// 公開の部屋のお知らせ（はじめは出す）
$('roomNoticeToggle').addEventListener('change', () => {
  settings.roomNotice = $('roomNoticeToggle').checked;
  saveSettings();
  if (!settings.roomNotice) { roomNotice.pending = 0; hideRoomNotice(); }
});
$('langSelect').addEventListener('change', () => {
  settings.lang = $('langSelect').value;
  saveSettings();
  renderGrid();
  if (shownGame) {
    const vs = variantsOf(shownGame.id);
    if (vs.length > 1) { const v = pickVariant(vs); if (v.id !== shownGame.id) openGame(v.id); }
  }
});
$('gameNamesSelect').addEventListener('change', () => {
  settings.gameNamesJa = $('gameNamesSelect').value === 'ja';
  saveSettings();
  refreshGameNames();
});
// ゲーム名の表示を変えたら、ゲームの一覧・パターン一覧の見出し・今のゲームを描き直す
function refreshGameNames() {
  if (!remix) return;
  const shown = shownGame;
  // 「特殊」タブにはゲーム名が無い。描き直すと一覧が「終わり・字幕・画像など」に差し替わるので、そのままにする
  if ($('search').value.trim() || currentTab !== 'special') renderGrid();
  if (shown?.id === '__playalong') openPlayalongList();
  else if (shown && gamesIndex.some((g) => g.id === shown.id)) openGame(shown.id);
  view.dirty = true;
}
$('settingsClose').addEventListener('click', () => { $('settingsModal').hidden = true; });
$('helpClose').addEventListener('click', () => { $('helpModal').hidden = true; });

let exportUrl = null;
let exportBusy = false;
// 始める所（v1.28.0）：書き出す前に選ぶ。settings.wavFrom（'zero'＝0 拍目から・'flag'＝再生開始位置〈緑の旗〉から）。
// はじめは 'flag'（v1.27.3 までと同じ）。選んだ方を覚えておく
const wavFrom = () => (settings.wavFrom === 'zero' ? 'zero' : 'flag');
const wavFromSec = () => remix.tempo.b2s(wavFrom() === 'zero' ? 0 : remix.playbackStart);
function renderExportFrom() {
  const v = wavFrom();
  for (const b of $('exportFrom').children) {
    const on = b.dataset.v === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = exportBusy;
  }
}
// 書き出す前の画面（選んだ所から最後までの長さを出す）
function showExportReady() {
  renderExportFrom();
  const from = wavFromSec();
  const len = mixEndSec(remix) - from;
  const ok = len > 1e-6;
  $('exportSave').hidden = true;
  $('exportStart').hidden = false;
  $('exportStart').disabled = !ok;
  $('exportBarWrap').hidden = true;
  $('exportBar').style.width = '0%';
  $('exportMsg').textContent = !ok
    ? t('再生開始位置（緑の旗）が、リミックスの終わりより後にあります。「0 拍目から」を選ぶか、緑の旗を前に動かしてください。')
    : wavFrom() === 'zero'
      ? t('0 拍目から最後まで（{len}）を書き出します。', { len: fmtTime(len) })
      : t('再生開始位置（{from}）から最後まで（{len}）を書き出します。', { from: fmtTime(from), len: fmtTime(len) });
}
function exportWav() {
  if (!remix) return;
  if (mode === 'playing') pause();
  $('exportModal').hidden = false;
  if (!exportBusy) showExportReady();
}
async function startExportWav() {
  if (!remix || exportBusy) return;
  const from = wavFromSec();
  const len = mixEndSec(remix) - from;
  if (!(len > 1e-6)) return;
  exportBusy = true;
  renderExportFrom();
  $('exportStart').hidden = true;
  $('exportSave').hidden = true;
  $('exportBarWrap').hidden = false;
  $('exportBar').style.width = '10%';
  $('exportMsg').textContent = wavFrom() === 'zero'
    ? t('0 拍目から最後まで、{len} を書き出しています…', { len: fmtTime(len) })
    : t('再生開始位置（{from}）から最後まで、{len} を書き出しています…', { from: fmtTime(from), len: fmtTime(len) });
  try {
    await engine.loadSounds([...remix.allSoundCues().keys()], remix.db);
    const blob = await renderWav(engine, remix, musicBuf, from);
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = URL.createObjectURL(blob);
    const a = $('exportSave');
    a.href = exportUrl;
    a.download = fileName.replace(/\.[^.]+$/, '') + '.wav';
    a.hidden = false;
    $('exportBar').style.width = '100%';
    $('exportMsg').textContent = t('書き出しました（{mb} MB）。下のボタンで保存できます。', { mb: (blob.size / 1048576).toFixed(1) });
    guideOnExport();
  } catch (e) {
    $('exportStart').hidden = false;
    $('exportMsg').textContent = t('書き出しに失敗しました: {e}', { e: e.message });
  } finally {
    exportBusy = false;
    renderExportFrom();
  }
}
$('exportStart').addEventListener('click', startExportWav);
$('exportFrom').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-v]');
  if (!b || exportBusy || !remix) return;
  settings.wavFrom = b.dataset.v === 'zero' ? 'zero' : 'flag';
  saveSettings();
  showExportReady();
});
$('exportClose').addEventListener('click', () => { $('exportModal').hidden = true; });

// ---------------------------------------------------------------- 動画で書き出す
// 計算で作れる端末（WebCodecs の映像と音の部品がある）では 1 コマずつ計算で、ない端末では流しながら録画で
let videoJob = null; // 書き出し中 { ctrl }
let videoBlob = null, videoName = '', videoDiag = null;
const videoMethod = () => (canRenderFast() ? 'fast' : canRecord() ? 'record' : null);

// 動画のオプション（v1.19.0。YouTube のコメント「再生開始の旗から始めたい」から）。はじめは今までと同じ：
// 0 拍目から・最初に 2 秒止まった画面のまま待つ・今の編集画面と同じ拡大率・今のゲームとテンポなどと字幕を出す・ブロックの名前は出さない
const VIDEO_DEFAULTS = { from: 'zero', lead: 2, beats: null, game: true, info: true, subs: true, labels: false };
const VIDEO_LEADS = [0, 1, 2, 3, 5];
const VIDEO_BEATS_MIN = 4, VIDEO_BEATS_MAX = 64;
function videoOptions() {
  const s = settings.videoOpts || {};
  const o = { ...VIDEO_DEFAULTS };
  if (s.from === 'flag') o.from = 'flag';
  if (VIDEO_LEADS.includes(s.lead)) o.lead = s.lead;
  if (Number.isFinite(s.beats)) o.beats = clamp(s.beats, VIDEO_BEATS_MIN, VIDEO_BEATS_MAX);
  for (const k of ['game', 'info', 'subs', 'labels']) if (typeof s[k] === 'boolean') o[k] = s[k];
  return o;
}
// はじめと同じ値は保存しない（はじめの値を変えたときに、そのまま新しい値になるように）
function setVideoOption(k, v) {
  const o = { ...(settings.videoOpts || {}) };
  if (v == null || v === VIDEO_DEFAULTS[k]) delete o[k]; else o[k] = v;
  settings.videoOpts = o;
  saveSettings();
}
const videoBeatsNow = () => clamp(view.visibleBeats, VIDEO_BEATS_MIN, VIDEO_BEATS_MAX);
// video.js に渡す形（始める所は秒、拍の数は数字に）
function videoRenderOpts(o = videoOptions()) {
  return {
    fromSec: remix.tempo.b2s(o.from === 'flag' ? remix.playbackStart : 0),
    lead: o.lead, beats: o.beats ?? videoBeatsNow(), game: o.game, info: o.info, subs: o.subs, labels: o.labels,
    flash: settings.cueFlash !== false, // 設定の「キューを光らせる」
  };
}
const videoCanStart = (ro) => ro.fromSec < mixEndSec(remix) - 1e-6;
// 動画の長さ：待つ時間 ＋ 始める所から最後まで ＋ End Remix のあと 1 秒
const videoLengthSec = (ro) => ro.lead + Math.max(0, mixEndSec(remix) - ro.fromSec) + (remix.hasEndEntity ? 1 : 0);
function videoMessage() {
  const o = videoOptions();
  const ro = videoRenderOpts(o);
  if (!videoCanStart(ro)) return t('再生開始の旗が最後より後ろにあるので、動画を作れません。オプションで「0 拍目」にするか、旗を動かしてください。');
  const d = fmtTime(videoLengthSec(ro));
  const a = o.from === 'flag'
    ? t('再生開始の旗から最後までを、プレゼンテーションモードと同じ見た目の動画にします（全部で {d}）。', { d })
    : t('0 拍目から最後までを、プレゼンテーションモードと同じ見た目の動画にします（全部で {d}）。', { d });
  if (!ro.lead) return a;
  const sep = ['ja', 'zh-Hant'].includes(getLang()) ? '' : ' ';
  return a + sep + t('最初に {s} 秒待ってから再生します。', { s: ro.lead });
}
// 動画を描くのに使う部品（app.js の部品を渡して、同じプログラムを 2 回読み込まないように）
function videoDeps() {
  return {
    EditorView, FONT,
    renderMix: (fromSec, sr, o) => renderMix(engine, remix, musicBuf, fromSec, sr, o),
    mixEndSec,
    textureImage: (e) => textureImages.get(e.extra?.texHash) || null,
    audioContext: () => engine.context,
    loadIcon,
    version: VERSION,
    // 左上に出すゲームの名前（言語違いはまとめた名前）と、出さないゲーム（特殊・カウントなど）か
    gameInfo,
    // ゲームの表示ブロックで出すゲームと、自分で決めた画像
    gameLook,
    displayImage: (h) => textureImages.get(h) || null,
  };
}
function refreshVideoMsg() {
  if (videoJob || !remix) return;
  $('videoMsg').textContent = videoMessage();
  $('videoStart').hidden = !videoMethod() || !videoCanStart(videoRenderOpts());
}
function openVideoExport() {
  if (!remix) return;
  if (mode === 'playing') pause();
  const m = videoMethod();
  $('videoModal').hidden = false;
  if (videoJob) return; // 書き出し中ならそのまま見せる
  $('videoOpts').hidden = false;
  $('videoSize').value = settings.videoSize === '1080' ? '1080' : '720';
  $('videoFps').value = String(Number(settings.videoFps) === 60 ? 60 : 30);
  $('videoPreview').replaceChildren();
  $('videoBar').style.width = '0%';
  $('videoBarWrap').hidden = false;
  $('videoInfo').textContent = '';
  $('videoSave').hidden = true;
  $('videoStop').hidden = true;
  refreshVideoMsg();
  $('videoNote').textContent = m === 'fast'
    ? t('計算で 1 コマずつ作るので、たいてい再生するより速く終わります。書き出しのあいだは、アプリを開いたままにしてください。')
    : m === 'record'
      ? t('この端末では、実際に流しながら録画します（再生と同じ時間がかかり、音も鳴ります）。新しいブラウザ（iPhone は iOS 26 以上）なら、計算で速く作れます。録画のあいだは、アプリを開いたままにしてください。')
      : t('この端末のブラウザでは、動画を作れません。');
}

$('videoStart').addEventListener('click', async () => {
  if (!remix || videoJob) return;
  const m = videoMethod();
  if (!m || !videoCanStart(videoRenderOpts())) return;
  if (m === 'record') engine.unlock(); // 録画は音を実際に流すので、タップの中で音を有効にする（await より前）
  if (mode !== 'stopped') stopPlayback();
  settings.videoSize = $('videoSize').value;
  settings.videoFps = Number($('videoFps').value);
  saveSettings();
  const ctrl = new AbortController();
  videoJob = { ctrl };
  $('videoOpts').hidden = true;
  $('videoStart').hidden = true;
  $('videoSave').hidden = true;
  $('videoStop').hidden = false;
  $('videoBarWrap').hidden = false;
  $('videoBar').style.width = '1%';
  $('videoMsg').textContent = t('効果音を読み込んでいます…');
  let wake = null;
  try { wake = await navigator.wakeLock?.request('screen'); } catch (_) { /* 画面を点けたままにできない端末 */ }
  // 録画は、アプリが裏に回ると絵が止まってしまうので、やめる
  const onHide = () => { if (document.hidden && m === 'record') ctrl.abort(); };
  document.addEventListener('visibilitychange', onHide);
  const started = performance.now();
  try {
    await engine.loadSounds([...remix.allSoundCues().keys()], remix.db);
    $('videoMsg').textContent = t('音を作っています…');
    const deps = videoDeps();
    const opts = { ...videoRenderOpts(), size: settings.videoSize, fps: settings.videoFps, host: $('videoPreview') };
    const onProgress = (f, phase) => {
      const p = Math.floor(f * 100);
      $('videoBar').style.width = `${Math.max(1, p)}%`;
      if (phase === 'audio') $('videoMsg').textContent = t('音を固めています…');
      else if (phase === 'video') $('videoMsg').textContent = t('映像を作っています… {p}%', { p });
      else if (phase === 'record') $('videoMsg').textContent = t('録画しています… {p}%', { p });
    };
    const res = m === 'fast'
      ? await renderVideoFast(deps, view, opts, onProgress, ctrl.signal)
      : await recordVideoRealtime(deps, view, opts, onProgress, ctrl.signal);
    videoBlob = res.blob;
    videoDiag = res.diag || null;
    // 何で作ったかを小さく出す（音が入らないなどのときに、教えてもらう手がかり）
    const d = videoDiag || {};
    $('videoInfo').textContent = d.method === 'fast'
      ? `${t('計算で作成')}・${d.video}・${d.audio} ${d.sampleRate}Hz（${d.audioAdded || 0}/${d.audioChunks || 0}）`
      : `${t('録画で作成')}・${d.mime || ''}`;
    videoName = `${fileName.replace(/\.[^.]+$/, '')}.${res.ext}`;
    $('videoBar').style.width = '100%';
    $('videoMsg').textContent = t('書き出しました（{mb} MB、{s} 秒かかりました）。「動画を保存」で保存できます。', {
      mb: (videoBlob.size / 1048576).toFixed(1), s: ((performance.now() - started) / 1000).toFixed(1),
    });
    // 終わったら、バーの代わりに保存ボタンを出す
    $('videoBarWrap').hidden = true;
    $('videoSave').hidden = false;
  } catch (e) {
    if (e?.name === 'AbortError') {
      $('videoMsg').textContent = document.hidden && m === 'record' ? t('アプリが裏に回ったので、録画をやめました。') : t('書き出しをやめました。');
    } else {
      console.error(e);
      $('videoMsg').textContent = `${t('動画を作れませんでした')}: ${t(e?.message || String(e))}`;
    }
    $('videoOpts').hidden = false;
    $('videoStart').hidden = false;
    $('videoBar').style.width = '0%';
  } finally {
    document.removeEventListener('visibilitychange', onHide);
    try { await wake?.release(); } catch (_) { /* 済み */ }
    videoJob = null;
    $('videoStop').hidden = true;
    view.dirty = true;
  }
});
$('videoStop').addEventListener('click', () => videoJob?.ctrl.abort());

// ---- 動画のオプションのウィンドウ：変えるとすぐ見本に出る。見本は横にドラッグで動画の中を動き、つまむ・ホイールで拡大・縮小
let voPrev = null; // { cv, length, lead, draw(vt) }
let voTime = null; // 見本の位置（動画の秒）
let voBuild = 0, voRaf = 0;
// 拡大・縮小のつまみ：右ほど大きく（見える拍が少ない）。拍の数とは対数で対応させる
const zoomToBeats = (z) => VIDEO_BEATS_MAX * (VIDEO_BEATS_MIN / VIDEO_BEATS_MAX) ** (z / 100);
const beatsToZoom = (b) => (100 * Math.log(b / VIDEO_BEATS_MAX)) / Math.log(VIDEO_BEATS_MIN / VIDEO_BEATS_MAX);
const fmtBeats = (b) => (b < 10 ? (Math.round(b * 10) / 10).toFixed(1) : String(Math.round(b)));
function renderVideoOpts() {
  const o = videoOptions();
  for (const b of $('voFrom').children) b.classList.toggle('on', b.dataset.v === o.from);
  $('voLead').innerHTML = VIDEO_LEADS.map((s) => `<button type="button" data-v="${s}" class="${s === o.lead ? 'on' : ''}">${esc(s ? t('{s} 秒', { s }) : t('なし'))}</button>`).join('');
  const beats = o.beats ?? videoBeatsNow();
  $('voZoom').value = String(Math.round(beatsToZoom(beats)));
  const sep = ['ja', 'zh-Hant'].includes(getLang()) ? '' : ' ';
  $('voBeatsVal').textContent = t('{n} 拍', { n: fmtBeats(beats) }) + (o.beats == null ? sep + t('（今の画面と同じ）') : '');
  $('voFit').disabled = o.beats == null;
  $('voGame').checked = o.game;
  $('voInfo').checked = o.info;
  $('voSubs').checked = o.subs;
  $('voLabels').checked = o.labels;
}
// 見本を作り直す（続けて変えたときは、1 コマに 1 回だけ）
function scheduleVideoPreview() {
  cancelAnimationFrame(voRaf);
  voRaf = requestAnimationFrame(async () => {
    const id = ++voBuild;
    let p;
    try { p = await makeVideoPreview(videoDeps(), view, videoRenderOpts()); } catch (e) { console.error(e); return; }
    if (id !== voBuild || $('videoOptModal').hidden) return;
    voPrev = p;
    $('voPreview').replaceChildren(p.cv);
    // はじめは、再生が始まって少しした所（今のゲームなどが見えるように）
    if (voTime == null) voTime = Math.min(p.length, p.lead + 3);
    drawVideoPreview();
  });
}
function drawVideoPreview() {
  if (!voPrev) return;
  voTime = clamp(voTime ?? 0, 0, voPrev.length);
  voPrev.draw(voTime);
  $('voSeek').value = String(Math.round((voTime / Math.max(1e-3, voPrev.length)) * 1000));
  $('voTime').textContent = fmtTime(voTime);
}
function videoOptChanged() {
  renderVideoOpts();
  scheduleVideoPreview();
}
function setVideoBeats(b) {
  setVideoOption('beats', Math.round(clamp(b, VIDEO_BEATS_MIN, VIDEO_BEATS_MAX) * 10) / 10);
  videoOptChanged();
}
$('videoOptBtn').addEventListener('click', () => {
  if (!remix) return;
  voTime = null;
  voPrev = null;
  $('voPreview').replaceChildren();
  renderVideoOpts();
  $('videoOptModal').hidden = false;
  scheduleVideoPreview();
});
$('voClose').addEventListener('click', () => {
  $('videoOptModal').hidden = true;
  voBuild++;
  voPrev = null;
  $('voPreview').replaceChildren();
  refreshVideoMsg();
});
$('voReset').addEventListener('click', () => {
  settings.videoOpts = {};
  saveSettings();
  voTime = null;
  videoOptChanged();
});
$('voFrom').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  setVideoOption('from', b.dataset.v);
  voTime = null; // 始める所が変わったら、見本も始めの所へ
  videoOptChanged();
});
$('voLead').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  const before = videoOptions().lead;
  setVideoOption('lead', Number(b.dataset.v));
  if (voTime != null) voTime = Math.max(0, voTime + Number(b.dataset.v) - before); // 同じ場面を見たままに
  videoOptChanged();
});
$('voZoom').addEventListener('input', () => setVideoBeats(zoomToBeats(Number($('voZoom').value))));
$('voFit').addEventListener('click', () => { setVideoOption('beats', null); videoOptChanged(); });
for (const [id, k] of [['voGame', 'game'], ['voInfo', 'info'], ['voSubs', 'subs'], ['voLabels', 'labels']]) {
  $(id).addEventListener('change', () => { setVideoOption(k, $(id).checked); videoOptChanged(); });
}
$('voSeek').addEventListener('input', () => {
  if (!voPrev) return;
  voTime = (Number($('voSeek').value) / 1000) * voPrev.length;
  drawVideoPreview();
});
{
  // 見本の上：1 本指（マウス）で横にドラッグ → 動画の中を動く（見本の幅で 1 画面分の拍）。2 本指でつまむ → 拡大・縮小
  const box = $('voPreview');
  const pts = new Map();
  let drag = null, pinch = null;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  box.addEventListener('pointerdown', (e) => {
    if (!voPrev) return;
    try { box.setPointerCapture(e.pointerId); } catch (_) { /* 無視 */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { pinch = { d: dist(), beats: videoRenderOpts().beats }; drag = null; }
    else if (pts.size === 1) drag = { x: e.clientX, t: voTime ?? 0 };
  });
  box.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !voPrev) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const d = dist();
      if (d > 8 && pinch.d > 8) setVideoBeats((pinch.beats * pinch.d) / d);
    } else if (drag) {
      // 左へドラッグで先へ（編集画面と同じく、絵を指で動かす向き）。見本の幅 ＝ 見えている拍の数
      // 見本の絵の幅（縦が足りないときは左右に余白が出るので、絵の部分だけ）
      const r = voPrev.cv.getBoundingClientRect();
      const w = Math.min(r.width, (r.height * voPrev.cv.width) / voPrev.cv.height) || 1;
      const ro = videoRenderOpts();
      const beatsMoved = (-(e.clientX - drag.x) / w) * ro.beats;
      const startBeat = remix.tempo.s2b(ro.fromSec + Math.max(0, drag.t - ro.lead));
      const sec = remix.tempo.b2s(Math.max(0, startBeat + beatsMoved));
      voTime = drag.t <= ro.lead && beatsMoved <= 0 ? drag.t : ro.lead + Math.max(0, sec - ro.fromSec);
      drawVideoPreview();
    }
  });
  const end = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const p = [...pts.values()][0]; drag = { x: p.x, t: voTime ?? 0 }; }
    if (!pts.size) drag = null;
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('wheel', (e) => {
    if (!voPrev) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    setVideoBeats(videoRenderOpts().beats * Math.exp(dy * 0.0025));
  }, { passive: false });
}
$('videoClose').addEventListener('click', () => {
  videoJob?.ctrl.abort();
  $('videoModal').hidden = true;
  $('videoPreview').replaceChildren();
});
// iPhone は共有の画面から（「ビデオを保存」で写真に入れられる）、ほかはダウンロード
$('videoSave').addEventListener('click', () => {
  if (!videoBlob) return;
  const name = videoName;
  if (isTouch && !isAndroid) {
    try {
      const file = new File([videoBlob], name, { type: videoBlob.type || 'video/mp4' });
      if (navigator.canShare?.({ files: [file] })) {
        navigator.share({ files: [file] }) // 文字（title）は渡さない。渡すと iPhone の「ファイルに保存」で .txt も保存される
          .then(() => toast(`${t('保存しました')}：${name}`, 2500, 'info'))
          .catch((err) => { if (err?.name !== 'AbortError') console.error(err); });
        return;
      }
    } catch (e) { console.error(e); /* 共有できなければダウンロードで */ }
  }
  const url = URL.createObjectURL(videoBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(`${t('保存しました')}：${name}`, 2500, 'info');
});
$('saveClose').addEventListener('click', () => { $('saveModal').hidden = true; });

// キーボード（パソコン）。RHRE fresh の Editor と同じ割り当て（ブラウザが使うキーは、効かないことがある）
const keyHeld = { left: false, right: false, up: false, down: false };
// ⌘ を押している間は、Mac のブラウザが矢印キーを離したことを知らせない。なので ⌘＋矢印は、キーが届き続けている間だけ動かす
// （押し続けると届くくり返しで延ばす。この時刻を過ぎたら止める）
const keyHeldUntil = { left: 0, right: 0 };
const modalOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  const stopped = !playMode && mode !== 'playing';
  // みんなで編集の部屋にいるとき：Enter でチャットに書き始める（畳んでいれば開く。Enter で送る・Esc でやめる）
  if (e.key === 'Enter' && !mod && !e.altKey && !e.shiftKey && tag !== 'BUTTON' && !playMode && !modalOpen() && room.active && !chatPip && !$('roomChat').hidden) {
    e.preventDefault();
    if (!roomChatOpen()) setRoomChatOpen(true);
    $('roomChatInput').focus();
    return;
  }
  // 押しっぱなしで何度も動くのは、移動・元に戻す・やり直す・削除だけ（ほかは RHRE fresh と同じく 1 回押して 1 回）
  const once = !e.repeat;
  // 左右に動く（押している間。A・D・矢印。プレイモードの間はゲームの操作に使う）
  if (!mod && !e.altKey && !playMode && !modalOpen()) {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); keyHeld.left = true; keyHeldUntil.left = 0; return; }
    if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); keyHeld.right = true; keyHeldUntil.right = 0; return; }
  }
  // Ctrl（⌘）＋矢印は速く動く（RHRE fresh と同じ）。Mac のブラウザでは ⌘＋← が「前のページに戻る」なので、ここで止める
  // （Ctrl・⌘＋A・D は「全部選ぶ」「複製」のまま）
  if (mod && !e.altKey && !playMode && !modalOpen() && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault();
    const side = e.code === 'ArrowLeft' ? 'left' : 'right';
    keyHeld[side] = true;
    keyHeldUntil[side] = e.metaKey ? performance.now() + 150 : 0;
    return;
  }
  // 選んだブロックの音程（W・↑で上げる、S・↓で下げる。Ctrl で 2 つずつ）
  if (!e.altKey && !e.shiftKey && !playMode && !modalOpen() && (e.code === 'KeyW' || e.code === 'ArrowUp' || (e.code === 'KeyS' && !mod) || e.code === 'ArrowDown')) {
    if (view.selection.size) { e.preventDefault(); if (once) changeSemitone((e.code === 'KeyW' || e.code === 'ArrowUp' ? 1 : -1) * (mod ? 2 : 1)); }
    // 何も選んでいないときの W・S は、上・下に動く（押している間。トラックが画面に入りきらないとき。v1.52.0）
    else if (!mod && e.code === 'KeyW') { e.preventDefault(); keyHeld.up = true; }
    else if (!mod && e.code === 'KeyS') { e.preventDefault(); keyHeld.down = true; }
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!once) return;
    // Shift+Space は一時停止（もう一度で続きから）
    if (e.shiftKey) mode === 'playing' ? pause() : play();
    else mode === 'playing' ? stopPlayback() : play();
  }
  else if (!mod && !e.altKey && stopped && remix && !modalOpen() && (e.key === 'Home' || e.key === 'End' || e.code === 'KeyM')) {
    // 0 拍目・最後のブロック・音楽の開始位置（赤い旗）へ
    e.preventDefault();
    const last = Math.max(0, ...remix.entities.map((x) => x.beat + x.width));
    view.centerOn(e.key === 'Home' ? 0 : e.key === 'End' ? last : remix.tempo.s2b(remix.musicStartSec));
  }
  else if (mod && key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod && key === 'y') { e.preventDefault(); redo(); }
  else if (mod && key === 'd') { e.preventDefault(); if (once) duplicateSelection(); }
  else if (mod && key === 'c' && !e.shiftKey) { if (view.selection.size || view.tempoSel.size) { e.preventDefault(); if (once) copySelection(); } }
  else if (mod && key === 'x') { if (view.selection.size || view.tempoSel.size) { e.preventDefault(); if (once) cutSelection(); } }
  else if (mod && key === 'v') { if (clipboard) { e.preventDefault(); if (once) startPaste(); } }
  else if (mod && key === 's') { e.preventDefault(); if (once) openSave(); }
  else if (mod && key === 'o') { e.preventDefault(); if (once) doAction('open'); }
  else if (mod && key === 'n') { e.preventDefault(); if (once) doAction('new'); }
  else if (mod && key === 'e') { e.preventDefault(); if (once) doAction('export'); }
  else if (mod && key === 'a' && stopped && !modalOpen()) { e.preventDefault(); if (once) selectWhere(() => true); }
  else if (mod && !e.shiftKey && !e.altKey && (key === 'f' || key === 'r' || key === 't') && remix && stopped && !modalOpen()) {
    // RHRE fresh と同じ：選んだブロックより後ろ（F）・前（R）・間（T）を全部選ぶ。何も選んでいなければ再生開始の位置から
    e.preventDefault();
    if (!once) return;
    const sel = [...view.selection];
    const minB = sel.length ? Math.min(...sel.map((x) => x.beat)) : (key === 't' ? 0 : remix.playbackStart);
    const maxB = sel.length ? Math.max(...sel.map((x) => x.beat + x.width)) : (key === 't' ? 0 : remix.playbackStart);
    if (key === 'f') selectWhere((x) => x.beat >= minB - 1e-6);
    else if (key === 'r') selectWhere((x) => x.beat + x.width <= maxB + 1e-6);
    else selectWhere((x) => x.beat >= minB - 1e-6 && x.beat + x.width <= maxB + 1e-6);
  }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && !modalOpen()) { if (view.selection.size || view.tempoSel.size) { e.preventDefault(); deleteSelection(); } }
  // RHRE fresh と同じ：Insert か P で、選んだブロックをパターンとして保存
  else if (!mod && !e.altKey && !e.shiftKey && !playMode && stopped && !modalOpen() && (e.key === 'Insert' || e.code === 'KeyP') && view.selection.size) {
    e.preventDefault();
    if (once) openPatternDialog(null);
  }
  // RHRE fresh と同じ：Tab で、ホイールで変えるもの（音程・音量）を切り替える（ボタンなどにフォーカスがあるときは、ふつうの Tab）
  else if (e.key === 'Tab' && !mod && !e.altKey && !e.shiftKey && !playMode && !modalOpen() && remix
    && (document.activeElement === document.body || document.activeElement === $('view'))) {
    e.preventDefault();
    if (!once) return;
    wheelMode = wheelMode === 'pitch' ? 'volume' : 'pitch';
    setStatus(t(wheelMode === 'pitch' ? 'ホイールで音程を変えます（Tab で音量に切り替え）' : 'ホイールで音量を変えます（Tab で音程に切り替え）'));
  }
  else if (e.key === 'Escape') { if (presenting) stopPresentation(); else if (pasteArmed) { pasteArmed = false; view.armed = null; updateCtxbar(); setStatus(summaryText()); } else if (armed) setArmed(null); else { multiSelect = false; view.selection.clear(); view.tempoSel.clear(); view.dirty = true; updateCtxbar(); } }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') keyHeld.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') keyHeld.right = false;
  if (e.code === 'KeyW') keyHeld.up = false;
  if (e.code === 'KeyS') keyHeld.down = false;
  // ⌘ を離したら、⌘ を押している間に押した矢印も離したことにする（Mac は知らせないため。まだ押していれば、くり返しでまた動く）
  if (e.key === 'Meta') { for (const side of ['left', 'right']) if (keyHeldUntil[side]) { keyHeld[side] = false; keyHeldUntil[side] = 0; } }
});
window.addEventListener('blur', () => { keyHeld.left = false; keyHeld.right = false; keyHeld.up = false; keyHeld.down = false; });
// 押している間、毎コマ動かす：1 秒に 5 拍、Shift か Ctrl（どちらか片方）で 5 倍（RHRE fresh と同じ）
let keyScrollAt = 0;
function keyScroll(now) {
  for (const side of ['left', 'right']) if (keyHeldUntil[side] && performance.now() > keyHeldUntil[side]) { keyHeld[side] = false; keyHeldUntil[side] = 0; }
  const dir = (keyHeld.right ? 1 : 0) - (keyHeld.left ? 1 : 0);
  const vdir = (keyHeld.down ? 1 : 0) - (keyHeld.up ? 1 : 0);
  if ((!dir && !vdir) || playMode || !remix || modalOpen()) { keyScrollAt = now; return; }
  const dt = Math.min(0.1, (now - (keyScrollAt || now)) / 1000);
  keyScrollAt = now;
  // 上・下（W・S）：1 秒に 10 段
  if (vdir) {
    const L = view.layout();
    if (L.maxScrollY > 0) view.setScrollY(view.scrollY + vdir * L.rowH * 10 * dt, L);
  }
  if (dir) {
    // Shift と Ctrl を両方押しているときは動かさない（RHRE fresh と同じ）
    if (keyMods.shift && keyMods.ctrl) { keyScrollAt = now; return; }
    const fast = keyMods.shift !== keyMods.ctrl;
    view.scrollBeat += dir * 5 * (fast ? 5 : 1) * dt;
  }
  view.lastUser = now;
  view.momentum = null;
  view.dirty = true;
}
const keyMods = { shift: false, ctrl: false };
for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, (e) => { keyMods.shift = e.shiftKey; keyMods.ctrl = e.ctrlKey || e.metaKey; });

// キーボードの操作の一覧（メニュー。キーボードかマウスがある端末だけ）
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD_KEY = IS_MAC ? '⌘' : 'Ctrl';
const EDIT_KEYS = [
  [['A ←', 'D →'], '左・右に動く（押している間。Shift か {mod} も押すと速い）'],
  [['W ↑', 'S ↓'], '選んだブロックの音程を上げる・下げる（{mod} も押すと 2 つずつ）'],
  [['W', 'S'], '何も選んでいないときは、上・下に動く（押している間。トラックが画面に入りきらないとき）'],
  [['Space'], '再生・停止'],
  [['Shift+Space'], '一時停止・続きから再生'],
  [['Home', 'End'], '0 拍目へ・最後のブロックへ'],
  [['M'], '音楽の開始位置（赤い旗）へ'],
  [['Mod+Z', 'Mod+Y'], '元に戻す・やり直す'],
  [['Mod+C', 'Mod+X', 'Mod+V'], 'コピー・切り取り・貼り付け'],
  [['Mod+D'], '複製'],
  [['Delete', 'Backspace'], '選んだブロック・テンポの変更を削除'],
  [['Mod+A'], 'ブロックを全部選ぶ'],
  [['Mod+F', 'Mod+R', 'Mod+T'], '選んだブロックより後ろ・前・間のブロックを全部選ぶ（何も選んでいないときは、再生を始める位置から）'],
  [['Mod+N', 'Mod+O', 'Mod+S', 'Mod+E'], '新規作成・開く・保存・音声のみ書き出す'],
  [['Esc'], '選ぶのをやめる・置くのをやめる・プレゼンテーションモードを終わる'],
  [['Insert', 'P'], '選んだブロックをパターンとして保存'],
  [['Enter'], 'みんなで編集の部屋にいるとき、チャットに書く（Enter で送る・Esc でやめる）'],
  [['Tab'], 'ホイールで変えるものを、音程と音量で切り替える'],
  [['@右クリック'], '再生を始める位置（緑の旗）を動かす（1 つだけ選んでいる字幕・画像のブロックの上なら、文字の編集・画像を選ぶ）'],
  [['@中クリック', 'Mod+@右クリック'], '音楽の開始位置（赤い旗）を動かす（Shift で目盛りに合わせない）。ブロックの上なら、そのゲームを一覧で開く'],
  [['@ドラッグ'], '何もない所か、選んでいないブロックからドラッグすると、まとめて選ぶ。選んでいるブロックはドラッグで動かせる（下のゲームの一覧まで持っていくと消える）'],
  [['Shift+@クリック', 'Shift+@ドラッグ'], 'ブロックを選び足す（ドラッグで選ぶときも）'],
  [['Mod+@ドラッグ'], 'ドラッグで選ぶとき、範囲の中の選び方を反転する'],
  [['Alt+@ドラッグ'], '選んだブロックのコピーを動かす（もとは残る）'],
  [['@ホイール'], '選んでいるブロックの音程（Tab で音量）を変える。何も選んでいないときと Shift を押しているときは左右に動く（Shift+{mod} で速く）'],
  [['Shift+@ホイール'], 'トラックが画面に入りきらないときは、左右の代わりに上下に動く（右の端のつまみの上では、Shift を押さなくても上下）'],
  [['Mod+@ホイール'], '拡大・縮小'],
];
const hasKeyboard = () => !isTouch || matchMedia('(any-pointer: fine)').matches || matchMedia('(any-hover: hover)').matches;
$('menuEditKeys').hidden = !hasKeyboard();
function renderEditKeys() {
  const cap = (k) => kc(k === 'Mod' ? MOD_KEY : k.startsWith('@') ? t(k.slice(1)) : k);
  const group = (g) => `<span class="kg">${g.split(' ').map((c) => c.split('+').map(cap).join('<span class="plus">+</span>')).join(' ')}</span>`;
  $('editKeysRows').innerHTML = EDIT_KEYS.map(([keys, what]) => `<div class="keys">${keys.map(group).join('<span class="or">/</span>')}</div><div>${esc(t(what, { mod: MOD_KEY }))}</div>`).join('');
  $('editKeysNote').textContent = t('{mod}+N・{mod}+T は、ブラウザによってはブラウザの操作（新しいウィンドウ・タブ）が先に動きます。{mod}+R は、ページの再読み込みの代わりに「前を全部選ぶ」になります。プレイモードの間は、J・K・W A S D・矢印キーがボタンになります。', { mod: MOD_KEY });
}
function openEditKeys() {
  renderEditKeys();
  $('editKeysModal').hidden = false;
}

// 条件に合うブロックを全部選ぶ（Ctrl+A・F・R・T）
function selectWhere(fn) {
  if (!remix) return;
  view.selection.clear();
  for (const x of remix.entities) if (fn(x)) view.selection.add(x);
  view.dirty = true;
  updateCtxbar();
  setStatus(view.selection.size ? t('{n} 個を選択中', { n: view.selection.size }) : summaryText());
}
// 切り取り（コピーしてから消す。消せないとき＝再生中などは、コピーもしない）
function cutSelection() {
  const sel = view.selection;
  if (!remix) return;
  pruneTempoSel();
  const tbeats = selectedTempos().filter(movableTempo).map((tk) => tk.beat);
  const n = sel.size, m = tbeats.length;
  if (!n && !m) return;
  const before = clipboard;
  copySelection();
  if (edit(() => { remix.entities = remix.entities.filter((x) => !sel.has(x)); for (const b of tbeats) remix.removeTempo(b); })) {
    sel.clear();
    for (const b of tbeats) dropTempoSel(b);
    updateCtxbar();
    setStatus(n && m ? t('ブロック {n} 個・テンポの変更 {m} 個を切り取りました。貼り付ける場所をタップしてください', { n, m })
      : m ? t('テンポの変更 {m} 個を切り取りました。貼り付ける場所をタップしてください', { m })
        : t('{n} 個を切り取りました。貼り付ける場所をタップしてください', { n }));
  } else {
    clipboard = before;
    pasteArmed = false;
    view.armed = null;
    view.dirty = true;
    updateCtxbar();
  }
}

window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', async (e) => {
  e.preventDefault();
  // フォルダを落としたら、カスタム効果音のフォルダとして読む
  const entry = [...(e.dataTransfer?.items || [])].map((it) => it.webkitGetAsEntry?.()).find((en) => en?.isDirectory);
  if (entry) { importCustomEntries(await dirEntries(entry), entry.name); return; }
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  const ab = await f.arrayBuffer();
  if (await isCustomSoundZip(ab, f.name)) { importCustomZip(f); return; }
  if (room.active) { roomNeedHost('open', () => { roomAllowLoad(); openBuffer(ab, f.name); }); return; }
  openBuffer(ab, f.name);
});
// 落としたフォルダの中のファイルを全部（[{ path, read }]。path はフォルダの名前から）
async function dirEntries(root) {
  const out = [];
  const walk = async (dir) => {
    const reader = dir.createReader();
    for (;;) {
      const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
      if (!batch.length) break;
      for (const en of batch) {
        if (en.isDirectory) await walk(en);
        else out.push({ path: en.fullPath.replace(/^\//, ''), read: () => new Promise((res, rej) => en.file(async (file) => res(new Uint8Array(await file.arrayBuffer())), rej)) });
      }
    }
  };
  await walk(root);
  return out;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (mode === 'playing') pause(); engine.releaseKeepAlive(); }
  else if (mode !== 'playing') engine.stale = true; // 戻ってきたら、次の ▶ で音の部品を作り直す
});
window.addEventListener('pageshow', (e) => { if (e.persisted) engine.stale = true; });

// ---------------------------------------------------------------- 字幕・画像

let textTarget = null;
function openTextEditor(ent) {
  if (!ent) return;
  textTarget = ent;
  $('textInput').value = ent.subtitle || '';
  $('textModal').hidden = false;
  setTimeout(() => $('textInput').focus(), 50);
}
$('textOk').addEventListener('click', () => {
  const ent = textTarget;
  let v = $('textInput').value;
  if (ent && subtitleKind(ent) !== 'subtitle') v = v.replace(/[\r\n]+/g, ' ');
  $('textModal').hidden = true;
  if (ent && v !== (ent.subtitle || '')) edit(() => { ent.subtitle = v; });
  updateCtxbar();
});
$('textCancel').addEventListener('click', () => { $('textModal').hidden = true; });

let textureTarget = null;
function pickTexture(ent) {
  if (!ent) return;
  textureTarget = ent;
  $('imageInput').click();
}
// どんな画像も PNG にして .rhref に入れる（RHRE は "<名前>.png" を読む）
$('imageInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  const ent = textureTarget;
  if (!f || !ent) return;
  try {
    const bmp = await createImageBitmap(f);
    const cv = document.createElement('canvas');
    const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    cv.width = Math.max(1, Math.round(bmp.width * scale));
    cv.height = Math.max(1, Math.round(bmp.height * scale));
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const hash = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join('');
    extraFiles.push({ name: `${hash}.png`, data: bytes });
    await addTextureImage(hash, bytes);
    if (ent.type === DISPLAY_TYPE) {
      const open = !$('displayModal').hidden && displayTarget === ent;
      setDisplay(ent, { mode: 'custom', texHash: hash, name: open ? cleanDisplayName($('dispName').value) : displayOf(ent).name });
      if (open) $('dispImageState').textContent = t('画像あり');
    } else edit(() => { ent.extra = { ...ent.extra, texHash: hash }; });
  } catch (_) {
    toast(t('この画像は読み込めませんでした'), 3000);
  }
});

// ---- ゲームの表示（RHRE Web だけ）：ブロックがある間だけ、プレゼンテーション・動画の左上の今のゲームと、
// トラックの後ろのアイコンを変える（js/gamedisplay.js）。ゲームを選んで出す・名前と画像を決めて出す・隠す（すぐ・フェード）
let displayTarget = null;
const cleanDisplayName = (s) => [...String(s || '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, 40).join('');
function displayLabelOf(ent) {
  const d = displayOf(ent);
  const what = d.mode === 'game' ? t('表示：{name}', { name: gameLook(d.game)?.name || '？' })
    : d.mode === 'custom' ? t('表示：{name}', { name: d.name || (d.texHash ? t('画像') : '？？？') })
      : d.fade ? t('隠す（フェード）') : t('隠す（すぐ消える）');
  return `${t('ゲームの表示')}\n${what}`;
}
function setDisplay(ent, patch) {
  if (!ent) return;
  if (edit(() => { ent.extra = { ...ent.extra, [DISPLAY_KEY]: { ...displayOf(ent), ...patch } }; })) setStatus(describe(ent));
}
function markDisplayMode(m) {
  for (const b of $('displayModal').querySelectorAll('[data-m]')) b.classList.toggle('on', b.dataset.m === m);
}
function openDisplayEditor(ent) {
  if (!ent || ent.type !== DISPLAY_TYPE) return;
  displayTarget = ent;
  const d = displayOf(ent);
  markDisplayMode(d.mode === 'hide' ? (d.fade ? 'fade' : 'hide') : d.mode);
  $('dispCustom').hidden = d.mode !== 'custom';
  $('dispName').value = d.name;
  $('dispImageState').textContent = d.texHash ? t('画像あり') : '';
  $('displayModal').hidden = false;
}
function closeDisplayEditor() { $('displayModal').hidden = true; displayTarget = null; }
$('displayModal').addEventListener('click', (e) => {
  const m = e.target.closest('[data-m]')?.dataset.m;
  const ent = displayTarget;
  if (!m || !ent) return;
  if (m === 'hide' || m === 'fade') { setDisplay(ent, { mode: 'hide', fade: m === 'fade' }); closeDisplayEditor(); }
  else if (m === 'game') {
    const cur = displayOf(ent).game;
    closeDisplayEditor();
    openIconChooser(cur, (gid) => setDisplay(ent, { mode: 'game', game: gid }));
  } else if (m === 'custom') {
    markDisplayMode('custom');
    $('dispCustom').hidden = false;
    $('dispName').focus();
  }
});
$('dispImage').addEventListener('click', () => { if (displayTarget) pickTexture(displayTarget); });
$('dispOk').addEventListener('click', () => {
  const ent = displayTarget;
  closeDisplayEditor();
  if (ent) setDisplay(ent, { mode: 'custom', name: cleanDisplayName($('dispName').value) });
});
$('dispName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('dispOk').click(); } });
$('dispClose').addEventListener('click', closeDisplayEditor);

function addTextureImage(hash, bytes) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => { textureImages.set(hash, img); view.dirty = true; res(); };
    img.onerror = () => res();
    img.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  });
}

async function loadTexturesFromExtra() {
  textureImages.clear();
  for (const f of extraFiles) {
    const m = /^(.+)\.png$/i.exec(f.name);
    if (m) await addTextureImage(m[1], f.data);
  }
}

// ---------------------------------------------------------------- 保存したパターン（v1.20.0。RHRE fresh の Stored Patterns と同じ）
// 選んだブロックに名前を付けて端末に保存し、どのリミックスでも置ける。中身は RHRE fresh の FileStoredPattern と同じ形
// { uuid, name, data }。data は RHRE fresh の PatternStoreScreen.entitiesToJson と同じ：ブロックの JSON の並び（文字列）で、
// いちばん左のブロックを 0 拍目、いちばん下の段を 0 段目にずらしたもの。画像のブロックは、同じ画像の最初の 1 つに
// 画像そのもの（_textureData_hash と、PNG を base64 にした _textureData_data）を入れる。名前は 40 文字まで。
// RHRE Web だけの項目：icon（名前の横のアイコン）、created（作った日時。v1.22.2 から。それより前のものには無い）。
// 並べ方は一覧の見出しで選ぶ（settings.storedSort：'name' 名前順〈はじめ〉／'new' 新しい順／'old' 古い順。YouTube のコメントから）。
// 作った日時の無い古いものは、いちばん古い扱い（その中では名前の順）
const PATTERN_NAME_MAX = 40;
let storedPatterns = [];
const lowerName = (p) => String(p.name).toLowerCase();
const byName = (a, b) => (lowerName(a) < lowerName(b) ? -1 : lowerName(a) > lowerName(b) ? 1 : 0);
const STORED_SORTS = [['name', '名前順'], ['new', '新しい順'], ['old', '古い順']];
const storedSort = () => (STORED_SORTS.some(([k]) => k === settings.storedSort) ? settings.storedSort : 'name');
const createdOf = (p) => (Number.isFinite(p.created) ? p.created : 0);
const sortStoredPatterns = () => {
  const how = storedSort();
  return storedPatterns.sort((a, b) => (how === 'new' ? createdOf(b) - createdOf(a) : how === 'old' ? createdOf(a) - createdOf(b) : 0) || byName(a, b));
};
store.get('storedPatterns').then((v) => {
  if (!Array.isArray(v)) return;
  storedPatterns = v.filter((p) => p && typeof p.uuid === 'string' && typeof p.data === 'string');
  sortStoredPatterns();
  if (currentTab === 'stored' && !$('search').value) renderGrid();
});
const saveStoredPatterns = () => store.set('storedPatterns', storedPatterns);
const newUuid = () => (crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
function bytesToB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const b64ToBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const blockCount = (n) => t('{n} 個のブロック', { n });

// 選んだブロックを、保存する形（文字列）に
function patternDataOf(sel) {
  const minB = Math.min(...sel.map((e) => e.beat));
  const minT = Math.min(...sel.map((e) => e.track));
  const withTex = new Set();
  const arr = [...sel].sort((a, b) => a.beat - b.beat || a.track - b.track).map((e) => {
    const j = remix.entToJSON(e);
    j.beat = e.beat - minB;
    j.track = e.track - minT;
    const h = e.type === 'textureEntity' ? e.extra?.texHash : e.type === DISPLAY_TYPE ? displayOf(e).texHash || null : null;
    const f = h && !withTex.has(h) ? extraFiles.find((x) => x.name === `${h}.png`) : null;
    if (f) { j._textureData_hash = h; j._textureData_data = bytesToB64(f.data); withTex.add(h); }
    return j;
  });
  return JSON.stringify(arr);
}
const patternSize = (p) => { try { const a = JSON.parse(p.data); return Array.isArray(a) ? a.length : 0; } catch (_) { return 0; } };
// 保存したパターンの中身（ブロックの JSON の並び）。読めないものは空
function patternBlocks(p) {
  let arr;
  try { arr = JSON.parse(p.data); } catch (_) { arr = null; }
  return Array.isArray(arr) ? arr.filter((j) => j && typeof j === 'object' && typeof j.datamodel === 'string') : [];
}

// パターンの名前の横に出すアイコン（ミニゲームのアイコン。本人の希望で、保存したパターンだけ選べる。RHRE fresh には無い）。
// p.icon はゲームの id。保存したときに、いちばん多く使っているゲームを入れておく（あとから「アイコンを選ぶ」で変えられる）
function mostUsedGame(games) {
  const count = new Map();
  for (const g of games) if (g && !g.id.startsWith('special') && !g.isCustom && gamesIndex.some((x) => x.id === g.id)) count.set(g.id, (count.get(g.id) || 0) + 1);
  let best = null, n = 0;
  for (const [id, c] of count) if (c > n) { best = id; n = c; }
  return best;
}
const gameIconUrl = (gid) => `${remix.db.base}games/${gid}/icon.png`;
function gameIconImg(gid, cls) {
  const img = document.createElement('img');
  img.className = cls;
  img.alt = '';
  img.loading = 'lazy';
  img.src = gameIconUrl(gid);
  img.onerror = () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = remix.db.rawUrl(img.src); } };
  return img;
}
// 言語違いはグループの名前、名前の違う版（Rap Women・Sweeper Star 2 など）はその版の名前
const gameTitle = (gid) => { const g = gamesIndex.find((x) => x.id === gid); return g ? gname(g.language ? (g.group || g.name) : g.name) : gid; };

// 試聴：パターンのブロックを、今のテンポでまとめて鳴らす
async function previewStored(p) {
  if (!remix) return;
  engine.unlock();
  const arr = patternBlocks(p);
  if (!arr.length) { toast(t('このパターンは読み込めませんでした'), 2500); return; }
  try { await remix.db.ensureAll(arr.map((j) => j.datamodel)); } catch (_) { /* 読めた分だけ鳴らす */ }
  const urls = new Set();
  for (const j of arr) { const o = remix.db.get(j.datamodel); if (o) for (const u of remix.soundUrlsOf(o)) urls.add(u); }
  await engine.loadSounds([...urls], remix.db);
  const beat = view.playhead ?? remix.playbackStart;
  previewer.play(remix.previewEventsOfJSON(arr, remix.tempo.tempoAt(beat)));
  setTimeout(() => { if (mode !== 'playing') engine.stopKeepAlive(); }, 8000);
}

// 保存したパターンを置く準備：ミニゲームの定義と画像を読み込んでから、貼り付けと同じしくみで置く
async function armStoredPattern(p) {
  if (!remix) return;
  if (pasteArmed && pasteSrc?.uuid === p.uuid) { pasteArmed = false; view.armed = null; view.dirty = true; updateCtxbar(); setStatus(summaryText()); showStoredList(); return; }
  const arr = patternBlocks(p);
  if (!arr.length) { toast(t('このパターンは読み込めませんでした'), 2500); return; }
  setStatus(t('読み込み中…'));
  try { await remix.db.ensureAll(arr.map((j) => j.datamodel)); } catch (_) { /* 読めなかったブロックは、開いたときと同じく「見つからない」になる */ }
  for (const j of arr) {
    const h = j._textureData_hash, d = j._textureData_data;
    if (typeof h !== 'string' || typeof d !== 'string' || extraFiles.some((f) => f.name === `${h}.png`)) continue;
    try { const bytes = b64ToBytes(d); extraFiles.push({ name: `${h}.png`, data: bytes }); await addTextureImage(h, bytes); } catch (_) { /* 画像が壊れていたら、画像なし */ }
  }
  const minB = Math.min(...arr.map((j) => Number(j.beat) || 0));
  const minT = Math.min(...arr.map((j) => Number(j.track) || 0));
  const items = arr.map((j) => {
    const json = { ...j };
    delete json._textureData_hash;
    delete json._textureData_data;
    delete json._uid;
    return { json, dB: (Number(j.beat) || 0) - minB, dT: ((Number(j.track) || 0) - minT) | 0 };
  });
  const width = Math.max(...arr.map((j) => (Number(j.beat) || 0) + (Number(j.width) || 0))) - minB;
  const height = Math.max(...arr.map((j) => (Number(j.track) || 0) + Math.max(1, Number(j.height) || 1))) - minT;
  if (height > remix.trackCount) { toast(t('トラックが足りないので置けません（{n} 段使います）', { n: height }), 3000); setStatus(summaryText()); return; }
  startPaste({ uuid: p.uuid, name: p.name, items, width: Math.max(0.25, width), height });
}

// 「保存したパターン」タブ：左に「＋ 選んだブロックを保存」、右の一覧にクリップボードと保存したパターン
function renderStoredGrid(grid) {
  const b = document.createElement('button');
  b.className = 'game txt';
  b.textContent = t('＋ 選んだブロックを保存');
  b.addEventListener('click', () => openPatternDialog(null));
  grid.appendChild(b);
  const p = document.createElement('div');
  p.className = 'empty';
  p.textContent = t('ブロックを選んでから「＋ 選んだブロックを保存」を押すと、名前を付けて保存できます（編集バーの「…」の「パターンとして保存」でも）。ほかのリミックスでも置けます。');
  grid.appendChild(p);
  showStoredList();
}

const PEN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
function showStoredList() {
  shownGame = { id: '__stored', name: t('保存したパターン'), nameKey: '保存したパターン', objects: [] };
  renderListHead(shownGame);
  // 並べ方（2 つ以上あるときだけ）
  if (storedPatterns.length > 1) {
    const head = $('listHead');
    for (const [key, label] of STORED_SORTS) {
      const c = document.createElement('button');
      c.className = 'chip' + (storedSort() === key ? ' on' : '');
      c.textContent = t(label);
      c.title = t('並べ方');
      c.setAttribute('aria-pressed', storedSort() === key ? 'true' : 'false');
      c.addEventListener('click', () => {
        if (storedSort() === key) return;
        settings.storedSort = key;
        saveSettings();
        sortStoredPatterns();
        saveStoredPatterns();
        showStoredList();
      });
      head.appendChild(c);
    }
  }
  for (const b of $('gameGrid').children) b.classList?.toggle('sel', false);
  const list = $('list');
  list.textContent = '';
  const cur = pasteArmed ? pasteSrc : null;
  const row = (name, sub, tag, on, onMain, onEdit, icon, onPreview) => {
    const r = document.createElement('div');
    r.className = 'item' + (on ? ' sel' : '');
    const main = document.createElement('button');
    main.className = 'main';
    main.title = t('押してからトラックをタップすると置けます');
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '➜';
    const txt = document.createElement('span');
    txt.className = 'txt';
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.textContent = name;
    txt.appendChild(nm);
    if (sub) { const ex = document.createElement('span'); ex.className = 'ex'; ex.textContent = sub; txt.appendChild(ex); }
    if (tag) { const tags = document.createElement('span'); tags.className = 'tags'; const k = document.createElement('span'); k.className = 'kind'; k.textContent = tag; tags.appendChild(k); txt.appendChild(tags); }
    // 名前の横のアイコン（アイコンが無いパターンは、同じ幅の空き）
    const ic = icon ? gameIconImg(icon, 'pat-icon') : document.createElement('span');
    if (!icon) ic.className = 'pat-icon none';
    if (icon) ic.title = gameTitle(icon);
    main.append(arrow, ic, txt);
    main.addEventListener('click', onMain);
    r.appendChild(main);
    if (onPreview) {
      const pv = document.createElement('button');
      pv.className = 'pv';
      pv.title = t('試聴');
      pv.setAttribute('aria-label', t('{n} を試聴', { n: name }));
      pv.innerHTML = PV_SVG;
      pv.addEventListener('click', onPreview);
      r.appendChild(pv);
    }
    if (onEdit) {
      const ed = document.createElement('button');
      ed.className = 'pv';
      ed.title = t('名前の変更・削除');
      ed.setAttribute('aria-label', `${t('名前の変更・削除')}：${name}`);
      ed.innerHTML = PEN_SVG;
      ed.addEventListener('click', onEdit);
      r.appendChild(ed);
    }
    list.appendChild(r);
  };
  // RHRE fresh と同じく、一番上にクリップボード（「…」の「コピー」でコピーしたもの）
  if (clipboard) {
    const clipIcon = mostUsedGame(clipboard.items.map((it) => remix.db.get(it.json.datamodel)?.game));
    row(t('クリップボード'), t('コピーしたブロックを貼り付けます'), blockCount(clipboard.items.length), !!cur && cur === clipboard,
      () => { if (pasteArmed && pasteSrc === clipboard) { pasteArmed = false; view.armed = null; view.dirty = true; updateCtxbar(); setStatus(summaryText()); showStoredList(); } else startPaste(); },
      null, clipIcon, () => previewStored({ data: JSON.stringify(clipboard.items.map((it) => ({ ...it.json, beat: it.dB, track: it.dT }))) }));
  }
  for (const p of storedPatterns) {
    row(p.name, '', blockCount(patternSize(p)), cur?.uuid === p.uuid, () => armStoredPattern(p), () => openPatternDialog(p), p.icon || null, () => previewStored(p));
  }
  if (!storedPatterns.length && !clipboard) list.innerHTML = `<div class="empty">${esc(t('まだ保存したパターンはありません。'))}</div>`;
}

// 保存・名前の変更・削除のウィンドウ（RHRE fresh の PatternStoreScreen と PatternDeleteScreen）
let patternEditing = null; // 名前を変えているパターン（新しく保存するときは null）
let patternNewData = null;
let patternIcon = null; // ウィンドウで選んでいるアイコン（ゲームの id か null）
function showPatternIcon() {
  const box = $('patternIconBox');
  box.textContent = '';
  if (patternIcon) box.appendChild(gameIconImg(patternIcon, 'pat-icon big'));
  else { const s = document.createElement('span'); s.className = 'pat-icon big none'; box.appendChild(s); }
  $('patternIconName').textContent = patternIcon ? gameTitle(patternIcon) : t('アイコンなし');
}
function updatePatternDialog() {
  const name = $('patternName').value.trim();
  $('patternCount').textContent = `${[...name].length} / ${PATTERN_NAME_MAX}`;
  // 同じ名前があっても保存はできる（RHRE fresh も注意だけ）
  $('patternWarn').hidden = !storedPatterns.some((p) => p !== patternEditing && p.name === name);
  $('patternOk').disabled = !name;
}
function openPatternDialog(p) {
  if (!remix) return;
  closeFeatureTip('tipStored');
  if (!p) {
    const sel = [...view.selection];
    if (!sel.length) { toast(t('保存したいブロックを選んでから押してください。'), 3000, 'info'); return; }
    patternNewData = patternDataOf(sel);
  }
  patternEditing = p;
  patternIcon = p ? (p.icon || null) : mostUsedGame([...view.selection].map((e) => e.game));
  showPatternIcon();
  $('patternIconLabel').textContent = t('アイコン');
  $('patternIconBtn').textContent = t('アイコンを選ぶ');
  $('patternTitle').textContent = t(p ? 'パターンを編集' : 'パターンを保存');
  $('patternMsg').textContent = p ? t('名前を変えるか、消すことができます。') : t('名前を決めて保存します。「保存したパターン」タブから、ほかのリミックスでも置けます。');
  $('patternName').value = p ? p.name : '';
  $('patternName').setAttribute('aria-label', t('パターンの名前'));
  $('patternWarn').textContent = t('同じ名前のパターンがもうあります。');
  $('patternOk').textContent = t('保存');
  $('patternDel').textContent = t('消す');
  $('patternCancel').textContent = t('やめる');
  $('patternDel').hidden = !p;
  updatePatternDialog();
  $('patternModal').hidden = false;
  setTimeout(() => $('patternName').focus(), 50);
}
function closePatternDialog() {
  $('patternModal').hidden = true;
  patternEditing = null;
  patternNewData = null;
}
function commitPatternDialog() {
  const name = [...$('patternName').value.trim()].slice(0, PATTERN_NAME_MAX).join('');
  if (!name) return;
  if (patternEditing) {
    patternEditing.name = name;
    if (patternIcon) patternEditing.icon = patternIcon; else delete patternEditing.icon;
    if (pasteSrc?.uuid === patternEditing.uuid) pasteSrc.name = name;
    setStatus(t('名前を「{name}」に変えました', { name }));
  } else if (patternNewData) {
    storedPatterns.push({ uuid: newUuid(), name, data: patternNewData, created: Date.now(), ...(patternIcon ? { icon: patternIcon } : {}) });
    toast(t('「{name}」を保存しました。「保存したパターン」タブから、ほかのリミックスでも置けます。', { name }), 4000, 'info');
  }
  sortStoredPatterns();
  saveStoredPatterns();
  closePatternDialog();
  if (currentTab === 'stored' && !$('search').value) showStoredList();
}
$('patternName').addEventListener('input', updatePatternDialog);
$('patternName').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); commitPatternDialog(); }
  else if (e.key === 'Escape') { e.preventDefault(); closePatternDialog(); }
});
$('patternOk').addEventListener('click', commitPatternDialog);

// アイコンを選ぶ一覧：ミニゲームのアイコンを、シリーズ（GBA・DS…）ごとに。声だけ違う言語違いは 1 つにまとめる。
// 名前の違う版（Rap Women・Sweeper Star 2・Second Contact など。アイコンも違う。v1.20.1、YouTube のコメントから）は、
// 本人の希望で同じグループを 1 つのアイコンにして左上に種類の数を出し、押すとアイコンの上に版を並べて選ぶ（絵文字の肌の色を選ぶ形）
const ICON_TABS = SERIES_TABS.filter(([k]) => ['tengoku', 'ds', 'fever', 'megamix', 'groove', 'side', 'other'].includes(k));
let iconTab = 'tengoku';
let iconPick = null; // パターン以外で使うとき：{ current（今の id）, onPick(id) }
const iconCurrent = () => (iconPick ? iconPick.current : patternIcon);
function renderIconPicker() {
  const tabs = $('iconTabs');
  tabs.textContent = '';
  const q = $('iconSearch').value.trim().toLowerCase();
  for (const [key, label] of ICON_TABS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab' + (!q && key === iconTab ? ' on' : '');
    b.textContent = t(label);
    b.addEventListener('click', () => { iconTab = key; $('iconSearch').value = ''; renderIconPicker(); });
    tabs.appendChild(b);
  }
  let list;
  if (q) list = gamesIndex.filter((g) => !g.id.startsWith('special') && (g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)
    || [g.name, g.group].some((n) => GAME_NAMES_JA[n] && kana(GAME_NAMES_JA[n]).includes(kana(q)))));
  else if (iconTab === 'other') list = gamesIndex.filter((g) => (g.series === 'other' || g.noDisplay) && !g.id.startsWith('special'));
  else list = gamesIndex.filter((g) => g.series === iconTab && !g.noDisplay);
  closeIconPop();
  const tiles = []; // [{ kinds: [{ id, ids, title }] }]（kinds が 2 つ以上なら、押すと上に並べて選ぶ）
  const groups = groupsOf(list).sort((a, b) => (a.rep.order ?? 0) - (b.rep.order ?? 0) || (a.rep.group || a.rep.name).localeCompare(b.rep.group || b.rep.name));
  for (const { variants } of groups) {
    const langs = variants.filter((v) => v.language);
    const others = variants.filter((v) => !v.language).sort((a, b) => (b.groupDefault ? 1 : 0) - (a.groupDefault ? 1 : 0));
    // グループの標準が言語違いのほうなら、言語違いを先に
    const langFirst = langs.some((v) => v.groupDefault) || !others.some((v) => v.groupDefault);
    const langKind = langs.length ? (() => { const r = pickVariant(langs); return { id: r.id, ids: langs.map((v) => v.id), title: gname(r.group || r.name) }; })() : null;
    const kinds = [];
    if (langKind && langFirst) kinds.push(langKind);
    for (const v of others) kinds.push({ id: v.id, ids: [v.id], title: gname(v.name) });
    if (langKind && !langFirst) kinds.push(langKind);
    tiles.push({ kinds });
  }
  const grid = $('iconGrid');
  grid.textContent = '';
  const choose = (k) => {
    if (iconPick) {
      const p = iconPick;
      iconPick = null;
      closeIconPop();
      $('iconModal').hidden = true;
      p.onPick(k.ids.includes(p.current) ? p.current : k.id);
      return;
    }
    patternIcon = k.ids.includes(patternIcon) ? patternIcon : k.id; showPatternIcon(); closeIconPop(); $('iconModal').hidden = true;
  };
  for (const { kinds } of tiles) {
    // 今のアイコンがこのグループの版なら、その版のアイコンを出す
    const cur = kinds.find((k) => k.ids.includes(iconCurrent())) || kinds[0];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'game' + (cur.ids.includes(iconCurrent()) ? ' sel' : '');
    b.title = kinds.length > 1 ? kinds.map((k) => k.title).join(' / ') : cur.title;
    b.setAttribute('aria-label', b.title);
    b.appendChild(gameIconImg(cur.id, ''));
    if (kinds.length > 1) {
      const n = document.createElement('span');
      n.className = 'vcount';
      n.textContent = kinds.length;
      b.appendChild(n);
      b.setAttribute('aria-haspopup', 'true');
      b.addEventListener('click', () => (iconPopFor === b ? closeIconPop() : openIconPop(b, kinds, choose)));
    } else {
      b.addEventListener('click', () => choose(cur));
    }
    grid.appendChild(b);
  }
  if (!tiles.length) grid.innerHTML = `<div class="empty">${esc(t('見つかりませんでした。'))}</div>`;
}
$('patternIconBtn').addEventListener('click', () => {
  iconPick = null;
  $('iconNone').hidden = false;
  // 今のアイコンのシリーズを開く
  const g = gamesIndex.find((x) => x.id === patternIcon);
  if (g) iconTab = g.noDisplay || g.series === 'other' ? 'other' : (ICON_TABS.some(([k]) => k === g.series) ? g.series : iconTab);
  $('iconSearch').value = '';
  $('iconTitle').textContent = t('アイコンを選ぶ');
  $('iconSearch').placeholder = t('検索');
  $('iconNone').textContent = t('アイコンなし');
  $('iconCancel').textContent = t('やめる');
  renderIconPicker();
  $('iconModal').hidden = false;
  requestAnimationFrame(() => $('iconGrid').querySelector('.sel')?.scrollIntoView({ block: 'nearest' }));
});
$('iconSearch').addEventListener('input', renderIconPicker);
// ゲームの表示：出すゲームを選ぶ（アイコンの一覧を使う。「アイコンなし」は出さない）
function openIconChooser(current, onPick) {
  iconPick = { current, onPick };
  const g = gamesIndex.find((x) => x.id === current);
  if (g) iconTab = g.noDisplay || g.series === 'other' ? 'other' : (ICON_TABS.some(([k]) => k === g.series) ? g.series : iconTab);
  $('iconSearch').value = '';
  $('iconTitle').textContent = t('出すゲームを選ぶ');
  $('iconSearch').placeholder = t('検索');
  $('iconNone').hidden = true;
  $('iconCancel').textContent = t('やめる');
  renderIconPicker();
  $('iconModal').hidden = false;
  requestAnimationFrame(() => $('iconGrid').querySelector('.sel')?.scrollIntoView({ block: 'nearest' }));
}

// 同じグループの版を、押したアイコンの上に横に並べる（最初が標準の版、仕切りのあとにほかの版）。入らなければ下に
let iconPopFor = null;
function openIconPop(anchor, kinds, choose) {
  const pop = $('iconPop');
  pop.textContent = '';
  kinds.forEach((k, i) => {
    if (i === 1) { const sep = document.createElement('span'); sep.className = 'ip-sep'; pop.appendChild(sep); }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'game' + (k.ids.includes(iconCurrent()) ? ' sel' : '');
    b.title = k.title;
    b.setAttribute('aria-label', k.title);
    b.appendChild(gameIconImg(k.id, ''));
    b.addEventListener('click', () => choose(k));
    pop.appendChild(b);
  });
  const name = document.createElement('div');
  name.className = 'ip-name';
  name.textContent = (kinds.find((k) => k.ids.includes(iconCurrent())) || kinds[0]).title;
  pop.appendChild(name);
  // 指を乗せた・マウスを乗せた版の名前を下に出す
  for (const b of pop.querySelectorAll('.game')) b.addEventListener('pointerenter', () => { name.textContent = b.title; });
  pop.hidden = false;
  iconPopFor = anchor;
  anchor.classList.add('popped');
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8));
  const above = r.top - 10 - h >= 8;
  pop.classList.toggle('below', !above);
  pop.style.left = `${left}px`;
  pop.style.top = `${above ? r.top - 10 - h : r.bottom + 10}px`;
  pop.style.setProperty('--ip-arrow', `${Math.round(r.left + r.width / 2 - left - 7)}px`);
}
function closeIconPop() {
  $('iconPop').hidden = true;
  iconPopFor?.classList.remove('popped');
  iconPopFor = null;
}
// 並べた所の外を押したら閉じる
document.addEventListener('pointerdown', (e) => {
  if (!iconPopFor || e.target.closest('#iconPop') || iconPopFor.contains(e.target)) return;
  closeIconPop();
});
$('iconGrid').addEventListener('scroll', closeIconPop);
$('iconNone').addEventListener('click', () => { patternIcon = null; showPatternIcon(); closeIconPop(); $('iconModal').hidden = true; });
$('iconCancel').addEventListener('click', () => { iconPick = null; closeIconPop(); $('iconModal').hidden = true; });
$('patternCancel').addEventListener('click', closePatternDialog);
$('patternDel').addEventListener('click', () => {
  const p = patternEditing;
  if (!p) return;
  closePatternDialog();
  confirmBox(t('パターンを消す'), t('「{name}」を消しますか？元に戻せません。', { name: p.name }), t('消す'), () => {
    storedPatterns = storedPatterns.filter((x) => x !== p);
    saveStoredPatterns();
    if (pasteArmed && pasteSrc?.uuid === p.uuid) { pasteArmed = false; view.armed = null; view.dirty = true; updateCtxbar(); }
    setStatus(t('「{name}」を消しました', { name: p.name }));
    if (currentTab === 'stored' && !$('search').value) showStoredList();
  });
});

// ---------------------------------------------------------------- カスタム効果音（自分の音声ファイル）

let customSounds = []; // [{ id, name, bytes }]

function buildCustomGame() {
  if (!customSounds.length) customRegistry.game = null;
  else {
    const game = { id: CUSTOM_GAME_ID, name: t('カスタム効果音'), series: 'custom', icon: null, objects: [], isCustom: true };
    for (const c of customSounds) {
      game.objects.push({ type: 'cue', id: `${CUSTOM_GAME_ID}/${c.id}`, name: c.name, duration: 1, stretchable: true, repitchable: true, game, url: `custom:${c.id}` });
    }
    customRegistry.game = game;
  }
  refreshCustomInRemix();
}

async function decodeCustom(c) {
  try { engine.buffers.set(`custom:${c.id}`, await engine.decodeSfx(c.bytes.buffer.slice(c.bytes.byteOffset, c.bytes.byteOffset + c.bytes.byteLength))); } catch (_) { /* 読めない */ }
}

async function restoreCustomSounds() {
  const list = await store.get('customSounds');
  if (!Array.isArray(list)) return;
  customSounds = list;
  await Promise.all(customSounds.map(decodeCustom));
  buildCustomGame();
}

// 1 つずつ入れた音（custom_web）に足す。files：[{ name, bytes }]。足せた数を返す
async function addCustomSoundFiles(files) {
  let added = 0;
  for (const f of files) {
    const base = f.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40) || 'sound';
    let id = base, n = 2;
    while (customSounds.some((c) => c.id === id)) id = `${base}_${n++}`;
    const c = { id, name: f.name.replace(/\.[^.]+$/, ''), bytes: f.bytes };
    await decodeCustom(c);
    if (!engine.buffers.has(`custom:${id}`)) continue;
    customSounds.push(c);
    added++;
  }
  if (added) {
    store.set('customSounds', customSounds);
    buildCustomGame();
  }
  return added;
}

// ---- フォルダごと入れたカスタム効果音（RHRE fresh の customSounds の中のフォルダと同じ。フォルダ 1 つ＝ゲーム 1 つ）
// data.json があれば RHRE fresh と同じくその定義で、無ければフォルダの中の音を 1 つずつ置ける形（長さ 1 拍・伸ばせる・音程を変えられる。
// 名前が「.loop」で終わる音はくり返す）で読む。icon.png があればアイコンにする。
// 端末には、フォルダの一覧を customPacks に、音を 1 つずつ「cpack:フォルダ/場所」の鍵で保存する（使う音だけをあとで読む）
const PACK_AUDIO = /\.(ogg|mp3|wav)$/i; // RHRE fresh が読む形式と同じ
let customPacks = []; // [{ folder, json, files: [フォルダの中の場所], icon: Uint8Array|null, addedAt }]
const packFileKeys = new Map(); // 小文字にした鍵 → 保存の鍵（data.json の大文字・小文字がファイル名と違っても見つける）
const packIconUrls = new Map(); // フォルダ → アイコンの blob URL

customRegistry.readFile = async (url) => {
  const b = await store.get(packFileKeys.get(url.toLowerCase()) || url);
  if (!b) return null;
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};

function packGame(meta) {
  let icon = null;
  if (meta.icon) {
    if (!packIconUrls.has(meta.folder)) packIconUrls.set(meta.folder, URL.createObjectURL(new Blob([meta.icon], { type: 'image/png' })));
    icon = packIconUrls.get(meta.folder);
  }
  let game;
  if (meta.json != null) {
    let d;
    try { d = parseLenientJSON(meta.json); } catch (_) { return null; }
    game = gameFromJSON(d, meta.folder, { icon, soundUrl: (o) => `cpack:${o.id}.${o.fileExtension || 'ogg'}` });
    game.group = d.group || game.name;
    game.noDisplay = !!d.noDisplay;
  } else {
    game = { id: `custom_${meta.folder}`, name: meta.folder, series: 'other', icon, objects: [] };
    const names = meta.files.filter((f) => !f.includes('/') && PACK_AUDIO.test(f)).sort((a, b) => a.localeCompare(b));
    for (const f of names) {
      const base = f.replace(/\.[^.]+$/, '');
      const loops = base.endsWith('.loop');
      const name = loops ? `${base.slice(0, -5)} - loop` : base;
      game.objects.push({ type: 'cue', id: `${game.id}/${name}`, name, subtext: '', duration: 1, stretchable: true, repitchable: true, loops, game, url: `cpack:${meta.folder}/${f}` });
    }
  }
  game.isCustom = true;
  game.folder = meta.folder;
  return game;
}

function buildCustomPacks() {
  packFileKeys.clear();
  for (const m of customPacks) for (const f of m.files) { const k = `cpack:${m.folder}/${f}`; packFileKeys.set(k.toLowerCase(), k); }
  customRegistry.packs = customPacks.map(packGame).filter(Boolean);
}

async function restoreCustomPacks() {
  const list = await store.get('customPacks');
  if (!Array.isArray(list)) return;
  customPacks = list;
  buildCustomPacks();
}

const allCustomGames = () => [...(customRegistry.game ? [customRegistry.game] : []), ...customRegistry.packs];
const customGameById = (id) => allCustomGames().find((g) => g.id === id) || null;

// 開いているリミックスのデータベースのカスタムを入れ直し、置いてあるブロックの音を読み直す
async function refreshCustomInRemix() {
  if (!remix) return;
  const db = remix.db;
  db.resetCustom();
  remix.rebuild();
  view.dirty = true;
  // カスタムが上書きしていた元のゲームを消したときなどは、元のゲームを読み直す（ネットから。読めたら描き直す）
  const missing = remix.entities.filter((e) => !db.get(e.id)).map((e) => e.id);
  if (missing.length) {
    await db.ensureAll(missing).catch(() => {});
    if (missing.some((id) => db.get(id))) { remix.rebuild(); view.dirty = true; }
  }
  await engine.loadSounds([...remix.allSoundCues().keys()], db);
  view.dirty = true;
}

// entries：[{ path（/ 区切り）, read() → Uint8Array }]。fallback：一番上に直接音が入っていたときのフォルダの名前
async function importCustomEntries(entries, fallback) {
  entries = entries
    .map((e) => ({ ...e, path: e.path.replace(/\\/g, '/').replace(/^(\.\/|\/)+/, '') }))
    // Mac の zip に入る __MACOSX や .DS_Store などは読まない
    .filter((e) => e.path && !e.path.endsWith('/') && !/(^|\/)(__MACOSX(\/|$)|\.)/.test(e.path));
  const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
  const within = (d, root) => root === '' || d === root || d.startsWith(`${root}/`);
  const paths = entries.map((e) => e.path);
  // data.json のあるフォルダ（その中は全部そのゲームのもの）→ 音が直接入っているフォルダ（いちばん上のものだけ）
  const found = [];
  const jsonDirs = paths.filter((p) => /(^|\/)data\.json$/i.test(p)).map(dirOf);
  for (const d of jsonDirs) if (!jsonDirs.some((o) => o !== d && within(d, o))) found.push({ dir: d, json: true });
  const audioDirs = [...new Set(paths.filter((p) => PACK_AUDIO.test(p)).map(dirOf))].filter((d) => !found.some((f) => within(d, f.dir)));
  for (const d of audioDirs) if (!audioDirs.some((o) => o !== d && within(d, o))) found.push({ dir: d, json: false });
  if (!found.length) {
    showErrorBox(t('カスタム効果音を追加できませんでした'), t('音声ファイル（.ogg・.mp3・.wav）が見つかりませんでした。RHRE fresh の customSounds の中のフォルダを選んでください。'));
    return;
  }
  const done = [];
  const bad = [];
  for (const pk of found) {
    const under = entries.filter((e) => (pk.json ? within(dirOf(e.path), pk.dir) : dirOf(e.path) === pk.dir));
    const relOf = (p) => (pk.dir ? p.slice(pk.dir.length + 1) : p);
    let folder = (pk.dir ? pk.dir.split('/').pop() : fallback) || 'custom';
    let json = null;
    if (pk.json) {
      const je = under.find((e) => relOf(e.path).toLowerCase() === 'data.json');
      json = new TextDecoder().decode(await je.read());
      try {
        const d = parseLenientJSON(json);
        if (d.id) folder = String(d.id); // RHRE fresh ではフォルダの名前とゲームの ID が同じ。音の場所も ID で決まる
      } catch (_) { bad.push(folder); continue; }
    }
    // 「web」は「＋ 音声ファイルを追加」の音（custom_web）と同じ名前なので、そこに足す
    if (!pk.json && folder === 'web') {
      const files = [];
      for (const e of under) if (PACK_AUDIO.test(e.path)) files.push({ name: e.path.split('/').pop(), bytes: await e.read() });
      const n = await addCustomSoundFiles(files);
      if (n) done.push({ folder, count: n, gid: CUSTOM_GAME_ID });
      continue;
    }
    const files = [];
    const writes = [];
    let icon = null;
    for (const e of under) {
      const rel = relOf(e.path);
      if (rel.toLowerCase() === 'icon.png') { icon = await e.read(); continue; }
      if (!PACK_AUDIO.test(rel)) continue;
      files.push(rel);
      writes.push([`cpack:${folder}/${rel}`, await e.read()]);
    }
    if (!files.length) { bad.push(folder); continue; }
    // 同じ名前のフォルダが前にあれば入れかえる
    const old = customPacks.find((m) => m.folder === folder);
    if (old) for (const f of old.files) if (!files.includes(f)) writes.push([`cpack:${folder}/${f}`, null]);
    try {
      await store.putMany(writes);
    } catch (e) {
      console.error(e);
      const why = e?.name === 'QuotaExceededError' ? t('端末の空き容量が足りません。') : t('端末にデータを書き込めませんでした。');
      showErrorBox(t('カスタム効果音を追加できませんでした'), `${why}（${folder}）`, e);
      break;
    }
    const pre = `cpack:${folder}/`.toLowerCase();
    for (const k of [...engine.buffers.keys()]) if (k.toLowerCase().startsWith(pre)) engine.buffers.delete(k);
    if (packIconUrls.has(folder)) { URL.revokeObjectURL(packIconUrls.get(folder)); packIconUrls.delete(folder); }
    const meta = { folder, json, files, icon, addedAt: Date.now() };
    customPacks = [...customPacks.filter((m) => m.folder !== folder), meta];
    if (json == null) setHiddenCustom((l) => l.filter((x) => !x.startsWith(`custom_${folder}/`)));
    done.push({ folder, count: files.length, gid: null });
  }
  if (done.some((d) => !d.gid)) {
    await store.set('customPacks', customPacks);
    buildCustomPacks();
    await refreshCustomInRemix();
  }
  for (const d of done) {
    const g = d.gid ? customGameById(d.gid) : customRegistry.packs.find((x) => x.folder === d.folder);
    d.gid = g?.id || null;
    if (g && d.gid !== CUSTOM_GAME_ID) d.folder = g.name;
  }
  currentTab = 'custom';
  $('search').value = '';
  renderGrid();
  const first = done.length ? customGameById(done[0].gid) : null;
  if (first) showGameList(first);
  if (!done.length) {
    showErrorBox(t('カスタム効果音を追加できませんでした'), t('フォルダの中の data.json を読めませんでした。'));
    return;
  }
  const sounds = done.reduce((s, d) => s + d.count, 0);
  const head = done.length === 1
    ? t('「{name}」を追加しました（効果音 {n} 個）。', { name: done[0].folder, n: sounds })
    : t('フォルダを {k} 個追加しました（効果音 {n} 個）。', { k: done.length, n: sounds });
  const skip = bad.length ? t('読めなかったフォルダ：{list}。', { list: bad.join('、') }) : '';
  toast(`${head}${skip}${t('保存した .rhref を RHRE fresh で開くときは、同じフォルダを RHRE fresh の customSounds フォルダに入れてください。')}`, 7000, 'info');
}

async function importCustomZip(file) {
  let zip;
  try {
    zip = await readZip(await file.arrayBuffer());
  } catch (e) {
    showErrorBox(t('カスタム効果音を追加できませんでした'), t('zip ファイルを読めませんでした。'), e);
    return;
  }
  const entries = zip.names.map((name) => ({ path: name, read: () => zip.read(name) }));
  await importCustomEntries(entries, file.name.replace(/\.zip$/i, ''));
}

function removeCustomGame(game) {
  setHiddenCustom((l) => l.filter((x) => !x.startsWith(`${game.id}/`)));
  if (game.id === CUSTOM_GAME_ID) {
    customSounds = [];
    store.set('customSounds', customSounds);
    for (const k of [...engine.buffers.keys()]) if (k.startsWith('custom:')) engine.buffers.delete(k);
    buildCustomGame();
  } else {
    const meta = customPacks.find((m) => m.folder === game.folder);
    if (!meta) return;
    customPacks = customPacks.filter((m) => m !== meta);
    store.set('customPacks', customPacks);
    store.putMany(meta.files.map((f) => [`cpack:${meta.folder}/${f}`, null])).catch((e) => console.error(e));
    if (packIconUrls.has(meta.folder)) { URL.revokeObjectURL(packIconUrls.get(meta.folder)); packIconUrls.delete(meta.folder); }
    const pre = `cpack:${meta.folder}/`.toLowerCase();
    for (const k of [...engine.buffers.keys()]) if (k.toLowerCase().startsWith(pre)) engine.buffers.delete(k);
    buildCustomPacks();
    refreshCustomInRemix();
  }
  if (shownGame?.id === game.id) {
    shownGame = null;
    $('listHead').textContent = t('パターン');
    $('list').innerHTML = `<div class="empty">${esc(t('ミニゲームを選ぶと、パターンが並びます。名前を押してからトラックの空いている所をタップすると置けます。スピーカーのボタンで試聴できます。'))}</div>`;
  }
  renderGrid();
  toast(t('「{name}」を消しました', { name: customLabel(game) }), 2500, 'info');
}

const customLabel = (g) => {
  if (g.id !== CUSTOM_GAME_ID) return g.name;
  const hid = hiddenCustom();
  return `${t('カスタム効果音')}（${customSounds.filter((c) => !hid.has(`${CUSTOM_GAME_ID}/${c.id}`)).length}）`;
};

// ---- カスタム効果音を 1 つずつ消す（v1.56.0。本人「リスト上から一つずつ効果音を削除できるようにして。一気に全部消すんじゃなくて。
// みんなで編集でも、リスト上から非表示にするだけ。」）
// 部屋の外では端末から消す。部屋の中では、この端末の一覧から隠すだけ（音は残るので、部屋のリミックスでは鳴り、部屋の人にも届く）。
// 隠したものは部屋を抜けても隠したまま（同じフォルダを入れ直すと、また出る）
const hiddenCustom = () => new Set(settings.hiddenCustom || []);
function setHiddenCustom(fn) {
  const next = [...new Set(fn(settings.hiddenCustom || []))];
  if (next.length) settings.hiddenCustom = next; else delete settings.hiddenCustom;
  saveSettings();
}
const packMetaOf = (game) => (game.id === CUSTOM_GAME_ID ? null : customPacks.find((m) => m.folder === game.folder) || null);
function canRemoveOne(game, o) {
  if (!game.isCustom || o.type !== 'cue' || !o.url) return false;
  if (game.id === CUSTOM_GAME_ID) return o.url.startsWith('custom:');
  const meta = packMetaOf(game);
  return !!meta && meta.json == null;
}

function removeCustomSound(game, o) {
  const name = cleanName(o.name);
  if (room.client) {
    setHiddenCustom((l) => [...l, o.id]);
    customListChanged(game);
    toast(t('「{name}」を一覧から消しました', { name }), 2500, 'info');
    return;
  }
  // 置いてあるときだけ確かめる（ブロックは残るが、鳴らなくなる）
  if (remix?.entities.some((e) => e.id === o.id)) {
    confirmBox(t('カスタム効果音を消す'), t('「{name}」をこの端末から消します。置いてあるブロックは残りますが、音は鳴らなくなります。', { name }), t('消す'), () => deleteCustomSound(game, o));
  } else deleteCustomSound(game, o);
}

function deleteCustomSound(game, o) {
  const name = cleanName(o.name);
  if (game.id === CUSTOM_GAME_ID) {
    const id = o.url.slice('custom:'.length);
    if (!customSounds.some((c) => c.id === id)) return;
    customSounds = customSounds.filter((c) => c.id !== id);
    store.set('customSounds', customSounds);
    engine.buffers.delete(o.url);
    buildCustomGame();
  } else {
    const meta = packMetaOf(game);
    const pre = `cpack:${meta?.folder}/`;
    if (!meta || !o.url.startsWith(pre)) return;
    const f = o.url.slice(pre.length);
    const files = meta.files.filter((x) => x !== f);
    // 最後の 1 つなら、フォルダごと消す
    if (!files.some((x) => !x.includes('/') && PACK_AUDIO.test(x))) { removeCustomGame(game); return; }
    customPacks = customPacks.map((m) => (m === meta ? { ...meta, files } : m));
    store.set('customPacks', customPacks);
    store.putMany([[o.url, null]]).catch((e) => console.error(e));
    engine.buffers.delete(o.url);
    buildCustomPacks();
    refreshCustomInRemix();
  }
  setHiddenCustom((l) => l.filter((x) => x !== o.id));
  customListChanged(game);
  toast(t('「{name}」を消しました', { name }), 2500, 'info');
}

// 一覧と、ミニゲームの一覧（数）を描き直す。音が無くなったら、右の一覧を空に
function customListChanged(game) {
  const g = customGameById(game.id);
  if (shownGame?.id === game.id) {
    if (g) showGameList(g);
    else {
      shownGame = null;
      $('listHead').textContent = t('パターン');
      $('list').innerHTML = `<div class="empty">${esc(t('ミニゲームを選ぶと、パターンが並びます。名前を押してからトラックの空いている所をタップすると置けます。スピーカーのボタンで試聴できます。'))}</div>`;
    }
  }
  renderGrid();
}

function customTile(g) {
  const b = document.createElement('button');
  b.className = 'game' + (shownGame?.id === g.id ? ' sel' : '');
  b.dataset.gids = g.id;
  const label = customLabel(g);
  b.title = label;
  b.setAttribute('aria-label', label);
  if (g.icon) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = g.icon;
    b.appendChild(img);
  } else {
    b.classList.add('txt');
    b.textContent = label;
  }
  b.addEventListener('click', () => openGame(g.id));
  return b;
}

// フォルダを選べるのは、パソコンのブラウザと iPhone・iPad（iOS 18.4 から）。Android はまだ選べないことが多いので zip で
const isIOS = !isAndroid && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); // iPad はパソコンのふりをするので、タッチの数で見分ける
// iCloud の「プライベートリレー」（iPhone・iPad と、Mac の Safari）は、端末どうしの直接の通信も遠回りさせるので、
// 部屋の曲が届かないことがある（v1.41.2、本人の iPhone で切ったら直った）
const MAY_RELAY = isIOS || (IS_MAC && /Safari\//.test(navigator.userAgent) && !/Chrom|Edg|Firefox|OPR/.test(navigator.userAgent));
const canPickFolder = (!isTouch || isIOS) && 'webkitdirectory' in document.createElement('input');

function renderCustomGrid(grid) {
  const addBtn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'game txt';
    b.textContent = t(label);
    b.addEventListener('click', fn);
    grid.appendChild(b);
  };
  addBtn('＋ 音声ファイルを追加', () => $('customInput').click());
  if (canPickFolder) addBtn('＋ フォルダを追加', () => $('customDirInput').click());
  addBtn('＋ zip を追加', () => $('customZipInput').click());
  const games = allCustomGames();
  for (const g of games) grid.appendChild(customTile(g));
  if (!games.length) {
    const p = document.createElement('div');
    p.className = 'empty';
    p.textContent = t(canPickFolder ? 'RHRE fresh の customSounds の中のフォルダを、そのまま追加できます（zip にしても入れられます）。' : 'RHRE fresh の customSounds の中のフォルダを、zip にして追加できます。');
    grid.appendChild(p);
    return;
  }
  showGameList(games.find((g) => g.id === shownGame?.id) || games[0]);
}

$('customInput').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  // zip が混じっていたら、フォルダごとの追加として読む
  const zips = files.filter((f) => /\.zip$/i.test(f.name));
  for (const z of zips) await importCustomZip(z);
  const audio = files.filter((f) => !zips.includes(f));
  if (!audio.length) return;
  const added = await addCustomSoundFiles(await Promise.all(audio.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }))));
  renderGrid();
  toast(added ? t('{n} 個の音声を追加しました。保存した .rhref を RHRE fresh で開くときは、同じファイルを RHRE fresh のカスタム効果音フォルダ「web」に入れてください。', { n: added }) : t('この音声ファイルは読み込めませんでした'), 6000, added ? 'info' : '');
});
$('customZipInput').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  for (const f of files) await importCustomZip(f);
});
$('customDirInput').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  // 古い iOS（18.3 まで）はフォルダではなくファイルを選ぶ画面になり、フォルダの名前が分からない
  if (!files.some((f) => (f.webkitRelativePath || '').includes('/'))) {
    showErrorBox(t('カスタム効果音を追加できませんでした'), t('この端末ではフォルダを選べませんでした。フォルダを zip にして、「＋ zip を追加」から入れてください（iPhone はファイル App でフォルダを長押し →「圧縮」で zip にできます）。'));
    return;
  }
  await importCustomEntries(files.map((f) => ({ path: f.webkitRelativePath || f.name, read: async () => new Uint8Array(await f.arrayBuffer()) })), 'custom');
});

// ---------------------------------------------------------------- トラックの数

// 保存ボタン → 名前を決める画面 → 「保存」で保存（押した瞬間に保存するので iPhone の共有シートも出せる）
function openSave() {
  if (!remix || loading) return;
  const inp = $('saveNameInput');
  inp.value = normalizeRemixName(fileName).replace(/\.rhref$/i, '');
  $('saveNameModal').hidden = false;
  inp.focus();
  try { inp.select(); } catch (_) { /* 選べない環境 */ }
}
function commitSave() {
  // ファイル名に使えない文字は _ に。空なら remix
  const base = $('saveNameInput').value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120).trim() || 'remix';
  const next = normalizeRemixName(`${base.replace(/\.rhref$/i, '')}.rhref`);
  $('saveNameModal').hidden = true;
  if (next !== fileName) { fileName = next; scheduleAutosave(); setStatus(summaryText()); }
  save();
}
$('saveNameOk').addEventListener('click', commitSave);
$('saveNameCancel').addEventListener('click', () => { $('saveNameModal').hidden = true; });
$('saveNameInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); commitSave(); }
  else if (e.key === 'Escape') { e.preventDefault(); $('saveNameModal').hidden = true; }
});

function openTracks() {
  if (!remix) return;
  $('tracksInput').value = String(remix.trackCount);
  $('tracksModal').hidden = false;
}
$('tracksOk').addEventListener('click', () => {
  const n = parseInt($('tracksInput').value, 10);
  if (!(n >= 5 && n <= 100)) { toast(t('トラックの数は 5〜100 です'), 2500); return; }
  if (n === remix.trackCount) { $('tracksModal').hidden = true; return; }
  if (remix.tracksNeeded() > n) { toast(t('はみ出すブロックがあるので、トラックを減らせません'), 3000); return; }
  // edit を通す（みんなで編集の部屋にも届く。v1.26.2 より前は部屋に届いていなかった）
  if (!edit(() => remix.setTrackCount(n))) return;
  $('tracksModal').hidden = true;
});
$('tracksCancel').addEventListener('click', () => { $('tracksModal').hidden = true; });

// ---------------------------------------------------------------- プレゼンテーションモード（上下のバーを隠して、トラックだけを大きく）

let presenting = false;
function startPresentation() {
  if (!remix) return;
  if (armed) setArmed(null);
  pasteArmed = false;
  multiSelect = false;
  view.armed = null;
  view.selection.clear();
  updateCtxbar();
  // プレゼンテーションはプレイモードと別（ブロックを薄くしない・押す合図の丸を出さない）
  if (playMode) setPlayMode(false);
  presenting = true;
  document.documentElement.classList.add('presenting');
  placeGameDisplay();
  // 勝手に再生しない。再生位置を 0 拍目に戻して、0 拍目が見える所まで戻すだけ
  if (mode !== 'stopped') stopPlayback();
  view.h.onSetPlaybackStart(0);
  view.momentum = null;
  view.scrollBeat = -(view.W * 0.1) / view.ppb;
  view.dirty = true;
}
function stopPresentation() {
  if (!presenting) return;
  presenting = false;
  document.documentElement.classList.remove('presenting');
  view.gameDisplay = null;
  stopPlayback();
  applyPanel();
  view.dirty = true;
}
$('presentExit').addEventListener('click', stopPresentation);
// 再生中・一時停止中に左上に出す今のゲーム（RHRE fresh のプレゼンテーションと同じ）。「終了」の右から、右上のボタンの手前まで
function gameInfo(gid) {
  // カスタム効果音も出す（RHRE fresh と同じ）
  const cg = customGameById(gid);
  if (cg) return { name: cg.id === CUSTOM_GAME_ID ? cg.name : (cg.group || cg.name), noDisplay: !!cg.noDisplay };
  const g = gamesIndex.find((x) => x.id === gid);
  return g ? { name: gname(g.group || g.name), noDisplay: !!g.noDisplay } : null;
}
// ゲームの表示ブロックで出すゲーム：名前（言語違いはまとめた名前）とアイコンの場所
function gameLook(gid) {
  const gi = gid ? gameInfo(gid) : null;
  if (!gi) return null;
  const cg = customGameById(gid);
  return { id: gid, name: gi.name, icon: cg ? cg.icon : gameIconUrl(gid) };
}
function placeGameDisplay() {
  if (!presenting) return;
  const cv = view.cv.getBoundingClientRect();
  const ex = $('presentExit').getBoundingClientRect();
  const ctl = $('presentCtl').getBoundingClientRect();
  const x = ex.right - cv.left + 12;
  view.gameDisplay = { x, cy: ex.top + ex.height / 2 - cv.top, maxW: Math.max(60, ctl.left - cv.left - 12 - x), info: gameInfo };
  view.dirty = true;
}
window.addEventListener('resize', () => { if (presenting) requestAnimationFrame(placeGameDisplay); });
$('presentCtl').addEventListener('click', (e) => {
  const c = e.target.closest('[data-c]')?.dataset.c;
  if (c === 'play') play();
  else if (c === 'pause') pause();
  else if (c === 'rewind') rewind();
  else if (c === 'stop') stopPlayback();
});

// ---------------------------------------------------------------- プレイモード（RHRE fresh の Playalong）
// 上の Ⓐ ボタンで切り替え。下のゲーム一覧の代わりにスコアとズレのバーを出し、▶ で再生してボタンのキューに合わせて押す

// 聞こえている音の時刻（スピーカーやイヤホンの遅れと、設定の「タイミング調整」を引く）
// 判定に使う時刻。タッチとボタンで別々にタイミングを調整できる（RHRE fresh のマウスとキーボードと同じ）
function paTime(touch = false) {
  const ctx = engine.ctx;
  const offset = Number(touch ? settings.paTouchOffset : settings.paOffset) || 0;
  const lat = (ctx?.outputLatency || 0) + (ctx?.baseLatency || 0) + offset / 1000;
  return player.time - lat * (player.speed || 1);
}

function setPlayMode(on) {
  playMode = on;
  root.classList.toggle('playmode', on);
  // メニューの項目の文字を、今の状態に合わせる
  $('menuPlayMode').textContent = on ? t('プレイモードをやめる') : t('プレイモード');
  view.playMode = on;
  if (on) {
    loadPerfectSound(); // 失敗の音は先に読み込んでおく
    if (armed) setArmed(null);
    pasteArmed = false;
    multiSelect = false;
    view.armed = null;
    view.selection.clear();
    view.stickBottom = true;
    updateCtxbar();
    resetJudge();
    if (!isTouch && !settings.paKeysSeen) openKeyGuide();
    setStatus(t('プレイモード：▶ で再生して、キューに合わせて押してください'));
  } else {
    setNightMode(false);
    judge = null;
    for (const e of remix?.entities || []) { e.judge = null; e.paHold = false; }
    $('psMarks').textContent = '';
    setStatus(summaryText());
  }
  updateButtons();
  view.dirty = true;
}
$('psClose').addEventListener('click', () => setPlayMode(false));

function resetJudge() {
  $('psMarks').textContent = '';
  perfectReset();
  for (const e of remix?.entities || []) { e.judge = null; e.paHold = false; }
  if (!remix) { judge = null; layoutPlayStage(false); updatePlayStage(); return; }
  judge = new PlayalongJudge(remix, player.speed || Number(settings.speed) || 1);
  judge.onJudge = (a, timing, isEnd, off, forced) => {
    a.ent.judge = a.ent.judge === 'MISS' ? 'MISS' : timing;
    // パーフェクトチャレンジ：1 回でもミスしたら失敗（RHRE fresh の onPerfectFail / onPerfectHit）
    if (perfect.soFar) {
      if (timing === 'MISS') { perfect.soFar = false; onPerfectFail(); } else onPerfectHit();
    }
    // 押したときだけ、ズレのバーに印をつける（左が早い、右が遅い）
    if (!forced) addTimingMark(off / (judge.speed || 1), timing);
    updatePlayStage();
    view.dirty = true;
  };
  // 要るボタンだけ出す
  const keys = judge.neededKeys();
  const dpad = ['UP', 'DOWN', 'LEFT', 'RIGHT'].some((k) => keys.has(k));
  $('psDpad').classList.toggle('off', !dpad);
  $('psAB').querySelector('.akey').classList.toggle('off', !keys.has('A'));
  $('psAB').querySelector('.bkey').classList.toggle('off', !keys.has('B'));
  // タッチの操作があれば、タッチの枠を出す
  layoutPlayStage(judge.needsTouch, dpad, keys.has('A') || keys.has('B'));
  renderKeyGuide(keys);
  updatePlayStage();
}
// キーボードの操作の案内（パソコンだけ）。RHRE fresh と同じ配置：A＝J、B＝K、十字＝WASD か矢印、タッチ＝マウス
const KEY_GUIDE = [
  { need: (k) => k.has('A'), btn: '<span class="kb a">A</span>', name: 'A ボタン', keys: [['J']] },
  { need: (k) => k.has('B'), btn: '<span class="kb b">B</span>', name: 'B ボタン', keys: [['K']] },
  { need: (k) => ['UP', 'DOWN', 'LEFT', 'RIGHT'].some((x) => k.has(x)), btn: '<span class="kb d">+</span>', name: '十字ボタン', keys: [['W', 'A', 'S', 'D'], ['↑', '←', '↓', '→']] },
  { need: (k) => ['TOUCH', 'QTAP', 'FLICK', 'SLIDE'].some((x) => k.has(x)), btn: '<span class="kb t"></span>', name: 'タッチ・はじく', mouse: true },
];
const kc = (k) => `<span class="kc">${esc(k)}</span>`;
function renderKeyGuide(keys) {
  const any = KEY_GUIDE.some((g) => g.need(keys));
  const rows = KEY_GUIDE.filter((g) => !any || g.need(keys));
  // 下の段の短い案内
  $('psKeys').innerHTML = rows.map((g) => `<span class="pk">${g.btn}${g.mouse ? esc(t('マウス')) : g.keys[0].map(kc).join('')}</span>`).join('');
  // 大きな案内
  $('keysRows').innerHTML = rows.map((g) => `${g.btn}<div><div class="name">${esc(t(g.name))}</div><div class="keys">${g.mouse
    ? esc(t('マウス（緑の枠の中でクリック・ドラッグ）'))
    : g.keys.map((set) => set.map(kc).join('')).join(`<span class="or">${esc(t('または'))}</span>`)}</div></div>`).join('');
  $('keysNote').hidden = !rows.some((g) => g.name === 'A ボタン');
}
function openKeyGuide() { $('keysModal').hidden = false; }
$('psKeys').addEventListener('click', openKeyGuide);
$('keysOk').addEventListener('click', () => {
  $('keysModal').hidden = true;
  if (!settings.paKeysSeen) { settings.paKeysSeen = true; saveSettings(); }
});

// 長押しの最中のキュー（トラックの丸を青くする）。止めたら消す
function syncHolding() {
  for (const a of judge.actions) {
    const h = mode === 'playing' && judge.inProgress.has(a);
    if (!!a.ent.paHold !== h) { a.ent.paHold = h; view.dirty = true; }
  }
}
function updatePlayStage() {
  const n = judge ? judge.actions.filter((a) => !a.skipped).length : 0;
  const aces = judge ? judge.counts.ACE : 0;
  $('psScore').textContent = String(judge ? Math.floor(judge.score) : 0);
  $('psAces').textContent = `${aces} Aces / ${n} Inputs`;
}
function addTimingMark(off, timing) {
  const m = document.createElement('div');
  m.className = `ps-mark ${timing.toLowerCase()}`;
  m.style.left = `${50 + clamp(off / WINDOW.MAX, -1, 1) * 50}%`;
  $('psMarks').appendChild(m);
  setTimeout(() => m.remove(), 3000);
}

function paPress(key) { if (playMode && judge && mode === 'playing') judge.press(key, paTime()); }
function paRelease(key) { if (playMode && judge && mode === 'playing') judge.release(key, paTime()); }

// ボタンを押したときの小さな振動（Android だけ）。
// iPhone の Safari には振動の仕組みがなく、代わりの方法も指を離したときにしか振動しないので、iPhone では振動させない
// 押したときの振動（Android など。短すぎると感じにくいので 20ms）。
// iPhone は Safari に振動の機能がなく、隠したスイッチを押すやり方も実機で振動しなかった（v1.3.2・v1.9.10）ので、何もしない
function haptic() {
  try { navigator.vibrate?.(20); } catch (_) { /* 振動できない端末 */ }
}

// 画面のボタン（A・B・十字）
for (const b of document.querySelectorAll('#playStage .pkey')) {
  const key = b.dataset.key;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
    b.classList.add('down-now');
    haptic();
    paPress(key);
  });
  const up = () => { if (!b.classList.contains('down-now')) return; b.classList.remove('down-now'); paRelease(key); };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
// iPhone で長押ししたときに出る拡大鏡（文字の選択）を止める。上のタブ（やめる・左右）は普通に押せるように除く
$('playStage').addEventListener('touchstart', (e) => { if (!e.target.closest('#psTabs')) e.preventDefault(); }, { passive: false });
document.addEventListener('selectstart', (e) => { if (playMode && !e.target.closest?.('input, textarea')) e.preventDefault(); });

// ---------------------------------------------------------------- タッチの枠（RHRE fresh の FlickingStage の移植）
// DS のタッチ操作をそのまま再現する。長さの単位は RHRE fresh の画面（横 1280）で、この端末では 1 単位＝画面の幅÷1280 px。
//  ・触れる：タッチ（Tap・Tap and Hold・Long Tap）の押し始め
//  ・はじく：離した瞬間の速さ（1 フレームの動き×25）が秒速 700 単位を超えたら Flick（＝1 フレームで 28 単位。向きは問わない）
//  ・離す：Tap and Hold などの離す判定。0.1 秒以内に、はじかずに離したときだけ Quick Tap も
//  ・スライド：触れたまま 1 フレームで 65 単位より速く動いたら Slide（ゆっくりになると、また出せる）
//  ・見た目：触れた所に目の付いた黒い丸。離すと、その向きへ飛びながら 0.125 秒で小さくなって消える
const touchBox = (() => {
  const box = $('psTouch');
  const cv = box.querySelector('canvas');
  const g = cv.getContext('2d');
  const tex = new Image();
  tex.src = 'assets/playalong/tappoint.png';
  const FRAME = 1000 / 60;
  const MAX_LIFE = 0.125;
  const points = [];
  let cur = null, raf = 0, last = 0, W = 0, H = 0, dpr = 1;
  const unit = () => window.innerWidth / 1280;
  const clampTo = (v, max) => Math.max(0, Math.min(max, v));
  const judgeTouch = (kind, keys) => { if (playMode && judge && mode === 'playing') judge[kind](keys, paTime(true)); };

  function resize() {
    const r = box.getBoundingClientRect();
    dpr = Math.min(3, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    draw();
  }
  try { new ResizeObserver(resize).observe(box); } catch (_) { window.addEventListener('resize', resize); }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!points.length) return;
    const u = unit();
    const ms = performance.now();
    // RHRE fresh（Toolboks）の getBaseCosineWave(0.1)：0.1 秒で 1 周する 0〜1 の波
    const wave = (Math.cos(((ms % 100) / 100) * Math.PI * 2) + 1) / 2;
    const ready = tex.complete && tex.naturalWidth > 0;
    for (const p of points) {
      const rs = Math.max(0, p.life / MAX_LIFE);
      // 本体：128 単位の黒い丸（不透明度 0.6）
      const main = 128 * u * rs;
      g.globalAlpha = 0.6;
      g.fillStyle = '#000';
      g.beginPath(); g.arc(p.x, p.y, main / 2, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      if (!ready) continue;
      // 目：16 単位。丸のてっぺんの 4 単位上に、左右 12 単位ずつ離して
      const eye = 16 * u;
      for (const sign of [-1, 1]) {
        g.drawImage(tex, 144, 0, 16, 16, p.x + sign * 12 * u - eye / 2, p.y - main / 2 - 4 * u - eye, eye, eye);
      }
      // 中の白い丸：30 単位。0.8〜1 倍で細かくふるえる（不透明度 0.8）
      const inner = 30 * u * rs * (0.8 + 0.2 * wave);
      g.globalAlpha = 0.8;
      g.drawImage(tex, 144, 32, 30, 30, p.x - inner / 2, p.y - inner / 2, inner, inner);
      // 顔：30 単位（小さくなり始めると一緒に縮む）
      const face = 30 * u * Math.min(1, rs / 0.85);
      g.globalAlpha = 1;
      g.drawImage(tex, 176, 32, 30, 30, p.x - face / 2, p.y - face / 2, face, face);
    }
    g.globalAlpha = 1;
  }

  function frame(now) {
    const dt = last ? Math.min(100, now - last) : FRAME;
    last = now;
    if (cur) {
      // 指について行く（枠の外には出ない）。1 フレームの動きが 65 単位を超えたらスライド
      const nx = clampTo(cur.rawX, W), ny = clampTo(cur.rawY, H);
      const per = Math.hypot(nx - cur.x, ny - cur.y) * (FRAME / Math.max(1, dt)) / unit();
      cur.x = nx; cur.y = ny;
      if (per > 65) {
        if (!cur.slid) { cur.slid = true; judgeTouch('press', ['SLIDE']); }
      } else cur.slid = false;
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      if (p.held) continue;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.life -= dt / 1000;
      if (p.life <= 0) points.splice(i, 1);
    }
    draw();
    if (cur || points.length) raf = requestAnimationFrame(frame);
    else { raf = 0; last = 0; }
  }
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  box.addEventListener('pointerdown', (e) => {
    // RHRE fresh と同じく、1 本の指（マウスは左ボタン）だけ
    if (cur || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try { box.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
    const r = box.getBoundingClientRect();
    const now = performance.now();
    const x = clampTo(e.clientX - r.left, r.width), y = clampTo(e.clientY - r.top, r.height);
    cur = {
      id: e.pointerId, x, y, rawX: x, rawY: y, vx: 0, vy: 0, life: MAX_LIFE, held: true, slid: false,
      down: now, left: r.left, top: r.top, trail: [{ x: e.clientX, y: e.clientY, t: now }],
    };
    points.push(cur);
    haptic();
    judgeTouch('press', ['TOUCH', 'QTAP']);
    kick();
  });
  box.addEventListener('pointermove', (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    const now = performance.now();
    cur.rawX = e.clientX - cur.left;
    cur.rawY = e.clientY - cur.top;
    cur.trail.push({ x: e.clientX, y: e.clientY, t: now });
    while (cur.trail.length > 2 && now - cur.trail[1].t > 200) cur.trail.shift();
  });
  const end = (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    const p = cur;
    cur = null;
    const now = performance.now();
    // RHRE fresh は「離した位置 − 1 フレーム前の位置」を 25 倍した速さで見る。スマホは離したときの位置が最後に動いた位置と同じなので、
    // 離す直前 2 フレーム分の動きから 1 フレーム分を求める（止めてから離したら 0）
    const win = 2 * FRAME;
    let p0 = p.trail[0];
    for (const s of p.trail) { if (s.t <= now - win) p0 = s; else break; }
    const span = p0.t <= now - win ? win : Math.max(FRAME, now - p0.t);
    const fx = ((e.clientX - p0.x) * FRAME) / span, fy = ((e.clientY - p0.y) * FRAME) / span;
    const flick = e.type === 'pointerup' && Math.hypot(fx * 25, fy * 25) / unit() > 700;
    p.held = false;
    p.vx = fx * 25;
    p.vy = fy * 25;
    if (flick) judgeTouch('press', ['FLICK']);
    const short = !flick && now - p.down <= 100;
    judgeTouch('release', short ? ['TOUCH', 'QTAP'] : ['TOUCH']);
    kick();
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  return { resize };
})();

// 下の段の並び：タッチの操作があるときは、タッチの枠を左か右の端に（要らないボタンは出さない）
let lastPlayLayout = [false, true, true];
function layoutPlayStage(touch, showDpad = true, showAB = true) {
  lastPlayLayout = [touch, showDpad, showAB];
  const ps = $('playStage');
  const side = settings.paBoxSide === 'left' ? 'left' : 'right';
  ps.classList.toggle('touch', touch);
  ps.classList.toggle('side-left', touch && side === 'left');
  ps.classList.toggle('side-right', touch && side !== 'left');
  const parts = { dpad: $('psDpad'), center: ps.querySelector('.ps-center'), ab: $('psAB'), box: $('psTouch') };
  const clear = (el) => { el.style.gridArea = ''; el.style.display = ''; el.style.justifySelf = ''; el.style.alignSelf = ''; el.style.zIndex = ''; el.style.position = ''; el.style.transform = ''; };
  for (const el of Object.values(parts)) clear(el);
  if (!touch) {
    ps.style.gridTemplateColumns = '';
    ps.style.gridTemplateAreas = '';
    ps.style.gridTemplateRows = '';
    return;
  }
  // 枠が右なら A・B、左なら十字を、枠の真上に置く（上のトラックにはみ出す）
  // 端の余白と幅は、ページを回しているとき（js/orient.js）も横向きの値になるように、--sa-l・--sa-r とページの幅（cqw）で
  const inset = side === 'left' ? 'var(--sa-l)' : 'var(--sa-r)';
  const boxCol = `calc(35cqw - max(10px, ${inset}))`;
  const cols = [], areas = [];
  const add = (a, c) => { areas.push(a); cols.push(c); };
  if (side === 'left') add('box', boxCol);
  if (showDpad && side !== 'left') add('dpad', 'auto');
  add('center', 'minmax(0, 1fr)');
  if (showAB && side === 'left') add('ab', 'auto');
  if (side !== 'left') add('box', boxCol);
  ps.style.gridTemplateColumns = cols.join(' ');
  ps.style.gridTemplateAreas = `"${areas.join(' ')}"`;
  ps.style.gridTemplateRows = 'minmax(0, 1fr)';
  for (const [k, el] of Object.entries(parts)) el.style.gridArea = k;
  const over = side === 'left' ? parts.dpad : parts.ab;
  over.style.gridArea = 'box';
  over.style.justifySelf = side === 'left' ? 'start' : 'end';
  over.style.alignSelf = 'start';
  over.style.position = 'relative';
  over.style.zIndex = '6';
  over.style.transform = 'translateY(calc(-100% - 14px))';
  parts.dpad.style.display = showDpad ? '' : 'none';
  parts.ab.style.display = showAB ? '' : 'none';
  $('psSide').textContent = t(side === 'left' ? 'タッチの枠を右へ' : 'タッチの枠を左へ');
  requestAnimationFrame(() => touchBox.resize());
}
// パーフェクトチャレンジ（RHRE fresh の Perfect Challenge の移植）
//  ・下の段のタブで入／切（はじめは切）。入れると P のマークと「めざせ パーフェクト!」が出る（再生中は 1.35 秒ごとに 35% の間だけ消える点滅）
//  ・ミスせずに判定されるたびに、白い P が重なって 0.125 秒で消える
//  ・1 回でもミスしたら × に変わり、0.5 秒間ガタガタ揺れる。最初の入力より前から再生していたときだけ、失敗の音を鳴らす
const perfect = { on: false, soFar: true, shakeRaf: 0, buf: null, loading: null };
const PF_IMG = { ok: 'assets/playalong/perfect.png', fail: 'assets/playalong/perfect_failed.png' };
function loadPerfectSound() {
  if (perfect.buf || perfect.loading) return perfect.loading;
  perfect.loading = fetch('assets/playalong/perfect_fail.ogg')
    .then((r) => r.arrayBuffer())
    .then((ab) => engine.decodeSfx(ab))
    .then((b) => { perfect.buf = b; })
    .catch(() => { perfect.loading = null; });
  return perfect.loading;
}
function setPerfectChallenge(on) {
  perfect.on = on;
  $('psPerfect').hidden = !on;
  $('psPerfectBtn').classList.toggle('on', on);
  $('psPerfectBtn').setAttribute('aria-pressed', String(on));
  if (on) loadPerfectSound();
}
$('psPerfectBtn').addEventListener('click', () => setPerfectChallenge(!perfect.on));
function stopPerfectShake() {
  cancelAnimationFrame(perfect.shakeRaf);
  perfect.shakeRaf = 0;
  $('pfBase').parentElement.style.transform = '';
}
function perfectReset() {
  perfect.soFar = true;
  stopPerfectShake();
  $('pfBase').src = PF_IMG.ok;
  $('pfHit').getAnimations?.().forEach((a) => a.cancel());
  $('pfHit').style.opacity = '0';
}
function onPerfectHit() {
  $('pfBase').src = PF_IMG.ok;
  $('pfHit').getAnimations?.().forEach((a) => a.cancel());
  $('pfHit').animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 125, easing: 'linear' });
}
function onPerfectFail() {
  $('pfHit').getAnimations?.().forEach((a) => a.cancel());
  $('pfHit').style.opacity = '0';
  $('pfBase').src = PF_IMG.fail;
  // 0.5 秒間、毎フレーム 0〜3px ずつ上下左右にずらす
  stopPerfectShake();
  const icon = $('pfBase').parentElement;
  const end = performance.now() + 500;
  const r = () => (Math.random() < 0.5 ? -1 : 1) * Math.floor(Math.random() * 4);
  const step = (now) => {
    if (now >= end) { icon.style.transform = ''; perfect.shakeRaf = 0; return; }
    icon.style.transform = `translate(${r()}px, ${r()}px)`;
    perfect.shakeRaf = requestAnimationFrame(step);
  };
  perfect.shakeRaf = requestAnimationFrame(step);
  // 失敗の音：パーフェクトチャレンジを入れていれば、どこから再生していても鳴らす（本人の希望。RHRE fresh は最初の入力より前から再生したときだけ）
  if (perfect.on) {
    const playIt = () => {
      if (!perfect.buf) return;
      try {
        const ctx = engine.context;
        const src = ctx.createBufferSource();
        src.buffer = perfect.buf;
        src.connect(engine.master);
        src.start();
      } catch (_) { /* 鳴らせない */ }
    };
    if (perfect.buf) playIt(); else loadPerfectSound()?.then(playIt);
  }
}

// トラックの左右の端の 0拍目に戻る・高速移動のボタン。
// 高速移動：タップで 1 画面分（の 8 割）動く。押し続けると、だんだん速く流れ続ける
$('navZero').addEventListener('click', () => {
  if (!remix) return;
  // 再生位置（緑の旗）も 0 拍目に（目盛りをタップしたときと同じ。再生中ならそこから再生し直す）
  view.h.onSetPlaybackStart(0);
  view.momentum = null;
  view.lastUser = performance.now();
  view.scrollBeat = -(view.W * 0.1) / view.ppb;
  view.dirty = true;
});
for (const [id, dir] of [['navLeft', -1], ['navRight', 1]]) {
  const b = $(id);
  let hold = null;
  const stop = () => {
    if (!hold) return;
    cancelAnimationFrame(hold.raf);
    // すぐ離したら（タップ）1 画面分
    if (performance.now() - hold.t0 < 220) {
      view.scrollBeat += dir * (view.W * 0.8) / view.ppb;
      view.dirty = true;
    }
    hold = null;
  };
  b.addEventListener('pointerdown', (e) => {
    if (!remix) return;
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
    view.momentum = null;
    hold = { t0: performance.now(), last: performance.now(), raf: 0 };
    const step = (now) => {
      if (!hold) return;
      const held = now - hold.t0;
      const dt = Math.min(50, now - hold.last);
      hold.last = now;
      if (held >= 220) {
        // 1 秒あたり画面 1.5 枚分から、押しているほど速く（最大 6 枚分）
        const screens = Math.min(6, 1.5 + (held - 220) / 400);
        view.scrollBeat += dir * (screens * view.W / view.ppb) * (dt / 1000);
        view.lastUser = now;
        view.dirty = true;
      }
      hold.raf = requestAnimationFrame(step);
    };
    hold.raf = requestAnimationFrame(step);
  });
  b.addEventListener('pointerup', stop);
  b.addEventListener('pointercancel', () => { if (hold) { cancelAnimationFrame(hold.raf); hold = null; } });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------------------------------------------------------------- オンライン人数
// Cloudflare のサーバー（server/online）に WebSocket でつないで、今 RHRE Web を開いている端末の数を右下に出す。
// 送るのは端末ごとのランダムな番号だけ。30 秒ごとに ping、60 秒ごとに人数を聞き直す。
// 裏に回って 30 秒たったら切り、戻ってきたらつなぎ直す。つながらないときは出さない
const ONLINE_URL = (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('online')) // 手元で試すとき
  || 'wss://rhre-web-online.pika1013.workers.dev/ws';
const online = { ws: null, retry: 0, ping: 0, poll: 0, again: 0, hideTimer: 0 };
function onlineDeviceId() {
  try {
    let d = localStorage.getItem('rhre-device');
    if (!d) { d = (crypto.randomUUID?.() || String(Math.random()).slice(2)).replace(/-/g, ''); localStorage.setItem('rhre-device', d); }
    return d;
  } catch (_) { return ''; }
}
// 画面に出すのは、隠しコマンド（右下の版の表示を 2 秒長押し）で表示を入れた端末だけ。数えるのは今までどおり
let lastOnline = null;
function showOnline(n) {
  const el = $('onlineCount');
  lastOnline = typeof n === 'number' ? n : null;
  if (lastOnline == null || !settings.showOnline) { el.hidden = true; return; }
  el.hidden = false;
  el.textContent = t('{n} 人がオンライン', { n });
}
function connectOnline() {
  if (online.ws || document.hidden || !ONLINE_URL) return;
  clearTimeout(online.again);
  let ws;
  try { ws = new WebSocket(`${ONLINE_URL}?d=${encodeURIComponent(onlineDeviceId())}`); } catch (_) { return; }
  online.ws = ws;
  ws.onopen = () => {
    online.retry = 0;
    online.ping = setInterval(() => { try { ws.send('ping'); } catch (_) { /* 閉じかけ */ } }, 30000);
    online.poll = setInterval(() => { try { ws.send('count'); } catch (_) { /* 閉じかけ */ } }, 60000);
  };
  ws.onmessage = (e) => {
    if (e.data === 'pong') return;
    try {
      const m = JSON.parse(e.data);
      if (typeof m.online === 'number') showOnline(m.online);
      if (m.newRoom) onNewPublicRoom(m.newRoom); // 新しい公開の部屋ができた
    } catch (_) { /* 知らない形 */ }
  };
  ws.onclose = () => {
    clearInterval(online.ping);
    clearInterval(online.poll);
    if (online.ws !== ws) return;
    online.ws = null;
    showOnline(null);
    // 自分で切ったのでなければ、少し待ってつなぎ直す（2 秒、4 秒…最大 60 秒）
    if (!document.hidden) {
      const wait = Math.min(60000, 2000 * 2 ** online.retry++);
      online.again = setTimeout(connectOnline, wait);
    }
  };
}
function disconnectOnline() {
  const ws = online.ws;
  online.ws = null;
  clearInterval(online.ping);
  clearInterval(online.poll);
  clearTimeout(online.again);
  try { ws?.close(1000, 'hidden'); } catch (_) { /* もう閉じている */ }
  showOnline(null);
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(online.hideTimer);
  if (document.hidden) online.hideTimer = setTimeout(disconnectOnline, 30000);
  else { online.retry = 0; connectOnline(); }
});
window.addEventListener('online', () => { online.retry = 0; connectOnline(); });
setTimeout(connectOnline, 1200);
{
  let timer = 0;
  const cancel = () => clearTimeout(timer);
  $('version').addEventListener('pointerdown', () => {
    cancel();
    timer = setTimeout(() => {
      settings.showOnline = !settings.showOnline;
      saveSettings();
      showOnline(lastOnline);
      toast(settings.showOnline ? t('オンライン人数を表示します（この端末だけ）') : t('オンライン人数を隠しました'), 2500, 'info');
    }, 2000);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('version').addEventListener(ev, cancel);
  $('version').addEventListener('contextmenu', (e) => e.preventDefault());
}

// ナイトモード（目押し対策）：トラックを真っ黒に隠して、上のメニューと下の操作だけにする
let nightMode = false;
function setNightMode(on) {
  nightMode = on && playMode;
  root.classList.toggle('night', nightMode);
  $('psNight').textContent = t(nightMode ? 'ナイトモードをやめる' : 'ナイトモード');
  $('psNight').classList.toggle('on', nightMode);
}
$('psNight').addEventListener('click', () => setNightMode(!nightMode));
$('psSide').addEventListener('click', () => {
  settings.paBoxSide = settings.paBoxSide === 'left' ? 'right' : 'left';
  saveSettings();
  layoutPlayStage(...lastPlayLayout);
});

// キーボード（パソコン）：A＝J、B＝K、十字＝WASD・矢印
const PA_KEYS = { KeyJ: 'A', KeyK: 'B', ArrowUp: 'UP', KeyW: 'UP', ArrowDown: 'DOWN', KeyS: 'DOWN', ArrowLeft: 'LEFT', KeyA: 'LEFT', ArrowRight: 'RIGHT', KeyD: 'RIGHT' };
window.addEventListener('keydown', (e) => {
  if (!playMode || mode !== 'playing') return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = PA_KEYS[e.code];
  if (!k || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.repeat) paPress(k);
}, true);
window.addEventListener('keyup', (e) => {
  if (!playMode || mode !== 'playing') return;
  const k = PA_KEYS[e.code];
  if (!k) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  paRelease(k);
}, true);

// ---------------------------------------------------------------- チュートリアル（初回起動時。メニューからもう一度見られる）

const tour = { i: 0, on: false };
const visibleRect = (el) => {
  if (!el || el.hidden) return null;
  const r = el.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < window.innerHeight ? r : null;
};
// トラックの絵の中の一部（旗の欄・テンポの段）
const viewPart = (part) => {
  const cr = $('view').getBoundingClientRect();
  const L = view.layout();
  const top = part === 'flags' ? L.top : L.tracksBottom;
  const h = part === 'flags' ? L.infoH + L.rulerH : L.tempoH + 4;
  const y0 = Math.max(cr.top, cr.top + top), y1 = Math.min(cr.bottom, cr.top + top + h);
  return y1 - y0 > 8 ? { left: cr.left, top: y0, width: cr.width, height: y1 - y0 } : null;
};
const panelOpen = () => !$('panel').classList.contains('collapsed') && !playMode;
const TOUR_STEPS = [
  { title: 'RHRE Web へようこそ！', text: 'リズム天国のリミックスを、スマホやブラウザで作れるエディタです。基本の使い方を順番に紹介します。左上の ✕ でいつでもやめられます。' },
  { title: 'トラック', text: 'ここにブロック（キュー）を並べてリミックスを作ります。指で左右になぞるとスクロール、2 本指で広げたりつまんだりすると拡大・縮小です。', target: () => visibleRect($('view')) },
  { title: 'ゲームを選ぶ', text: '下のタブ（GBA・DS・Wii など）からミニゲームを選ぶと、右にパターンが並びます。お気に入り・最近使ったもの・検索もここです。',
    target: () => (panelOpen() ? visibleRect($('tabsRow').parentElement) : visibleRect($('panelToggle'))),
    alt: '一覧が閉じているときは、左下の「ゲームを選ぶ」を押すと開きます。' },
  { title: '置き方', text: 'パターンの名前を押して選んでから、トラックの空いている所をタップすると置けます。スピーカーのボタンを押すと音を確かめられます。',
    target: () => (panelOpen() ? visibleRect($('list').parentElement) : visibleRect($('view'))) },
  { title: '編集バー', text: '置いたブロックをタップすると、上に編集バーが出ます。ブロックはドラッグで移動、端をドラッグで長さを変更。削除・複製・音程・音量もここで変えられます。空いている所を長押しすると、範囲でまとめて選べます。', target: () => visibleRect($('topbar')) },
  { title: '再生', text: '▶ で再生、一時停止ボタン（縦 2 本線）で一時停止、■ で停止です。再生中は黄色い線が今の位置を示します。横の数字は時間と拍、虹色のつまみは再生速度です。', target: () => visibleRect($('transport')) || visibleRect($('topbar')) },
  { title: '音楽と再生の旗', text: '赤い旗は音楽が始まる位置、緑の旗は再生を始める位置です。どちらも横にドラッグして動かせます。上の目盛りをタップしても、再生を始める位置を変えられます。', target: () => viewPart('flags') },
  { title: 'テンポ・拍子・音量', text: 'トラックの下の段をタップすると、テンポ・拍子・音楽の音量を変えられます。印は長押ししてからドラッグで動かせます。大きな拍子の数字をタップすると、その場で書きかえられます。', target: () => viewPart('tempo') },
  { title: 'スナップ', text: 'ブロックを置く・動かすときの目盛りの細かさです。1 拍から 1/32 拍までと、3 連符の 1/6・1/12・1/24 拍を選べます。', target: () => visibleRect($('snapBtn')) },
  { title: 'メニュー', text: '保存・開く・音楽を選ぶ・音声のみ書き出す・動画で書き出す・トラックの数・プレゼンテーション・プレイモードなどはここです。このチュートリアルも、ここからもう一度見られます。', target: () => visibleRect($('menuBtn')) },
  { title: '設定', text: 'ミニゲームの声の言語、テーマの色、背景の画像、画面の言語などを変えられます。', target: () => visibleRect($('settingsBtn')) },
  { title: '準備完了！', text: '作ったリミックスは自動で端末に保存されます。RHRE fresh で開ける .rhref にも保存できます。次は、実際にリミックスを 1 つ作ってみましょう！' },
];

function startTour() {
  if (presenting) stopPresentation();
  if (playMode) setPlayMode(false);
  if (mode === 'playing') stopPlayback();
  for (const m of document.querySelectorAll('.modal:not([hidden])')) m.hidden = true;
  tour.on = true;
  tour.i = 0;
  $('tour').hidden = false;
  $('tourDots').innerHTML = TOUR_STEPS.map(() => '<span></span>').join('');
  showTourStep();
}
function endTour(completed) {
  if (!tour.on) return;
  tour.on = false;
  $('tour').hidden = true;
  settings.tutorialDone = true;
  saveSettings();
  if (completed === true) startGuideIntro();
}
function showTourStep() {
  const st = TOUR_STEPS[tour.i];
  const n = TOUR_STEPS.length;
  $('tourStep').textContent = `${tour.i + 1} / ${n}`;
  $('tourTitle').textContent = t(st.title);
  const r = st.target?.() || null;
  $('tourText').textContent = t(st.text) + (st.alt && !panelOpen() ? ' ' + t(st.alt) : '');
  [...$('tourDots').children].forEach((d, k) => d.classList.toggle('on', k === tour.i));
  $('tourPrev').style.visibility = tour.i === 0 ? 'hidden' : 'visible';
  $('tourNext').textContent = tour.i === n - 1 ? t('はじめる') : t('次へ');
  // 照らす所（なければ真ん中に説明だけ）
  const hole = $('tourHole');
  const vw = window.innerWidth, vh = window.innerHeight;
  const pad = 6;
  if (r) {
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    const w = Math.min(vw - 8, r.left + r.width + pad) - x, h = Math.min(vh - 8, r.top + r.height + pad) - y;
    Object.assign(hole.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    hole.classList.remove('center');
  } else {
    Object.assign(hole.style, { left: `${vw / 2}px`, top: `${vh / 2}px`, width: '0px', height: '0px' });
    hole.classList.add('center');
  }
  // 説明は照らした所の下か上（入らなければ、画面の中で一番空いている所）
  const card = $('tourCard');
  const cw = card.offsetWidth, ch = card.offsetHeight;
  let left = (vw - cw) / 2, top = (vh - ch) / 2;
  if (r) {
    left = Math.min(vw - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2));
    if (r.top + r.height + pad + 12 + ch <= vh - 8) top = r.top + r.height + pad + 12;
    else if (r.top - pad - 12 - ch >= 8) top = r.top - pad - 12 - ch;
    else top = Math.max(8, Math.min(vh - ch - 8, r.top + r.height / 2 - ch / 2));
  }
  Object.assign(card.style, { left: `${Math.round(left)}px`, top: `${Math.round(top)}px` });
}
$('tourNext').addEventListener('click', () => {
  if (tour.i >= TOUR_STEPS.length - 1) { endTour(true); return; }
  tour.i++;
  showTourStep();
});
$('tourPrev').addEventListener('click', () => { if (tour.i > 0) { tour.i--; showTourStep(); } });
$('tourX').addEventListener('click', () => endTour(false));
window.addEventListener('resize', () => { if (tour.on) requestAnimationFrame(showTourStep); });
window.addEventListener('keydown', (e) => {
  if (!tour.on) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); endTour(false); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); $('tourNext').click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); $('tourPrev').click(); }
}, true);
// 初めて開いたときだけ自動で始める（スマホのブラウザの案内画面が出ている間は待つ）
function maybeStartTour() {
  if (root.classList.contains('gate-ios') || root.classList.contains('gate-android')) return;
  if (needLangPick()) { showLangPick(); return; }
  if (needGameNamesAsk()) { askGameNames(maybeStartTour); return; }
  if (settings.tutorialDone || tour.on) {
    // チュートリアルを終えた人には、新しい機能のお知らせ（一度だけ）
    if (settings.tutorialDone && !tour.on) setTimeout(showFeatureTip, 800);
    return;
  }
  setTimeout(() => { if (!settings.tutorialDone && !tour.on) startTour(); }, 400);
}

// ---------------------------------------------------------------- 新しい機能のお知らせ
// 更新内容を見ない人にも気づいてもらうため、その機能のボタンの下に吹き出しを一度だけ出す（1 回に 1 つ、新しいものから）。
// 吹き出しをタップするか、その機能を開いたら消えて、もう出さない（settings の key）。
//  ・「保存したパターン」（v1.20.0）：「保存したパターン」のタブを指す。タブか「パターンとして保存」を開いたら消える
//  ・「みんなで編集」（v1.15.1）：左上のメニューのボタンを指す。メニューか「みんなで編集」を開いたら消える
const FEATURE_TIPS = [
  // ゲーム一覧を隠しているとき（スマホで多い）は、タブの代わりに「ゲームを選ぶ」のボタンを指す
  { key: 'tipStored', text: '自分のパターンを保存できるようになりました！', target: () => {
    const tab = $('tabs').querySelector('.tab[data-tab="stored"]');
    return tab && tab.offsetParent && tab.getBoundingClientRect().width ? tab : $('panelToggle');
  } },
  { key: 'tipCollab', text: 'みんなで編集ができるようになりました！', target: () => $('menuBtn') },
];
let tipTimer = 0;
let curTip = null;
let tipScrolled = false; // 指すタブを、横にスクロールするタブの列の見える所まで動かしたか（1 回だけ。あとは使う人のスクロールに任せる）
function showFeatureTip() {
  if (tour.on || guide.on) return;
  curTip = FEATURE_TIPS.find((x) => !settings[x.key]) || null;
  if (!curTip) return;
  $('featureTip').textContent = t(curTip.text);
  $('featureTip').hidden = false;
  tipScrolled = false;
  placeFeatureTip();
  clearInterval(tipTimer);
  tipTimer = setInterval(placeFeatureTip, 400); // お知らせの帯が消えた・画面を回した・タブを動かしたときに位置を合わせ直す
}
// 指すボタンのすぐ下に（矢印がボタンを指すように）。「アップデートしました！」などの帯と重なるときは、帯のほうを吹き出しの下にずらす
function placeFeatureTip() {
  const tip = $('featureTip');
  if (tip.hidden || !curTip) return;
  const btn = curTip.target();
  const row = $('tabs');
  // タブは横にスクロールする列にあるので、初めて見えたときに列の見える所まで動かす
  if (btn && row.contains(btn) && !tipScrolled) {
    const er = btn.getBoundingClientRect(), rr0 = row.getBoundingClientRect();
    if (er.left < rr0.left || er.right > rr0.right) row.scrollLeft += er.left - rr0.left - (rr0.width - er.width) / 2;
    tipScrolled = true;
  }
  const r = btn ? btn.getBoundingClientRect() : null;
  // 横にスクロールするタブの列から外れて見えていないときも隠す
  const rr = btn && row.contains(btn) ? row.getBoundingClientRect() : null;
  const offRow = rr && (r.right < rr.left + 4 || r.left > rr.right - 4);
  // プレゼンテーション・プレイモード・チュートリアルの間、ボタンが見えていないとき（ゲーム一覧を隠したときなど）は隠しておく
  if (!btn || !btn.offsetParent || !r.width || offRow || presenting || playMode || tour.on || guide.on) {
    tip.style.visibility = 'hidden';
    $('updateBar').style.top = '';
    $('newsBar').style.top = '';
    $('noticeBar').style.top = '';
    return;
  }
  tip.style.visibility = '';
  const left = Math.max(8, Math.min(r.left - 6, window.innerWidth - tip.offsetWidth - 8));
  // 下に入りきらないとき（画面の下の端のボタン）は、上に出して矢印を下向きに
  const up = r.bottom + 12 + tip.offsetHeight > window.innerHeight - 8;
  tip.classList.toggle('up', up);
  const top = up ? r.top - 12 - tip.offsetHeight : r.bottom + 12;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
  tip.style.setProperty('--ft-arrow', `${Math.max(8, r.left + r.width / 2 - left - 9)}px`);
  const right = left + tip.offsetWidth, bottom = top + tip.offsetHeight;
  let y = bottom + 8;
  for (const id of ['updateBar', 'newsBar', 'noticeBar']) {
    const bar = $(id);
    if (bar.hidden) continue;
    bar.style.top = '';
    const b = bar.getBoundingClientRect();
    if (!b.width || b.left >= right || b.right <= left || b.top >= bottom + 4) continue;
    const parentTop = bar.offsetParent ? bar.offsetParent.getBoundingClientRect().top : 0;
    bar.style.top = `${Math.round(y - parentTop)}px`;
    y += b.height + 8;
  }
}
// key を渡したときは、そのお知らせを出しているときだけ消す（ほかの機能を開いても、別のお知らせは消さない）
function closeFeatureTip(key) {
  if (!curTip || (typeof key === 'string' && curTip.key !== key)) return;
  clearInterval(tipTimer);
  $('updateBar').style.top = '';
  $('newsBar').style.top = '';
  $('noticeBar').style.top = '';
  if (!settings[curTip.key]) { settings[curTip.key] = true; saveSettings(); }
  $('featureTip').hidden = true;
  curTip = null;
}
$('featureTip').addEventListener('click', () => closeFeatureTip());
addEventListener('resize', placeFeatureTip);

// ゲーム名を日本語にするか、画面が日本語の人に一度だけ聞く（あとから設定の「ゲーム名」で変えられる）
const needGameNamesAsk = () => getLang() === 'ja' && settings.gameNamesJa == null && !tour.on;
let gnThen = null;
function askGameNames(then) {
  gnThen = then || null;
  $('gnModal').hidden = false;
}
function answerGameNames(on) {
  settings.gameNamesJa = on;
  saveSettings();
  $('gnModal').hidden = true;
  refreshGameNames();
  const f = gnThen;
  gnThen = null;
  f?.();
}
$('gnYes').addEventListener('click', () => answerGameNames(true));
$('gnNo').addEventListener('click', () => answerGameNames(false));

// ---------------------------------------------------------------- 言語選択（初めて開いたとき・スマホのブラウザの案内画面）

const GATE_TEXT = {
  ja: {
    ios: `<h1 id="gateTitle">ホーム画面に追加して使ってください</h1>
      <p>iPhone では、ホーム画面に追加すると全画面で開き、音も安定して鳴ります。</p>
      <ol>
        <li><span>画面下の <b>共有ボタン</b>（${'<svg class="g-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1"/></svg>'}）を押す<small>見当たらないときは「…」→「共有」</small></span></li>
        <li><span><b>「ホーム画面に追加」</b>を選ぶ<small>出てこないときは、下にスクロールするか「さらに表示」</small></span></li>
        <li><span>右上の <b>「追加」</b> を押す</span></li>
        <li><span>ホーム画面の <b>RHRE Web</b> から開く</span></li>
      </ol>
      <p class="g-note">LINE などのアプリの中で開いているときは、Safari で開き直してから追加してください。</p>`,
    save: '作業中のリミックスを .rhref で保存',
    aTitle: '全画面で使う', aFs: '全画面で始める', aInstall: 'アプリとして追加',
    aNote: 'Chrome のメニュー（⋮）→「ホーム画面に追加」または「アプリをインストール」でアプリにすると、次からはアイコンから全画面で開けます。',
  },
  en: {
    ios: `<h1 id="gateTitle">Add it to your Home Screen</h1>
      <p>On iPhone, RHRE Web opens full screen and plays sound reliably once it is on your Home Screen.</p>
      <ol>
        <li><span>Tap the <b>Share</b> button (${'<svg class="g-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1"/></svg>'}) at the bottom<small>Can't see it? Tap "…" → "Share"</small></span></li>
        <li><span>Choose <b>"Add to Home Screen"</b><small>If it's missing, scroll down or tap "More"</small></span></li>
        <li><span>Tap <b>"Add"</b> at the top right</span></li>
        <li><span>Open <b>RHRE Web</b> from your Home Screen</span></li>
      </ol>
      <p class="g-note">If you opened this inside an app such as LINE, open it in Safari first, then add it.</p>`,
    save: 'Save the current remix as .rhref',
    aTitle: 'Use in full screen', aFs: 'Start in full screen', aInstall: 'Install as an app',
    aNote: 'Install it from the Chrome menu (⋮) → "Add to Home screen" or "Install app" to always open it full screen.',
  },
};
const SHARE_SVG = '<svg class="g-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1"/></svg>';
function renderGate() {
  const l = getLang();
  const E = GATE_TEXT.en, G = langPack()?.gate;
  const L = l === 'ja' ? GATE_TEXT.ja : l === 'en' || !G ? E
    : { ios: G.ios.replace('{share}', SHARE_SVG), save: tEn(E.save), aTitle: tEn(E.aTitle), aFs: tEn(E.aFs), aInstall: tEn(E.aInstall), aNote: G.aNote };
  $('gateIosText').innerHTML = L.ios;
  $('gateSave').textContent = L.save;
  if (!$('gateTitleA').dataset.back) $('gateTitleA').textContent = L.aTitle;
  if (!$('gateFs').dataset.back) $('gateFs').textContent = L.aFs;
  $('gateInstall').textContent = L.aInstall;
  if (!$('gateAndroidNote').dataset.done) $('gateAndroidNote').textContent = L.aNote;
  $('gateLang').value = l;
  // みんなで編集のリンクから来た人：アプリを開いたあとで入れる合言葉を見せる（ホーム画面のアプリには URL の続きが渡らないため）
  const gr = $('gateRoom');
  gr.hidden = !LINK_ROOM;
  if (LINK_ROOM) {
    gr.textContent = '';
    const b = document.createElement('b');
    b.textContent = t('部屋の合言葉：{code}', { code: LINK_ROOM });
    gr.append(b, document.createElement('br'), t('アプリを開いたら、メニューの「みんなで編集」→「部屋に入る」で、この合言葉を入れてください。'));
  }
}
// 言語を増やしたら上げる。前の版で言語を選んだ人にも、もう一度選んでもらう（「言語が増えました！」）
const LANG_PICK_VER = 2;
const needLangPick = () => !settings.uiLangChosen || (settings.langPickVer || 1) < LANG_PICK_VER;
function showLangPick() {
  const l = getLang();
  const again = !!settings.uiLangChosen;
  const P = PICK_TEXT[l] || PICK_TEXT.en;
  $('lpTitle').textContent = again ? P[1] : P[0];
  // 下の小さな字：初めての人には別の言語でも「言語を選んでください」、言語が増えたときは説明
  $('lpSub').textContent = again ? P[2] : (l === 'en' ? PICK_TEXT.ja[0] : PICK_TEXT.en[0]);
  for (const b of $('langPick').querySelectorAll('[data-lang]')) b.classList.toggle('on', b.dataset.lang === l);
  $('langPick').hidden = false;
}
async function chooseLang(l) {
  l = validLang(l) || 'ja';
  const prev = settings.uiLangChosen ? getLang() : null;
  await loadLang(l);
  settings.uiLang = l;
  // ミニゲームの声の言語も、まずは同じに（設定で変えられる）。選び直した人は、声のある言語に変えたときだけ合わせる
  if (l !== prev && (!prev || VOICE_LANGS.includes(l))) settings.lang = voiceLangFor(l);
  settings.uiLangChosen = true;
  settings.langPickVer = LANG_PICK_VER;
  saveSettings();
  refreshLanguage();
  renderGate();
}
$('gateLang').addEventListener('change', () => chooseLang($('gateLang').value));
$('langPick').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  await chooseLang(b.dataset.lang);
  $('langPick').hidden = true;
  maybeStartTour();
});
renderGate();

// ---------------------------------------------------------------- 曲の一覧（端末から追加した曲。サイトには置かない）

const songs = { meta: null, pvId: null, pvSrc: null, decoded: new Map() };
// 「日本語名_English name_BPM.mp3」の形なら、名前と BPM を読む
function parseSongName(fn) {
  const base = fn.replace(/\.[^.]+$/, '');
  const parts = base.split('_');
  if (parts.length >= 3) {
    const bpm = parseFloat(parts[parts.length - 1].trim());
    if (bpm >= 20 && bpm <= 400) return { ja: parts[0].trim(), en: parts.slice(1, -1).join('_').trim(), bpm };
  }
  if (parts.length === 2) return { ja: parts[0].trim(), en: parts[1].trim(), bpm: null };
  return { ja: base, en: '', bpm: null };
}
const songLabel = (m) => (getLang() !== 'ja' && m.en ? m.en : m.ja) || m.file;
async function songMeta() {
  if (!songs.meta) songs.meta = (await store.get('songsMeta')) || [];
  return songs.meta;
}
function saveSongMeta() { store.set('songsMeta', songs.meta); }
async function openSongPicker() {
  if (!remix) return;
  await songMeta();
  renderSongList();
  $('songModal').hidden = false;
}
function renderSongList() {
  const list = $('songList');
  if (!songs.meta.length) {
    list.innerHTML = `<div class="song-empty">${esc(t('まだ曲がありません。下の「＋ 曲を追加」から、端末の曲（mp3・wav など）を入れてください。'))}</div>`;
    return;
  }
  list.innerHTML = songs.meta.map((m) => `<div class="song-row" data-id="${m.id}">`
    + `<button class="song-main" type="button"><span>${esc(songLabel(m))}</span>${m.bpm ? `<em class="song-bpm">BPM ${m.bpm}</em>` : ''}</button>`
    + `<button class="song-use" type="button">${esc(t('この曲を使う'))}</button>`
    + `<button class="song-pv${songs.pvId === m.id ? ' on' : ''}" type="button" aria-label="${esc(t('試聴'))}">${songs.pvId === m.id ? '■' : '▶'}</button>`
    + `<button class="song-del" type="button" aria-label="${esc(t('一覧から消す'))}">✕</button></div>`).join('');
}
async function addSongFiles(files) {
  await songMeta();
  const fresh = []; // 追加した曲は一覧のいちばん上に（選んだ順のまま。v1.43.2）
  for (const f of files) {
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const p = parseSongName(f.name);
      await store.set(`song:${id}`, bytes);
      fresh.push({ id, file: f.name, ja: p.ja, en: p.en, bpm: p.bpm });
    } catch (_) { /* 読めないファイルは飛ばす */ }
  }
  songs.meta.unshift(...fresh);
  saveSongMeta();
  renderSongList();
  if (fresh.length) { $('songList').scrollTop = 0; setStatus(t('{n} 曲を追加しました', { n: fresh.length })); }
}
function stopSongPreview() {
  try { songs.pvSrc?.stop(); } catch (_) { /* 済み */ }
  songs.pvSrc = null;
  if (songs.pvId) { songs.pvId = null; if (!$('songModal').hidden) renderSongList(); }
}
async function toggleSongPreview(id) {
  if (songs.pvId === id) { stopSongPreview(); return; }
  stopSongPreview();
  engine.unlock();
  songs.pvId = id;
  renderSongList();
  try {
    let buf = songs.decoded.get(id);
    if (!buf) {
      const bytes = await store.get(`song:${id}`);
      buf = await engine.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      songs.decoded.set(id, buf);
    }
    if (songs.pvId !== id) return;
    const ctx = engine.context;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = 0.8;
    s.connect(g);
    g.connect(ctx.destination);
    s.onended = () => { if (songs.pvSrc === s) { songs.pvSrc = null; songs.pvId = null; if (!$('songModal').hidden) renderSongList(); } };
    s.start();
    songs.pvSrc = s;
  } catch (_) {
    songs.pvId = null;
    renderSongList();
    toast(t('この曲は再生できませんでした'), 2500);
  }
}
async function chooseSong(id) {
  const m = songs.meta.find((x) => x.id === id);
  if (!m) return;
  stopSongPreview();
  const bytes = await store.get(`song:${id}`);
  if (!bytes) { toast(t('この曲は読み込めませんでした'), 2500); return; }
  $('songModal').hidden = true;
  const ok = await loadMusicBytes(bytes, m.file, { manualStart: guide.on });
  if (ok) roomOfferSong(() => askTempo(m));
}
$('songList').addEventListener('click', (e) => {
  const row = e.target.closest('.song-row');
  if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest('.song-pv')) toggleSongPreview(id);
  else if (e.target.closest('.song-del')) {
    const m = songs.meta.find((x) => x.id === id);
    confirmBox(t('曲を消す'), t('「{n}」を一覧から消しますか？（端末の元のファイルは消えません）', { n: songLabel(m) }), t('消す'), () => {
      if (songs.pvId === id) stopSongPreview();
      songs.meta = songs.meta.filter((x) => x.id !== id);
      saveSongMeta();
      store.set(`song:${id}`, null);
      songs.decoded.delete(id);
      renderSongList();
      $('songModal').hidden = false;
    });
  } else if (e.target.closest('.song-main, .song-use')) chooseSong(id);
});
$('songAdd').addEventListener('click', () => $('songInput').click());
$('songInput').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (files.length) await addSongFiles(files);
});
$('songCancel').addEventListener('click', () => { stopSongPreview(); $('songModal').hidden = true; if (guide.on) guideRender(); });

// 音楽を読み込む（曲の一覧・ファイルから共通）。manualStart のときは自動で頭を合わせない（チュートリアル）
async function loadMusicBytes(bytes, filename, opts = {}) {
  if (!remix) return false;
  try {
    toast(t('音楽を読み込んでいます…'), 4000, 'info');
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const buf = await engine.decode(ab.slice(0));
    buf.rhreLeadIn = rhreMusicLeadIn(bytes, buf);
    musicFile = { bytes, filename, extension: (filename.split('.').pop() || '').toLowerCase() };
    musicBuf = buf;
    remix.musicPresent = true;
    view.dirty = true;
    saveMusicToStore();
    if (mode !== 'stopped') stopPlayback();
    // 自分で曲を選んだら、それを使う（前に「部屋の曲を受け取る」を押していたり、部屋の曲が替わって受け取ることになっていても、取り消す）
    room.get.want = false;
    if (room.active) roomCheckSong();
    if ((room.active && room.song) || roomStartLocked()) {
      toast(t('音楽を読み込みました：{f}', { f: filename }), 3000, 'info');
    } else if (opts.manualStart) {
      edit(() => { remix.musicStartSec = 0; });
      toast(t('音楽を読み込みました：{f}', { f: filename }), 3000, 'info');
    } else {
      const onset = detectOnset(buf);
      // RHRE fresh で鳴る位置（mp3 の先頭の空白の分だけ遅い）で、曲の始まりが 0 拍目に来るように
      const start = Math.round((remix.tempo.b2s(0) - onset - (buf.rhreLeadIn || 0)) * 1000) / 1000;
      edit(() => { remix.musicStartSec = start; });
      toast(t('音楽を読み込みました：{f}。曲の始まりが 0 拍目に来るように、音楽開始を {s} に合わせました。', { f: filename, s: fmtTime(start) }), 5000, 'info');
    }
    return true;
  } catch (_) {
    toast(t('この音楽ファイルは読み込めませんでした（mp3・wav・m4a などを選んでください）'), 4000);
    return false;
  }
}

// ---------------------------------------------------------------- 曲のテンポを聞く ／ タップでテンポを測る

let tempoAskSong = null;
let tempoAskLater = false; // メニューの「テンポの自動検出」から（曲を選んだあとで）開いたとき。音楽の開始位置も、曲を選んだときと同じように合わせ直す（v1.26.3）
let tempoDetect = null; // 自動検出の結果 { base（見つけた最初のテンポ）, det（tempo.js の analyzeTempo の結果：拍の時刻・一定の所・小節の頭）, plan（強さごとの置き方） }
function askTempo(songMetaItem, opts = {}) {
  tempoAskSong = songMetaItem || null;
  tempoAskLater = !!opts.later;
  tempoDetect = null;
  $('tempoAskScale').hidden = true;
  // チュートリアルでは、自分でテンポを入れてもらうので出さない
  $('tempoAskAuto').hidden = guide.on || !musicBuf;
  $('tempoAskStrBox').hidden = $('tempoAskAuto').hidden;
  renderTempoStrength();
  // 合わせ始める所（最初から・再生位置から）は、メニューの「テンポの自動検出」のときだけ
  $('tempoAskFromBox').hidden = !tempoAskLater || $('tempoAskAuto').hidden;
  renderTempoFrom();
  const known = songMetaItem?.bpm;
  $('tempoAskInput').value = known ? String(known) : (guide.on ? '' : String(+remix.tempo.tempoAt(0).toFixed(2)));
  $('tempoAskInfo').textContent = guide.on
    ? t('この曲のテンポ（BPM）を教えてください。わからないときは「テンポがわからない」で、曲に合わせてタップして測れます。')
    : t('この曲のテンポ（BPM）を教えてください。決定すると、リミックスの最初のテンポがこの値になります。');
  $('tempoAskModal').hidden = false;
}
$('tempoAskTap').addEventListener('click', () => openTapTempo('ask'));

// 1 小節の拍の数（0 拍目の拍子。4/4 なら 4、6/8 なら 3）
function measureBeatsAt0() {
  const ts = remix.timeSignatures[0];
  const m = ts ? (Number(ts.perMeasure) * 4) / (Number(ts.unit) || 4) : 4;
  return m > 0 ? m : 4;
}

// 決定したときの音楽の開始位置（v1.37.0）。見つけた拍がリミックスの拍に乗るように合わせる（tempo.js の planStart）：
// 曲の最初の音のある拍が 0 拍目。アウフタクト（小節の頭より前から鳴り始める）なら、小節の頭が 2 小節目の頭。
// 曲を選んだときも、メニューの「テンポの自動検出」（あとから）のときも同じ（v1.26.3 で、あとからでも動かすことにした）。
// 動かさないとき（再生位置から合わせる・管理者だけが動かせる部屋・見つけたテンポと関係のないテンポ）は null。
// 結果：{ start, pickup（アウフタクトなら { beats, measure }）, anchor（曲の拍とリミックスの拍の対応。placeExactPlan に渡す） }
function planMusicStart(bpm) {
  if (tempoFromPos()) return null; // 再生位置から合わせるときは、音楽の開始位置を動かさない
  if (roomStartLocked()) return null; // 管理者が「音楽の開始位置は管理者だけ」にしているとき
  if (!tempoDetect?.plan || !musicBuf) return null;
  const st = planStart(tempoDetect.det, tempoDetect.plan, bpm, measureBeatsAt0(), musicBuf.rhreLeadIn || 0);
  if (!st) return null;
  return { start: st.start, pickup: st.pickup > 0 ? { beats: st.pickup, measure: st.measure } : null, anchor: st.anchor };
}

// 自動検出で見つけたテンポの変化を、リミックスの拍に直す（最初のテンポを bpm にしたとき。tempo.js の placeExactPlan）。
// 音楽の開始位置を拍に合わせるときは、その拍から数えて、どの変化の所でも曲の拍がリミックスの拍に乗るようにテンポを決める
function planTempoChanges(bpm) {
  if (!tempoDetect?.plan || !musicBuf) return [];
  if (tempoFromPos()) return planFromPosition(bpm);
  const ms = planMusicStart(bpm);
  const musicStart = ms?.start ?? remix.musicStartSec;
  return placeExactPlan(tempoDetect.plan, bpm, musicStart + (musicBuf.rhreLeadIn || 0), ms?.anchor);
}
function tempoDetectInfo() {
  const bpm = parseFloat($('tempoAskInput').value) || tempoDetect.base;
  const plan = planTempoChanges(bpm);
  let s = t('自動検出：♩={b}。', { b: tempoDetect.base });
  if (tempoFromPos()) {
    s += t('再生位置（拍 {p}）から先を、曲の拍に合わせます。それより前のテンポと音楽の開始位置はそのままです。', { p: fmtBeatNum(tempoFromBeat()) });
    if (!plan.length) s += t('再生位置より先に、曲の拍が見つかりません。');
    else {
      const list = plan.slice(0, 3).map((c) => t('拍 {beat} で ♩={b}', { beat: fmtBeatNum(c.beat), b: c.bpm }));
      s += t('{n} か所にテンポの変更を置きます（{list}{more}）。決定すると、再生位置より後のテンポの変更は置き換わります。', {
        n: plan.length, list: list.join('、'), more: plan.length > 3 ? '…' : '',
      });
    }
    return s + t('倍や半分に聞こえるときは ×2・÷2 で直せます。');
  }
  const ms = planMusicStart(bpm);
  const pk = ms?.pickup;
  if (pk) s += t('アウフタクト（約 {k} 拍）から始まるので、{m} 小節目の頭から本編が始まるように音楽開始を合わせます。', { k: pk.beats, m: pk.measure });
  else if (ms) s += t('曲の始まりが 0 拍目に来るように、音楽の開始位置も合わせます。');
  if (!plan.length) s += t('テンポは最後まで一定です。');
  else {
    const list = plan.slice(0, 3).map((c) => (c.width > 0
      ? t('拍 {beat} から {w} 拍かけて ♩={b}', { beat: c.beat, w: c.width, b: c.bpm })
      : t('拍 {beat} で ♩={b}', { beat: c.beat, b: c.bpm })));
    s += t('途中で {n} 回テンポが変わります（{list}{more}）。決定すると、テンポの変更も置きます（今あるテンポの変更は置き換わります）。', {
      n: plan.length, list: list.join('、'), more: plan.length > 3 ? '…' : '',
    });
  }
  s += t('倍や半分に聞こえるときは ×2・÷2 で直せます。');
  return s;
}
$('tempoAskAuto').addEventListener('click', () => {
  if (!musicBuf) return;
  $('tempoAskInfo').textContent = t('曲を調べています…');
  $('tempoAskAuto').disabled = true;
  // 計算の前に、画面に「調べています」を出す
  setTimeout(() => {
    let r = null;
    try { r = analyzeTempo(musicBuf, measureBeatsAt0()); } catch (e) { console.error(e); }
    $('tempoAskAuto').disabled = false;
    if (!r) {
      tempoDetect = null;
      $('tempoAskInfo').textContent = t('テンポを見つけられませんでした。「テンポがわからない」で、曲に合わせてタップして測ってください。');
      return;
    }
    tempoDetect = { base: r.bpm, det: r, plan: null };
    applyTempoStrength(false);
    $('tempoAskScale').hidden = false;
  }, 30);
});

// 自動検出の強さ（1〜5、settings.tempoStrength、はじめは 1）。1：テンポがはっきり変わる所だけ（今までの置き方）、
// 2〜4：曲の拍とのずれが 40・20・10 ミリ秒を越えそうな所でテンポを置き直す、5：1 拍ごとにテンポを置く
const TEMPO_STRENGTH_NOTES = {
  1: 'テンポがはっきり変わる所だけ置きます（今までの置き方）',
  2: '曲の拍と大きくずれそうな所で、テンポを直します',
  3: '少しのずれでも、テンポを直します',
  4: '細かいずれも、テンポを直します',
  5: '1 拍ごとにテンポを置きます',
};
const tempoStrength = () => Math.max(1, Math.min(5, Math.round(Number(settings.tempoStrength)) || 1));
function renderTempoStrength() {
  const v = tempoStrength();
  for (const b of $('tempoAskStr').children) {
    const on = Number(b.dataset.v) === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  $('tempoAskStrNote').textContent = t(TEMPO_STRENGTH_NOTES[v]);
}
// 合わせ始める所（v1.26.4）：メニューの「テンポの自動検出」のときだけ選べる。settings.tempoFrom（'start'・'pos'、はじめは 'start'）。
// 'pos'：再生位置（緑の旗）から先を曲の拍に合わせる。それより前のテンポと音楽の開始位置はそのまま
const tempoFromPos = () => tempoAskLater && settings.tempoFrom === 'pos';
const tempoFromBeat = () => Math.max(0, Number(remix?.playbackStart) || 0);
const fmtBeatNum = (b) => Number((+b).toFixed(2));
function renderTempoFrom() {
  const v = settings.tempoFrom === 'pos' ? 'pos' : 'start';
  for (const b of $('tempoAskFrom').children) {
    const on = b.dataset.v === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
$('tempoAskFrom').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  settings.tempoFrom = b.dataset.v === 'pos' ? 'pos' : 'start';
  saveSettings();
  renderTempoFrom();
  if (tempoDetect) $('tempoAskInfo').textContent = tempoDetectInfo();
});
function planFromPosition(bpm) {
  const P = tempoFromBeat();
  const T = new TempoMap(remix.tempoTrackers.filter((tk) => tk.beat < P - 1e-6), remix.defaultTempo);
  const f0 = bpm / tempoDetect.base;
  // ×2・÷2 などのとき（関係ないテンポを入れたときは、曲の拍 1 つ＝リミックスの 1 拍）
  const f = [1, 2, 0.5, 4, 0.25, 3, 1 / 3, 1.5, 2 / 3, 0.75, 4 / 3].find((x) => Math.abs(f0 / x - 1) < 0.005) || 1;
  const plan = tempoDetect.plan;
  return placeFromPosition(tempoDetect.det.beats, plan, f, P, T.b2s(P), remix.musicStartSec + (musicBuf.rhreLeadIn || 0), T.tempoAt(P), plan.tol || 0.02);
}

// 見つけた拍から、今の強さの置き方を作り直す。keep：入れてあるテンポが見つけたテンポの ×2・÷2 などなら、その割合のまま
function applyTempoStrength(keep) {
  if (!tempoDetect) return;
  const old = tempoDetect.base;
  const plan = tempoPlan(tempoDetect.det, tempoStrength()) || tempoPlan(tempoDetect.det, 1);
  if (!plan) return;
  tempoDetect.plan = plan;
  tempoDetect.base = plan.bpm;
  const cur = parseFloat($('tempoAskInput').value);
  const ratio = keep && cur > 0 && old > 0 ? [1, 2, 0.5, 4, 0.25].find((x) => Math.abs(cur / (old * x) - 1) < 0.003) : 1;
  if (ratio) $('tempoAskInput').value = String(Math.round(plan.bpm * ratio * 100) / 100);
  $('tempoAskInfo').textContent = tempoDetectInfo();
}
$('tempoAskStr').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  settings.tempoStrength = Number(b.dataset.v);
  saveSettings();
  renderTempoStrength();
  applyTempoStrength(true);
});
$('tempoAskInput').addEventListener('input', () => { if (tempoDetect) $('tempoAskInfo').textContent = tempoDetectInfo(); });
const scaleTempoInput = (f) => {
  const v = parseFloat($('tempoAskInput').value);
  if (!(v > 0)) return;
  $('tempoAskInput').value = String(Math.round(v * f * 100) / 100);
  if (tempoDetect) $('tempoAskInfo').textContent = tempoDetectInfo();
};
$('tempoAskX2').addEventListener('click', () => scaleTempoInput(2));
$('tempoAskHalf').addEventListener('click', () => scaleTempoInput(0.5));
$('tempoAskOk').addEventListener('click', () => {
  const v = parseFloat($('tempoAskInput').value);
  if (!(v >= 20 && v <= 400)) { toast(t('テンポは 20〜400 の数で入れてください'), 2500); return; }
  const bpm = Math.round(v * 100) / 100;
  $('tempoAskModal').hidden = true;
  // 次に同じ曲を選んだときのために覚えておく
  if (tempoAskSong && tempoAskSong.bpm !== bpm) { tempoAskSong.bpm = bpm; saveSongMeta(); }
  if (guide.on && guide.step === 'song') { guide.bpm = bpm; guideGo('tempo'); return; }
  const plan = planTempoChanges(bpm);
  const ms = planMusicStart(bpm);
  const pickup = ms?.pickup;
  const detected = !!tempoDetect;
  const fromPos = detected && tempoFromPos();
  const P = tempoFromBeat();
  edit(() => {
    if (ms) remix.musicStartSec = ms.start;
    if (fromPos) {
      // 再生位置から：再生位置より後（再生位置も）のテンポの変更だけ置き換える。0 拍目のテンポはそのまま
      for (const tk of [...remix.tempoTrackers]) if (tk.beat > 1e-6 && tk.beat >= P - 1e-6 && (plan.length || tk.auto)) remix.removeTempo(tk.beat);
    } else {
      // 見つけたテンポの変化を置く（今ある 0 拍目より後のテンポの変更は置き換える）。
      // テンポが一定だったときも、前に自動検出で置いたテンポの変更は外す（調べ直したときに古いものが残らないように）
      for (const tk of [...remix.tempoTrackers]) if (tk.beat > 1e-6 && (plan.length || (detected && tk.auto))) remix.removeTempo(tk.beat);
      remix.setTempo(0, bpm);
    }
    for (const c of plan) {
      remix.setTempo(c.beat, c.bpm, { width: c.width });
      const tk = remix.tempoTrackers.find((x) => Math.abs(x.beat - c.beat) < 1e-6);
      if (tk) { tk.auto = true; tk.songSec = c.songSec; }
    }
  });
  tempoDetect = null;
  if (fromPos) {
    setStatus(plan.length ? t('再生位置（拍 {p}）から、テンポの変更を {n} か所に置きました', { p: fmtBeatNum(P), n: plan.length }) : t('再生位置より先に、曲の拍が見つかりません。'));
    return;
  }
  setStatus((plan.length
    ? t('最初のテンポを {b} にして、途中のテンポの変更を {n} か所に置きました', { b: bpm, n: plan.length })
    : t('最初のテンポを {b} にしました', { b: bpm }))
    + (pickup ? t('（アウフタクトなので、{m} 小節目の頭から本編が始まるように合わせました）', { m: pickup.measure })
      : ms ? t('（曲の始まりが 0 拍目に来るように、音楽の開始位置も合わせました）') : ''));
});
$('tempoAskSkip').addEventListener('click', () => { $('tempoAskModal').hidden = true; if (guide.on) guideRender(); });

// タップで拍を合わせる（v1.29.0、js/tapbeats.js）：曲を流しながら拍に合わせてタップして、1 拍ごとにテンポの変更を置く。
// 開くときは、今のテンポで曲の中に入る整数の拍（0 拍目から）を「曲の中の秒」に直して渡す（途中から直せるように）。
// 決定したら、変わった最初の拍の 1 つ前の拍から曲の終わりまでのテンポの変更を置き直す。それより前のテンポの変更と音楽の開始位置はそのまま。
// 最初の拍が変わったときだけ、音楽の開始位置を動かして最初の拍をそこに合わせる（管理者だけが動かせる部屋では、1 つ前の拍のテンポで合わせる）
function songBeatGrid() {
  const T = remix.tempo;
  const off = remix.musicStartSec + (musicBuf.rhreLeadIn || 0);
  const dur = musicBuf.duration;
  let b = Math.max(0, Math.ceil(T.s2b(off) - 1e-6));
  while (T.b2s(b) - off < -1e-6) b++;
  const first = b;
  const times = [];
  for (; times.length < 20000; b++) {
    const s = T.b2s(b) - off;
    if (s > dur + 1e-6) break;
    times.push(Math.max(0, s));
  }
  return { first, times };
}
function openTapBeatsWin() {
  if (!remix) return;
  if (!musicBuf) { toast(t('音楽は選ばれていません'), 2000, 'info'); return; }
  if (playMode) { toast(t('プレイモード中は編集できません。下の段の「やめる」で戻ってから編集してください。'), 3500, 'info'); return; }
  engine.unlock(); // iPhone ではタップの中で音を有効にする（await より前）
  if (mode === 'playing') stopPlayback();
  const lead = musicBuf.rhreLeadIn || 0;
  const startPos = clamp(remix.tempo.b2s(remix.playbackStart) - remix.musicStartSec - lead, 0, musicBuf.duration);
  const g = songBeatGrid();
  openTapBeats({
    engine, buf: musicBuf, beats: g.times, firstBeat: g.first, startPos, visualLag,
    offsets: { touch: () => settings.paTouchOffset, button: () => settings.paOffset },
    onApply: (beats) => applyTapBeats(beats),
  });
}
// beats：曲の中の秒の並び（決めた拍）。うまく置けないときは false（ウィンドウを開いたままにする）
function applyTapBeats(beats) {
  if (!remix || !musicBuf) return false;
  const g = songBeatGrid(); // 開いている間に部屋のほかの人がテンポを変えたときも、今のテンポと比べる
  const O = g.times, L0 = g.first;
  let B = beats;
  let lab0 = alignLabel(O, L0, B); // B[i] は lab0 + i 拍目
  if (lab0 < 0) { B = B.slice(-lab0); lab0 = 0; } // 0 拍目より前（リミックスでは鳴らない所）の拍は置かない
  const n = B.length;
  if (n < 2) { toast(t('拍が 2 つ以上ないと決められません'), 3000); return false; }
  const oi = (i) => lab0 + i - L0; // 開いたときの並びの、同じ拍の番号
  let F = 0; // 変わった最初の拍
  while (F < n && oi(F) >= 0 && oi(F) < O.length && Math.abs(B[F] - O[oi(F)]) < 1e-4) F++;
  const lastLab = lab0 + n - 1, oldLast = L0 + O.length - 1;
  if (F >= n && lastLab === oldLast) return true;
  const lead = musicBuf.rhreLeadIn || 0;
  const T = remix.tempo;
  const old = remix.tempoTrackers.map((x) => ({ ...x })).sort((a, b) => a.beat - b.beat);
  const inEffect = (beat) => { let r = null; for (const k of old) { if (k.beat <= beat + 1e-6) r = k; else break; } return r; };
  const ms0 = remix.musicStartSec;
  let ms = ms0;
  let s = F - 1; // この拍（の 1 つ前の拍から）テンポの変更を置き直す
  let moveStart = false;
  if (F === 0) {
    // 最初の拍が変わった：1 つ前の拍のテンポで合わせられれば（曲の前の所なので）そうする。0 拍目なら音楽の開始位置を動かす
    const prevT = lab0 >= 1 ? T.b2s(lab0 - 1) : 0;
    const want = B[0] + ms + lead - prevT, was = T.b2s(lab0) - prevT;
    if (lab0 >= 1 && want > was * 0.5 && want < was * 2) s = -1;
    else if (!roomStartLocked()) { moveStart = true; s = 0; ms = T.b2s(lab0) - lead - B[0]; }
    else { roomStartLockedToast(); return false; }
  }
  const lo = lab0 + s;
  const target = (i) => B[i] + ms + lead; // その拍が来るリミックスの秒
  let cur = moveStart ? target(0) : T.b2s(lo);
  // 置くテンポの変更。前と同じテンポ・スウィングなら置かない（変わらない所に印が並ばないように）。
  // テンポは小数 4 けたに丸め、丸めたずれは次の拍で取り戻す
  const before = old.filter((k) => k.beat < lo - 1e-6).pop();
  let lastBpm = before ? before.bpm : NaN, lastSw = before?.swingRatio ?? 50, lastSd = before?.swingDivision ?? 1;
  const plan = [];
  for (let i = s; i <= n - 2; i++) {
    const want = target(i + 1) - cur;
    if (!(want > 0.02)) { toast(t('拍の並びがおかしい所があります。拍が近すぎないか見てください'), 3500); return false; }
    const bpm = Math.round((60 / want) * 1e4) / 1e4;
    cur += 60 / bpm;
    const fx = inEffect(lab0 + i);
    const sw = fx ? fx.swingRatio : 50, sd = fx ? fx.swingDivision : 1;
    if (!(Math.abs(bpm - lastBpm) < 1e-9 && sw === lastSw && sd === lastSd)) {
      plan.push({ beat: lab0 + i, bpm, sw, sd, songSec: i >= 0 ? B[i] : T.b2s(lo) - ms - lead });
    }
    lastBpm = bpm; lastSw = sw; lastSd = sd;
  }
  const hi = Math.max(lastLab, oldLast);
  const ok = edit(() => {
    if (moveStart) remix.musicStartSec = ms;
    for (const tk of [...remix.tempoTrackers]) if (!tk.isImmutable && tk.beat > lo - 1e-6 && tk.beat < hi + 1e-6) remix.removeTempo(tk.beat);
    for (const c of plan) {
      remix.setTempo(c.beat, c.bpm, { width: 0, swingRatio: c.sw, swingDivision: c.sd });
      const tk = remix.tempoTrackers.find((x) => Math.abs(x.beat - c.beat) < 1e-6);
      if (tk && !tk.isImmutable && c.beat > 1e-6) { tk.auto = true; tk.songSec = c.songSec; }
    }
  });
  if (!ok) return false;
  setStatus(t('タップに合わせて、{b} 拍目から後ろにテンポの変更を {n} 個置きました', { b: fmtBeatNum(Math.max(0, lo)), n: plan.length })
    + (moveStart && Math.abs(ms - ms0) > 1e-6 ? t('（最初の拍に合わせて、音楽の開始位置も動かしました）') : ''));
  return true;
}
const tap = { times: [], src: null, from: 'menu', bpm: null };
function openTapTempo(from) {
  tap.from = from;
  tap.times = [];
  updateTap();
  $('tapPlay').disabled = !musicBuf;
  $('tapPlay').textContent = t('▶ 曲を流す');
  $('tapInfo').textContent = musicBuf
    ? t('曲を流して、拍に合わせて下の大きなボタンをタップしてください。8 回以上タップすると正確になります。')
    : t('曲がまだありません。手で拍を取りながら、下の大きなボタンをタップしてください。');
  $('tapTempoModal').hidden = false;
}
function stopTapMusic() {
  try { tap.src?.stop(); } catch (_) { /* 済み */ }
  tap.src = null;
  $('tapPlay').textContent = t('▶ 曲を流す');
}
function registerTap() {
  const now = performance.now();
  if (tap.times.length && now - tap.times[tap.times.length - 1] > 2500) tap.times = [];
  tap.times.push(now);
  if (tap.times.length > 33) tap.times.shift();
  updateTap();
  const p = $('tapPad');
  p.classList.add('hit');
  setTimeout(() => p.classList.remove('hit'), 90);
}
function updateTap() {
  const ts = tap.times;
  $('tapCount').textContent = String(ts.length);
  tap.bpm = null;
  if (ts.length >= 2) {
    const avg = (ts[ts.length - 1] - ts[0]) / (ts.length - 1);
    tap.bpm = 60000 / avg;
  }
  $('tapBpm').textContent = tap.bpm ? tap.bpm.toFixed(1) : '--';
  $('tapUse').disabled = !(tap.bpm && ts.length >= 4);
}
$('tapPad').addEventListener('pointerdown', (e) => { e.preventDefault(); registerTap(); });
$('tapReset').addEventListener('click', () => { tap.times = []; updateTap(); });
$('tapPlay').addEventListener('click', () => {
  if (tap.src) { stopTapMusic(); return; }
  if (!musicBuf) return;
  engine.unlock();
  const ctx = engine.context;
  const s = ctx.createBufferSource();
  s.buffer = musicBuf;
  s.connect(ctx.destination);
  s.onended = () => { if (tap.src === s) stopTapMusic(); };
  s.start();
  tap.src = s;
  $('tapPlay').textContent = t('■ 止める');
});
$('tapUse').addEventListener('click', () => {
  if (!tap.bpm) return;
  // タップには必ずずれがあるので、整数に丸める（細かい値は自分で入れられる）
  const v = Math.round(tap.bpm);
  stopTapMusic();
  $('tapTempoModal').hidden = true;
  if (tap.from === 'ask') { $('tempoAskInput').value = String(v); return; }
  if (guide.on && guide.step === 'tempo') { toast(t('測ったテンポは {b} です。下の段のテンポに入れてみよう', { b: v }), 4000, 'info'); return; }
  edit(() => remix.setTempo(0, v));
  setStatus(t('最初のテンポを {b} にしました', { b: v }));
});
$('tapClose').addEventListener('click', () => { stopTapMusic(); $('tapTempoModal').hidden = true; });
window.addEventListener('keydown', (e) => {
  if ($('tapTempoModal').hidden) return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) registerTap(); }
}, true);

// ---------------------------------------------------------------- チュートリアルの続き「実際にリミックスを作ってみよう！」
// 画面の上の案内バーで、1 つずつやってもらう（操作はふだんどおりできる）

const guide = { on: false, step: null, bpm: null, collapsed: false };
const GUIDE_NUM = { song: 1, tempo: 2, start: 3, startInfo: 3, cues: 4, end: 5, export: 6, done: 6 };
function coachButtons(list) {
  const box = $('coachBtns');
  box.textContent = '';
  for (const b of list) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `btn ${b.cls || ''}`;
    el.textContent = b.label;
    el.addEventListener('click', b.fn);
    box.appendChild(el);
  }
}
function guideRender() {
  if (!guide.on) return;
  const st = guide.step;
  $('coachBar').hidden = false;
  $('coachStep').textContent = GUIDE_NUM[st] ? `${GUIDE_NUM[st]} / 6` : t('チュートリアル');
  const closed = $('panel').classList.contains('collapsed');
  let title = '', text = '', btns = [];
  if (st === 'intro') {
    title = t('実際にリミックスを作ってみよう！');
    text = t('曲を選んで、テンポと曲の頭を合わせ、効果音を置いて、書き出すところまで一緒にやってみましょう。');
    btns = [{ label: t('やってみる'), cls: 'primary', fn: guideBegin }, { label: t('あとで'), fn: () => endGuide(false) }];
  } else if (st === 'song') {
    title = t('曲を選ぼう');
    text = musicBuf
      ? t('曲を読み込みました。テンポ（BPM）を教えてください。')
      : t('一覧から使う曲を選んでね。曲がないときは「＋ 曲を追加」で端末の曲を入れよう。');
    btns = [{ label: t('曲を選ぶ'), cls: musicBuf ? '' : 'primary', fn: openSongPicker }];
    if (musicBuf) btns.unshift({ label: t('テンポを入れる'), cls: 'primary', fn: () => askTempo(null) });
  } else if (st === 'tempo') {
    title = t('テンポを {b} にしよう', { b: guide.bpm });
    text = t('トラックの下の段（♩= の所）をタップして、テンポに {b} を入れて「決定」。このテンポにならないと次へ進めません。', { b: guide.bpm });
  } else if (st === 'start') {
    title = t('曲の頭を合わせよう');
    text = t('まず上の「Snap」を押して 1/32 にしよう（細かく動かせます）。▶ で聞きながら、上の赤い旗（音楽開始）を左右にドラッグして、曲の拍が目盛りの縦線と合うようにしよう。メトロノーム（振り子のボタン）をオンにすると合わせやすいよ。合ったら「拍と合った」を押してね。');
    btns = [{ label: t('拍と合った'), cls: 'primary', fn: () => { if (mode === 'playing') stopPlayback(); guideGo('startInfo'); } }];
  } else if (st === 'startInfo') {
    title = t('ばっちり！');
    text = t('じつは、メニューの「音楽の開始位置」→「曲の始まりを 0 拍目に合わせる」で、自動で合わせることもできます。ただ、弱起（アウフタクト）で始まる曲はずれるので、そのときは今みたいに手で合わせよう。');
    btns = [{ label: t('次へ'), cls: 'primary', fn: () => guideGo('cues') }];
  } else if (st === 'cues') {
    title = t('効果音を置いてみよう');
    text = guide.placed
      ? t('いいね！▶ で聞きながら、好きなだけ置こう。できたら「リミックス完成！」を押してね。')
      : t('下の一覧でミニゲームを選び、パターンの名前を押してから、トラックの空いている所をタップ。') + (closed ? t('一覧が閉じているときは、左下の「ゲームを選ぶ」で開けます。') : '');
    btns = [{ label: t('リミックス完成！'), cls: 'finish', fn: () => guideGo('end') }];
  } else if (st === 'end') {
    title = t('終わりの印を置こう');
    text = t('「特殊」タブ →「終わり・字幕・画像など」→「End Remix」を選んで、曲を終わらせたい所に置こう。そこで再生が止まります。');
    btns = [{ label: t('戻る'), fn: () => guideGo('cues') }];
  } else if (st === 'export') {
    title = t('書き出してみよう');
    text = t('左上のメニュー（☰）→「音声のみ書き出す」で、曲として保存できます。');
  } else if (st === 'done') {
    title = t('リミックス完成！おつかれさま！');
    text = t('保存ボタンで .rhref に保存すれば、続きを編集したり RHRE fresh で開いたりできます。これで基本操作はおしまいです。');
    btns = [{ label: t('おわる'), cls: 'primary', fn: () => endGuide(true) }];
  }
  $('coachTitle').textContent = title;
  $('coachText').textContent = text;
  // 説明は閉じられる（閉じたら「説明を表示」）
  $('coachText').hidden = guide.collapsed;
  $('coachToggle').textContent = guide.collapsed ? t('説明を表示') : t('説明を閉じる');
  coachButtons(btns);
  positionCoachRing();
  updateCtxbar(); // チュートリアル中は編集バーを出さない
}
function guideGo(step) {
  guide.step = step;
  if (step === 'cues' && view.snap !== 0.5) { setSnap(0.5); toast(t('置きやすいように、Snap を 1/2 にしました'), 2500, 'info'); }
  if (step === 'cues') guide.placed = remix?.entities.some((e) => e.o && !e.game?.id?.startsWith('special') && e.type !== 'playalongEntity' && e.type !== DISPLAY_TYPE);
  guideRender();
  if (step === 'start') setStatus(t('赤い旗を動かして、曲の頭を合わせよう'));
  if (step === 'tempo') setTimeout(guideCheck, 0); // もともと同じテンポなら、そのまま次へ
}
// 照らす所（案内バーの説明と同じ所）
function guideTarget() {
  const st = guide.step;
  if (st === 'tempo') return viewPart('tempo');
  if (st === 'start') return viewPart('flags');
  if (st === 'cues' && !guide.placed) return panelOpen() ? visibleRect($('panel')) : visibleRect($('panelToggle'));
  if (st === 'end') return panelOpen() ? visibleRect($('tabsRow')) : visibleRect($('panelToggle'));
  if (st === 'export') return $('menuModal').hidden ? visibleRect($('menuBtn')) : visibleRect(document.querySelector('#menuModal [data-act="export"]'));
  return null;
}
let ringKey = '';
function positionCoachRing() {
  const ring = $('coachRing');
  const r = guide.on && !presenting ? guideTarget() : null;
  if (!r) { if (!ring.hidden) ring.hidden = true; ringKey = ''; return; }
  const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
  if (key === ringKey && !ring.hidden) return;
  ringKey = key;
  ring.hidden = false;
  Object.assign(ring.style, { left: `${Math.round(r.left - 3)}px`, top: `${Math.round(r.top - 3)}px`, width: `${Math.round(r.width + 6)}px`, height: `${Math.round(r.height + 6)}px` });
}
// 編集のたびに、その段のことができたか確かめる
function guideCheck() {
  if (!guide.on || !remix) return;
  if (guide.step === 'tempo' && guide.bpm && Math.abs(remix.tempo.tempoAt(0) - guide.bpm) < 0.005) { guideGo('start'); toast(t('テンポが合いました！'), 2000, 'info'); return; }
  if (guide.step === 'cues' && !guide.placed && remix.entities.some((e) => e.o && !e.game?.id?.startsWith('special') && e.type !== 'playalongEntity' && e.type !== DISPLAY_TYPE)) { guide.placed = true; guideRender(); return; }
  if (guide.step === 'end' && remix.hasEndEntity) { guideGo('export'); return; }
}
function guideOnExport() { if (guide.on && guide.step === 'export') guideGo('done'); }
function startGuideIntro() {
  guide.on = true;
  guideGo('intro');
}
function startGuide() {
  if (tour.on) endTour(false);
  guide.on = true;
  guideBegin();
}
async function guideBegin() {
  const go = async () => {
    if (presenting) stopPresentation();
    if (playMode) setPlayMode(false);
    await newRemix();
    guide.on = true;
    guide.bpm = null;
    guideGo('song');
    openSongPicker();
  };
  const hasWork = remix && remix.entities.some((e) => e.type !== 'endEntity');
  if (hasWork) confirmBox(t('リミックスを作ってみる'), t('新しいリミックスで始めます。今のリミックスは閉じます。残したいときは、先に保存ボタンで保存してください。'), t('始める'), go);
  else go();
}
function endGuide(finished) {
  guide.on = false;
  guide.step = null;
  $('coachBar').hidden = true;
  $('coachRing').hidden = true;
  updateCtxbar();
  if (!finished) setStatus(t('メニューの「リミックスを作ってみる」から、いつでもまた始められます'));
}
$('coachX').addEventListener('click', () => endGuide(false));
$('coachToggle').addEventListener('click', () => { guide.collapsed = !guide.collapsed; guideRender(); });
window.addEventListener('resize', () => { if (guide.on) requestAnimationFrame(positionCoachRing); });

// ---------------------------------------------------------------- 隠しスイッチ：自分のアクセスを数えない
// 右下のバージョン表示を続けて 7 回タップすると、この端末（このアプリ）からのアクセスを GoatCounter で数えなくする。
// GoatCounter は保存された印 skipgc が 't' のときに数えない（#toggle-goatcounter と同じ印）
{
  let taps = 0, last = 0;
  $('version').addEventListener('click', () => {
    const now = performance.now();
    taps = now - last < 700 ? taps + 1 : 1;
    last = now;
    if (taps < 7) return;
    taps = 0;
    try {
      const off = localStorage.getItem('skipgc') === 't';
      if (off) localStorage.removeItem('skipgc'); else localStorage.setItem('skipgc', 't');
      toast(off ? t('この端末のアクセスを、また数えるようにしました') : t('この端末のアクセスを数えないようにしました'), 3000, 'info');
    } catch (_) {
      toast(t('この端末では切り替えられませんでした'), 2500);
    }
  });
}

// ---------------------------------------------------------------- ウィンドウの閉じるボタン
// 「閉じる」「やめる」のボタンは、ウィンドウの左上の × にまとめる（押すと、もとのボタンと同じ動き）
{
  const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const CLOSERS = {
    menuModal: '[data-act="close"]', markerModal: '#markerCancel', textModal: '#textCancel', saveNameModal: '#saveNameCancel',
    tracksModal: '#tracksCancel', patternModal: '#patternCancel', iconModal: '#iconCancel', displayModal: '#dispClose', tempoMultiModal: '#tmCancel', musicModal: '#musicCancel', confirmModal: '#confirmCancel', exportModal: '#exportClose',
    saveModal: '#saveClose', settingsModal: '#settingsClose', helpModal: '#helpClose', videoModal: '#videoClose', videoOptModal: '#voClose', newsModal: '#newsClose',
    songModal: '#songCancel', roomModal: '#roomClose', imgOkModal: '#imgOkClose', prevModal: '#prevClose', tempoAskModal: '#tempoAskSkip', tapTempoModal: '#tapClose', errModal: '#errOk', keysModal: '#keysOk', editKeysModal: '#editKeysClose',
  };
  for (const [mid, sel] of Object.entries(CLOSERS)) {
    const card = $(mid)?.querySelector('.card');
    const closer = card?.querySelector(sel);
    if (!card || !closer) continue;
    const x = document.createElement('button');
    x.className = 'card-x';
    x.type = 'button';
    x.title = t('閉じる');
    x.setAttribute('aria-label', t('閉じる'));
    x.innerHTML = X_SVG;
    x.addEventListener('click', () => closer.click());
    card.prepend(x);
    card.classList.add('has-x');
    if (!card.querySelector('h2')) card.classList.add('no-title');
    closer.hidden = true;
    // 閉じるボタンしかない段は、段ごと隠す（あとで出てくるボタン＝WAVを保存 などがある段は残す）
    const row = closer.parentElement;
    if (row?.classList.contains('row') && ![...row.children].some((c) => c !== closer)) row.hidden = true;
  }
}

// ---------------------------------------------------------------- キーボードが出ているときのウィンドウ
// iPhone などでは、キーボードが出ても画面の大きさは変わらず、ウィンドウの下のほう（決定のボタン）がキーボードに隠れる。
// 数字のキーボードには「完了」も無いので、決定も、キーボードを閉じることもできなくなっていた。
// ・キーボードが出ている間は、ウィンドウを見えている所（visualViewport）に収め、入力欄と決定のボタンが見えるようにスクロールする
// ・ウィンドウの何もない所や外をタップすると、キーボードを閉じる。ボタンを押したときも閉じる（iPhone はボタンを押しても閉じないため）
// ・数字の欄で Enter（改行・完了のキー）を押すと、決定のボタンを押したのと同じ
{
  const TYPING = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]), textarea';
  const typingEl = () => {
    const a = document.activeElement;
    return a?.matches?.(TYPING) ? a : null;
  };
  const shown = (el) => el.getClientRects().length > 0;
  let fitted = null; // 見えている所に収めているウィンドウ（.modal）
  // ページを回しているとき（js/orient.js）は、キーボードは横向きの左か右に出る。見えている所は __land.viewRect で横向きの位置にする
  const keyboardUp = () => {
    const vv = window.visualViewport;
    if (!vv) return false;
    if (window.__land?.rot) return vv.height < document.documentElement.clientHeight - 80;
    const full = Math.max(window.innerHeight, document.documentElement.clientHeight);
    return vv.height < full - 80;
  };
  const release = () => {
    if (!fitted) return;
    fitted.classList.remove('kb-up');
    fitted.style.top = fitted.style.height = fitted.style.bottom = '';
    fitted.style.left = fitted.style.width = fitted.style.right = '';
    fitted = null;
  };
  // 入力欄の上と、決定のボタンの下の両方が見えるように、ウィンドウの中をスクロールする（両方は入らないときは入力欄を優先）
  const reveal = (m, input) => {
    const card = input.closest('.card') || m.querySelector('.card');
    if (!card || card.scrollHeight <= card.clientHeight + 1) return;
    const cr = card.getBoundingClientRect();
    const at = (y) => y - cr.top + card.scrollTop; // ウィンドウの中での高さ
    const inTop = at(input.getBoundingClientRect().top) - 8;
    const ok = [...card.querySelectorAll('.btn.primary')].filter(shown).pop();
    const want = ok ? at(ok.getBoundingClientRect().bottom) + 8 - card.clientHeight : inTop;
    card.scrollTop = Math.max(0, Math.min(want, inTop));
  };
  const fit = (moved) => {
    const input = typingEl();
    const m = input?.closest('.modal') || fitted;
    if (!m || m.hidden || !keyboardUp()) { release(); return; }
    if (fitted !== m) release();
    fitted = m;
    const vv = window.visualViewport;
    m.classList.add('kb-up');
    const lr = window.__land?.rot ? window.__land.viewRect() : null;
    if (lr) {
      Object.assign(m.style, { left: `${Math.round(lr.left)}px`, width: `${Math.round(lr.width)}px`, right: 'auto',
        top: `${Math.round(lr.top)}px`, height: `${Math.round(lr.height)}px`, bottom: 'auto' });
    } else {
      m.style.top = `${Math.round(vv.offsetTop)}px`;
      m.style.height = `${Math.round(vv.height)}px`;
      m.style.bottom = 'auto';
    }
    if (moved && input && m.contains(input)) reveal(m, input);
  };
  window.visualViewport?.addEventListener('resize', () => fit(true));
  window.visualViewport?.addEventListener('scroll', () => fit(false));
  document.addEventListener('focusin', () => fit(true));
  document.addEventListener('focusout', () => setTimeout(() => fit(false), 0));
  // 何もない所をタップしたらキーボードを閉じる（ボタン・入力欄・選ぶ欄などは除く）
  document.addEventListener('pointerdown', (e) => {
    const input = typingEl();
    if (!input || !input.closest('.modal')) return;
    if (e.target.closest?.('input, textarea, select, button, label, a, [contenteditable]')) return;
    input.blur();
  }, true);
  // ボタンを押したらキーボードを閉じる（押したあとにウィンドウが動いて押し損ねないよう、押し終わった click で）
  document.addEventListener('click', (e) => {
    const input = typingEl();
    if (!input || !input.closest('.modal')) return;
    if (e.target.closest?.('button')?.closest('.modal')) input.blur();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented) return;
    const input = e.target;
    if (!input?.matches?.('input[type=number]')) return;
    const card = input.closest('.modal')?.querySelector('.card');
    if (!card) return;
    const ok = [...card.querySelectorAll('.btn.primary')].filter((b) => shown(b) && !b.disabled);
    e.preventDefault();
    input.blur();
    if (ok.length === 1) ok[0].click();
  });
}

// ---- 編集画面の入力欄（チャット・ミニゲームの検索）がキーボードの下に隠れないように（v1.41.0、v1.41.1 で直し）
// iPhone は、入力欄を押すとページを上に動かしてキーボードの上に見せてくれるが、キーボードが閉じかけているときに押すと
// （閉じてすぐ押し直したときなど）、ページを元の位置に戻してしまい、入力欄が隠れたままになる。scrollTo・scrollIntoView も効かない。
// 隠れている分だけ、アプリの画面（#app）を上にずらして、いつもと同じ見た目にする。iPhone が動かしたときは 0（何もしない）。
// キーボードが出ているのに、visualViewport が全体のままか、キーボードの上の ✓ の帯の分（48px くらい）しか減らないこともよくある
// （そのときは iPhone もその分しか動かさない）。キーボードにしては小さすぎる減り方は信じないで、いちばん高いキーボードとみて決める。
// ページを回しているとき（js/orient.js）は、縦向きの入力欄（#kbPanel）がするので、ここでは何もしない
// iPad は画面が広いので、画面は上げない（v1.42.0。本人「iPad ではキーボード打つ時画面上げなくていいよ」）。チャットの箱だけを、キーボードの上に動かす。
// iPad が自分で画面を上げないように、入力欄を押したら preventScroll で選ぶ。ミニゲームの検索は iPad にまかせる
if (isTouch && window.visualViewport) {
  const vv = window.visualViewport;
  const app = $('app');
  const short = () => Math.min(screen.width, screen.height);
  const iphone = 'standalone' in navigator && short() < 600;
  const ipad = 'standalone' in navigator && short() >= 600;
  const moved = ipad ? $('roomChat') : app; // 動かすもの
  const KB_MIN = 120; // これより小さい減り方は、キーボードではない
  const KB_MAX = 262; // iPhone の横向きのキーボード（予測の帯と ✓ の帯も）は、高くてもこのくらい
  const isInput = (el) => !!el?.matches?.(ipad ? '#roomChatInput' : '#roomChatInput, #search');
  let shift = 0; // 今ずらしている量
  let since = 0; // 入力欄を押した時刻
  let lower = 0; // 下げてよくなった時刻（iPad）
  const fit = () => {
    const el = document.activeElement;
    let want = 0;
    if (!window.__land?.rot && isInput(el)) {
      const r = el.getBoundingClientRect();
      // 見えている所の上の端（getBoundingClientRect と同じ測り方で）。iPhone では pageTop が遅れて前の値のまま（マイナス）になることがある
      const top = Math.max(0, vv.pageTop - window.scrollY);
      const full = document.documentElement.clientHeight;
      let h = vv.height;
      if (iphone && full - h < KB_MIN) {
        if (Date.now() - since < 400 && !shift) return; // まだキーボードが出てくる途中
        // ページの上の端は、ホーム画面のアプリでは画面の上の端、Safari ではアドレスの帯の下
        h = Math.min(h, short() - KB_MAX - (navigator.standalone ? 0 : Math.max(0, short() - full)));
      }
      const over = r.bottom + shift - (top + h); // ずらす前の、隠れている分
      if (over > 0) want = Math.max(0, Math.round(Math.min(over + (ipad ? 6 : 14), r.top + shift - top - 4)));
    }
    // iPad：文字を決めたときなどに、キーボードの帯が一瞬だけ消えてまた出ることがある。そのすきに箱を下げると、iPad が画面を上げてしまうので、
    // 下げるのは 0.4 秒続いてから
    if (ipad && want < shift) {
      if (!lower) { lower = Date.now(); setTimeout(fit, 420); }
      if (Date.now() - lower < 400) return;
    }
    lower = 0;
    if (want === shift) return;
    shift = want;
    moved.style.transform = want ? `translateY(${-want}px)` : '';
    // iPad：高くしてあるチャットは、編集画面の上の端からはみ出さない高さにする（上の ≫ のボタンの下まで）
    if (ipad) {
      moved.style.maxHeight = want ? `${Math.max(84, moved.parentElement.clientHeight - want - 56)}px` : '';
      $('roomChatLog').scrollTop = $('roomChatLog').scrollHeight;
    }
  };
  if (ipad) {
    const inp = $('roomChatInput');
    let tap = null;
    inp.addEventListener('touchstart', (e) => { const p = e.touches[0]; tap = e.touches.length === 1 && document.activeElement !== inp ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
    inp.addEventListener('touchend', (e) => {
      const p = e.changedTouches[0];
      if (!tap || !p || Math.hypot(p.clientX - tap.x, p.clientY - tap.y) > 10) return;
      tap = null;
      e.preventDefault();
      inp.focus({ preventScroll: true });
    }, { passive: false });
  }
  for (const ty of ['resize', 'scroll']) {
    vv.addEventListener(ty, fit);
    window.addEventListener(ty, fit);
  }
  // 知らせが来ないことがあるので、打っている間はときどき自分で見る（ほかのアプリから戻ってきたときも）
  let watch = 0;
  document.addEventListener('focusin', (e) => {
    clearInterval(watch);
    if (!isInput(e.target)) return;
    since = Date.now();
    watch = setInterval(fit, 250);
  });
  document.addEventListener('focusout', () => { clearInterval(watch); setTimeout(fit, 0); });
}

// ---------------------------------------------------------------- 設定（言語・再生速度・テーマ・画面の言語）

// ---- テーマ：色の組をいろいろ用意。カスタムは 背景・線・アクセント を自分で選べる
const THEME_PRESETS = [
  { id: 'dark', name: 'ダーク', bg: '#242424', grid: '#9cc7ee', accent: '#5fd3ff', builtin: true },
  { id: 'black', name: 'ブラック', bg: '#000000', grid: '#7fb0de', accent: '#5fd3ff', builtin: true },
  { id: 'light', name: 'ライト', bg: '#eef1f5', grid: '#5d84ad', accent: '#1f8fc0', builtin: true },
  { id: 'navy', name: 'ネイビー', bg: '#15203a', grid: '#9cc0ff', accent: '#6fb4ff' },
  { id: 'ocean', name: 'オーシャン', bg: '#0f2a33', grid: '#86e3ee', accent: '#3fd0e0' },
  { id: 'forest', name: 'フォレスト', bg: '#13271b', grid: '#95dcaa', accent: '#5ed68a' },
  { id: 'purple', name: 'パープル', bg: '#1f1733', grid: '#c6b0ff', accent: '#b18cff' },
  { id: 'wine', name: 'ワイン', bg: '#2b151b', grid: '#f3a9b8', accent: '#ff7a9a' },
  { id: 'sunset', name: 'サンセット', bg: '#2c1b12', grid: '#ffc58f', accent: '#ffa04d' },
  { id: 'retro', name: 'レトロ', bg: '#0f2f17', grid: '#9bd37a', accent: '#b8e86a' },
  { id: 'sakura', name: 'さくら', bg: '#fff0f4', grid: '#d77d9b', accent: '#e0608a' },
  { id: 'mint', name: 'ミント', bg: '#ebf8f2', grid: '#4f9e80', accent: '#2fae84' },
  { id: 'lemon', name: 'レモン', bg: '#fffae3', grid: '#a8902b', accent: '#d8a800' },
  { id: 'lavender', name: 'ラベンダー', bg: '#f3effd', grid: '#8673c4', accent: '#7a5cd6' },
  { id: 'sky', name: 'そら', bg: '#eaf5ff', grid: '#4f86c0', accent: '#2f8fe0' },
];
const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k); };
const isLightHex = (h) => { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55; };
const THEME_VARS = ['--chrome', '--chrome-edge', '--btn', '--btn-hi', '--panel', '--panel-line', '--accent', '--on'];

function currentTheme() {
  if (settings.theme === 'custom') {
    const c = settings.customTheme || {};
    return { id: 'custom', bg: c.bg || '#242424', grid: c.grid || '#9cc7ee', accent: c.accent || '#5fd3ff' };
  }
  return THEME_PRESETS.find((p) => p.id === settings.theme) || THEME_PRESETS[0];
}

function applyThemeSettings() {
  const th = currentTheme();
  const rs = document.documentElement.style;
  if (th.builtin) {
    // もとからあるダーク・ブラック・ライトは、今までどおりの色
    applyTheme(th.id);
    document.documentElement.dataset.theme = th.id;
    for (const v of THEME_VARS) rs.removeProperty(v);
    document.body.style.background = '';
    $('editor').style.background = '';
  } else {
    const light = isLightHex(th.bg);
    const [r, g, b] = hexRgb(th.grid);
    applyTheme({
      bg: th.bg, grid: th.grid, gridRGB: `${r},${g},${b}`,
      beatNum: mixHex(th.grid, light ? '#000000' : '#ffffff', 0.15),
      timeSig: `rgba(${r}, ${g}, ${b}, ${light ? 0.45 : 0.7})`,
      tempoTri: '#2b34b8', tempoText: light ? '#2b34b8' : '#7c86ff',
    });
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    const ink = light ? '#000000' : '#ffffff';
    const vars = light
      ? { '--chrome': mixHex(th.bg, ink, 0.08), '--chrome-edge': mixHex(th.bg, ink, 0.2), '--btn': mixHex(th.bg, ink, 0.15), '--btn-hi': mixHex(th.bg, ink, 0.22), '--panel': mixHex(th.bg, '#ffffff', 0.55), '--panel-line': mixHex(th.bg, ink, 0.15), '--on': mixHex(th.accent, '#ffffff', 0.45) }
      : { '--chrome': mixHex(th.bg, ink, 0.14), '--chrome-edge': mixHex(th.bg, '#000000', 0.4), '--btn': mixHex(th.bg, ink, 0.22), '--btn-hi': mixHex(th.bg, ink, 0.3), '--panel': mixHex(th.bg, '#000000', 0.35), '--panel-line': mixHex(th.bg, ink, 0.22), '--on': mixHex(th.accent, th.bg, 0.45) };
    vars['--accent'] = th.accent;
    for (const [k, v] of Object.entries(vars)) rs.setProperty(k, v);
    document.body.style.background = vars['--panel'];
    $('editor').style.background = th.bg;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--chrome').trim() || '#3b3b3b';
  view.dirty = true;
}

// 画面の文字（設定の「フォント」。v1.18.0）。標準は index.html の --font-base（M PLUS Rounded 1c。中国語は台湾の字体、
// 韓国語はハングルの字体を足したもの）。ほかのフォントは、選んだときと設定の見本を出すときだけ Google Fonts から読む。
// 太さは 700 まで読む（800 の所は 700 で出る）。並びは本人が選んだ順
const FONT_CHOICES = [
  { id: '' },
  { id: 'biz-udp', family: 'BIZ UDPGothic', w: '400;700' },
  { id: 'noto-jp', family: 'Noto Sans JP', w: '500;700' },
  { id: 'mplus-1p', family: 'M PLUS 1p', w: '500;700' },
  { id: 'zen-kaku', family: 'Zen Kaku Gothic New', w: '500;700' },
  { id: 'plex-jp', family: 'IBM Plex Sans JP', w: '500;700' },
  { id: 'mplus-2', family: 'M PLUS 2', w: '500;700' },
];
const fontChoice = () => FONT_CHOICES.find((f) => f.family && f.id === settings.font) || null;
// 中国語の画面では、漢字が日本の字形にならないよう、英字・数字・記号だけを読む（漢字は台湾の字体のまま）
const FONT_LATIN = (() => { let s = ''; for (let c = 0x20; c < 0x7f; c++) s += String.fromCharCode(c); return `${s}×·…–—‘’“”←→`; })();
function fontCssUrl(list) {
  const fams = list.map((f) => `family=${f.family.replace(/ /g, '+')}:wght@${f.w}`).join('&');
  const latin = getLang() === 'zh-Hant' ? `&text=${encodeURIComponent(FONT_LATIN)}` : '';
  return `https://fonts.googleapis.com/css2?${fams}${latin}&display=swap`;
}
function setFontLink(id, href) {
  let el = document.getElementById(id);
  if (!href) { el?.remove(); return; }
  if (el?.getAttribute('href') === href) return;
  if (!el) { el = document.createElement('link'); el.id = id; el.rel = 'stylesheet'; document.head.appendChild(el); }
  el.href = href;
}
// 選んだフォントに無い字（ハングル・台湾の字体など）は、言語ごとの字体で出す
function fontStack(family) {
  const l = getLang();
  const rest = l === 'zh-Hant' ? '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei"'
    : l === 'ko' ? '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic"'
      : '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo"';
  return `"${family}", ${rest}, system-ui, sans-serif`;
}
function applyFont() {
  const c = fontChoice();
  const root = document.documentElement;
  setFontLink('fontCss', c ? fontCssUrl([c]) : null);
  if (c) root.style.setProperty('--font', fontStack(c.family)); else root.style.removeProperty('--font');
  setCanvasFont(getComputedStyle(root).getPropertyValue('--font').trim() || null);
  // キャンバスの文字は、フォントが届いたら描き直す
  if (c) document.fonts?.load(`700 16px "${c.family}"`, 'Karate Man 0123').then(() => { view.dirty = true; }, () => {});
  view.dirty = true;
}
// 設定画面のフォントの見本。ボタンごとにそのフォントで書く（押すとすぐ変わる）
function renderFontList() {
  setFontLink('fontPreviewCss', fontCssUrl(FONT_CHOICES.filter((f) => f.family)));
  const cur = fontChoice()?.id || '';
  const sample = `Karate Man  ${t('テンポ')} 120.0  ${t('設定')}`;
  $('fontList').innerHTML = FONT_CHOICES.map((f) => {
    const on = f.id === cur;
    const fam = f.family ? fontStack(f.family) : 'var(--font-base)';
    return `<button type="button" class="font-opt${on ? ' on' : ''}" data-font="${f.id}" aria-pressed="${on}" style="font-family:${esc(fam)}">`
      + `<span class="fo-name">${esc(f.family || t('標準'))}</span>`
      + `<span class="fo-line"><span class="fo-blk">Punch (Pot)</span><span class="fo-sample">${esc(sample)}</span></span></button>`;
  }).join('');
  $('fontNote').hidden = !['zh-Hant', 'ko'].includes(getLang());
}
$('fontList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-font]');
  if (!b) return;
  if (b.dataset.font) settings.font = b.dataset.font; else delete settings.font;
  saveSettings();
  applyFont();
  renderFontList();
});

// 設定画面のテーマの見本（押すとすぐ変わる）
function renderThemeGrid() {
  const grid = $('themeGrid');
  const cur = settings.theme || 'dark';
  const sw = (id, name, style) => `<button class="theme-sw${cur === id ? ' on' : ''}" data-theme="${id}" style="${style}" aria-pressed="${cur === id}"><span class="sw"></span><span class="nm">${esc(t(name))}</span></button>`;
  grid.innerHTML = THEME_PRESETS.map((p) => sw(p.id, p.name, `--sw-bg:${p.bg};--sw-grid:${p.grid};--sw-acc:${p.accent}`)).join('')
    + sw('custom', 'カスタム', 'background:none');
  const c = currentTheme();
  $('customColors').hidden = cur !== 'custom';
  $('ccBg').value = c.bg; $('ccGrid').value = c.grid; $('ccAccent').value = c.accent;
}
$('themeGrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme]');
  if (!b) return;
  if (b.dataset.theme === 'custom' && settings.theme !== 'custom') {
    // カスタムは、今のテーマの色から始める
    const c = currentTheme();
    settings.customTheme = { bg: c.bg, grid: c.grid, accent: c.accent };
  }
  settings.theme = b.dataset.theme;
  saveSettings();
  applySettings();
  renderThemeGrid();
});
for (const [id, key] of [['ccBg', 'bg'], ['ccGrid', 'grid'], ['ccAccent', 'accent']]) {
  $(id).addEventListener('input', () => {
    settings.customTheme = { ...(settings.customTheme || {}), [key]: $(id).value };
    settings.theme = 'custom';
    applyThemeSettings();
  });
  $(id).addEventListener('change', () => saveSettings());
}

// ---- 背景の画像（端末に保存。縦横比は変えない）
let bgUrl = null;
async function setBackgroundImage(bytes, type) {
  if (bgUrl) URL.revokeObjectURL(bgUrl);
  bgUrl = null;
  view.bgImage = null;
  if (bytes) {
    bgUrl = URL.createObjectURL(new Blob([bytes], { type: type || 'image/png' }));
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = bgUrl; });
    view.bgImage = { img, fit: settings.bgFit || 'cover', alpha: (Number(settings.bgAlpha) || 60) / 100 };
  }
  applyBackgroundOptions();
}
function applyBackgroundOptions() {
  const fit = settings.bgFit || 'cover';
  const alpha = (Number(settings.bgAlpha) || 60) / 100;
  if (view.bgImage) { view.bgImage.fit = fit; view.bgImage.alpha = alpha; view.bgImage.cacheKey = ''; }
  $('bgClear').disabled = !bgUrl;
  $('bgFit').value = fit;
  $('bgAlpha').value = String(Math.round(alpha * 100));
  $('bgAlphaVal').textContent = `${Math.round(alpha * 100)}%`;
  view.dirty = true;
}
$('paOffset').addEventListener('input', () => { settings.paOffset = Number($('paOffset').value); $('paOffsetVal').textContent = `${settings.paOffset}ms`; });
$('paOffset').addEventListener('change', () => saveSettings());
$('paTouchOffset').addEventListener('input', () => { settings.paTouchOffset = Number($('paTouchOffset').value); $('paTouchOffsetVal').textContent = `${settings.paTouchOffset}ms`; });
$('paTouchOffset').addEventListener('change', () => saveSettings());
// 音を聞いて合わせる（v1.28.0）：画面いっぱいのウィンドウで「1・2・3・4」を鳴らし、4 に合わせて押してもらって、ずれを測る（js/calib.js）
function startCalibration(kind) {
  engine.unlock(); // iPhone ではタップの中で音を有効にする（await より前）
  if (mode === 'playing') stopPlayback();
  const key = kind === 'touch' ? 'paTouchOffset' : 'paOffset';
  openCalibration({
    engine, kind, visualLag,
    onDone: (ms) => {
      settings[key] = ms;
      saveSettings();
      $(key).value = String(ms);
      $(`${key}Val`).textContent = `${ms}ms`;
    },
  });
}
$('paCalib').addEventListener('click', () => startCalibration('button'));
$('paTouchCalib').addEventListener('click', () => startCalibration('touch'));
$('bgPick').addEventListener('click', () => $('bgInput').click());
$('bgInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const bytes = await f.arrayBuffer();
    await setBackgroundImage(bytes, f.type);
    store.set('bgImage', { bytes, type: f.type });
    setStatus(t('背景の画像を設定しました'));
  } catch (_) { toast(t('この画像は読み込めませんでした'), 3000); }
});
$('bgClear').addEventListener('click', () => { setBackgroundImage(null); store.set('bgImage', null); setStatus(t('背景の画像を外しました')); });
$('bgFit').addEventListener('change', () => { settings.bgFit = $('bgFit').value; saveSettings(); applyBackgroundOptions(); });
$('bgAlpha').addEventListener('input', () => { settings.bgAlpha = Number($('bgAlpha').value); applyBackgroundOptions(); });
$('bgAlpha').addEventListener('change', () => saveSettings());
store.get('bgImage').then((rec) => { if (rec?.bytes) setBackgroundImage(rec.bytes, rec.type).catch(() => {}); else applyBackgroundOptions(); });

function applySettings() {
  player.speedSetting = Number(settings.speed) || 1;
  applyThemeSettings();
  setLang(uiLang());
  document.documentElement.lang = getLang();
  // 文字（設定の「フォント」）。キャンバスの文字も同じに
  applyFont();
  LABELS.music = t('音楽開始');
  LABELS.playback = t('再生開始');
  LABELS.volume = t('音量');
  LABELS.tempoHint = t('ここをタップでテンポ、拍子、音量を変更できます→');
  LABELS.noTexture = t('<画像なし>');
  applyStatic(document.body);
  if (chatPip) { applyStatic(chatPip.document.body); chatPip.document.documentElement.lang = getLang(); }
  for (const b of document.querySelectorAll('#tabs .tab')) b.textContent = t(b.dataset.ja);
  const sp = Number(settings.speed) || 1;
  $('speedVal').textContent = `${sp.toFixed(sp * 10 % 1 ? 2 : 1)}×`;
  $('speedThumb').style.left = `${((sp - SPEED_MIN) / (SPEED_MAX - SPEED_MIN)) * 100}%`;
  // つまみが右寄りのときは、数字を左に出して重ならないように
  const right = (sp - SPEED_MIN) / (SPEED_MAX - SPEED_MIN) > 0.62;
  $('speedVal').style.left = right ? '7px' : '';
  $('speedVal').style.right = right ? 'auto' : '';
  $('speedCtl').setAttribute('aria-valuenow', String(sp));
  view.dirty = true;
}
// 再生速度のつまみ：横にドラッグ（0.25〜2.0、1.0 の近くで止まる）、ダブルタップで 1.0
const SPEED_MIN = 0.25, SPEED_MAX = 2;
function setSpeed(v, commit) {
  let sp = clamp(Math.round(v * 20) / 20, SPEED_MIN, SPEED_MAX);
  if (Math.abs(sp - 1) < 0.051) sp = 1;
  settings.speed = sp;
  applySettings();
  updateTimebox(player.time || 0, remix ? remix.tempo.s2b(player.time || 0) : 0);
  if (commit) {
    saveSettings();
    if (mode === 'playing') startPlayback(player.time);
  }
}
{
  const ctl = $('speedCtl');
  const fromX = (clientX) => {
    const r = ctl.querySelector('.sp-track').getBoundingClientRect();
    return SPEED_MIN + clamp((clientX - r.left) / r.width, 0, 1) * (SPEED_MAX - SPEED_MIN);
  };
  let dragging = false, lastTap = 0;
  ctl.addEventListener('pointerdown', (e) => {
    const now = performance.now();
    if (now - lastTap < 320) { setSpeed(1, true); lastTap = 0; return; }
    lastTap = now;
    dragging = true;
    try { ctl.setPointerCapture(e.pointerId); } catch (_) { /* 無視 */ }
    setSpeed(fromX(e.clientX), false);
  });
  ctl.addEventListener('pointermove', (e) => { if (dragging) setSpeed(fromX(e.clientX), false); });
  const end = () => { if (!dragging) return; dragging = false; setSpeed(Number(settings.speed) || 1, true); };
  ctl.addEventListener('pointerup', end);
  ctl.addEventListener('pointercancel', end);
  ctl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setSpeed((Number(settings.speed) || 1) - 0.05, true); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setSpeed((Number(settings.speed) || 1) + 0.05, true); }
  });
}
$('uiLangSelect').addEventListener('change', async () => {
  const l = validLang($('uiLangSelect').value) || 'ja';
  await loadLang(l);
  settings.uiLang = l;
  saveSettings();
  refreshLanguage();
});
// 画面の言語を変えたあと、言葉を出し直す
function refreshLanguage() {
  applySettings();
  syncRoomPush();
  if (!$('settingsModal').hidden) renderFontList();
  if (!$('featureTip').hidden) showFeatureTip();
  renderGate();
  if (newsSince) $('newsText').textContent = t('アップデートしました！（v{v}）', { v: VERSION });
  // 部屋の帯（「部屋 … 人」）とチャット（「訳す」は画面の言語で変わる）も、新しい言語で描き直す（v1.43.0）
  if (room.client) {
    room.client.setLang(getLang()); // 部屋のほかの人に、画面の言語を伝える（チャットの翻訳）
    renderRoomUi();
    if (room.active) { renderRoomChat(); if (chatTrOn) chatTrQueueAll(); }
  }
  if (!remix) return;
  buildCustomGame();
  renderGrid();
  if (shownGame) showGameList(shownGame.id === CUSTOM_GAME_ID && customRegistry.game ? customRegistry.game : shownGame);
  else {
    $('listHead').textContent = t('パターン');
    $('list').innerHTML = `<div class="empty">${esc(t('ミニゲームを選ぶと、パターンが並びます。名前を押してからトラックの空いている所をタップすると置けます。スピーカーのボタンで試聴できます。'))}</div>`;
  }
  updateCtxbar();
  setStatus(summaryText());
}

// 「…」メニュー
$('moreMenu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]');
  if (!b || b.disabled) return;
  closeMore();
  if (b.dataset.m === 'copy') copySelection();
  else if (b.dataset.m === 'paste') startPaste();
  else if (b.dataset.m === 'split') splitSelection();
  else if (b.dataset.m === 'store') openPatternDialog(null);
  else if (b.dataset.m === 'ungroup') ungroupSelection();
});
document.addEventListener('pointerdown', (e) => { if (!$('moreMenu').hidden && !e.target.closest('#moreMenu, [data-c="more"]')) closeMore(); });

// ---------------------------------------------------------------- 新しい版の確認
// 新しい版の確認：起動時・画面に戻ったとき・開いている間は 1 分ごとに version.json を見て、
// 新しい版があれば「更新する」ボタンを出す（押すと URL を変えて読み直すので、古いページが残らない）。
// 「あとで」を押した版は、もっと新しい版が出るまで出さない
let updateShownFor = '';
let updateDismissed = '';
async function checkUpdate() {
  // 再生中は邪魔しない（止めたあとの確認で出す）
  if (location.protocol === 'file:' || document.hidden || mode === 'playing') return;
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { version } = await res.json();
    if (!version || version === VERSION || version === updateShownFor || version === updateDismissed) return;
    updateShownFor = version;
    $('updateText').textContent = t('新しい版（v{v}）があります', { v: version });
    $('updateBar').hidden = false;
    $('updateBtn').onclick = () => {
      if (mode === 'playing') stopPlayback();
      leavingOnPurpose = true; // 自動保存があるので、確かめずに読み込み直す
      location.replace(`${location.pathname}?u=${encodeURIComponent(version)}`);
    };
  } catch (_) { /* オフラインなど */ }
}
$('updateLater').addEventListener('click', () => { $('updateBar').hidden = true; updateDismissed = updateShownFor; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
setTimeout(checkUpdate, 1500);
setInterval(checkUpdate, 60000);

// ---------------------------------------------------------------- 更新内容
// アップデートのあとに開いたら「アップデートしました！」を 1 回だけ出す。初めて使う人には出さない
const cmpVer = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
};
// 前に見た版より新しい項目は色を変える（見出しの版を水色に）
function openNews(sinceVer) {
  const l = getLang();
  const list = $('newsList');
  list.replaceChildren();
  for (const item of CHANGELOG) {
    const h = document.createElement('h3');
    h.textContent = `v${item.v}`;
    if (sinceVer && cmpVer(item.v, sinceVer) > 0) h.className = 'news-new';
    const sm = document.createElement('small');
    sm.textContent = item.date;
    h.appendChild(sm);
    const ul = document.createElement('ul');
    for (const line of (item[l] || (l === 'ja' ? item.ja : item.en))) {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    }
    list.append(h, ul);
  }
  $('newsBar').hidden = true;
  $('newsModal').hidden = false;
  list.scrollTop = 0;
}
let newsSince = null;
{
  const NEWS_BASE = '1.7.7'; // 更新内容を始める前の版。それまで使っていた人は、これより新しい分を見る
  const seen = settings.seenVersion || (settings.uiLangChosen ? NEWS_BASE : VERSION);
  if (cmpVer(VERSION, seen) > 0 && CHANGELOG.some((c) => cmpVer(c.v, seen) > 0 && cmpVer(c.v, VERSION) <= 0)) newsSince = seen;
  if (settings.seenVersion !== VERSION) { settings.seenVersion = VERSION; saveSettings(); }
  if (newsSince) {
    setTimeout(() => {
      $('newsText').textContent = t('アップデートしました！（v{v}）', { v: VERSION });
      $('newsBar').hidden = false;
    }, 1200);
  }
}
$('newsBar').addEventListener('click', () => openNews(newsSince));
$('newsDismiss').addEventListener('click', (e) => { e.stopPropagation(); $('newsBar').hidden = true; });

// 横向きに回したのに、スマホの向き（左右どちらの横向きか）が分からないとき（iPhone のホーム画面のアプリ。js/orient.js）。
// 回したときに 8 秒だけ「上下を入れ替える」を出す。押すと逆に回し、その向きを覚える（もう 8 秒出しておく）
let flipTimer = 0;
function showFlipBar() {
  if (!window.__land?.rot || !window.__land.blind) return;
  $('flipBar').hidden = false;
  clearTimeout(flipTimer);
  flipTimer = setTimeout(() => { $('flipBar').hidden = true; }, 8000);
}
$('flipBtn').addEventListener('click', () => { window.__land?.flip(); showFlipBar(); });
$('flipDismiss').addEventListener('click', () => { clearTimeout(flipTimer); $('flipBar').hidden = true; });
window.addEventListener('land-blind', showFlipBar);
window.addEventListener('resize', () => { if (!window.__land?.rot && !$('flipBar').hidden) { clearTimeout(flipTimer); $('flipBar').hidden = true; } });
showFlipBar();
$('newsClose').addEventListener('click', () => { $('newsModal').hidden = true; });

// 作者からのお知らせ（v1.27.3）。サイトの notice.json を、開いたとき（と、10 分以上たって戻ってきたとき）に読む。
// アプリを更新しなくても、notice.json を書き換えるだけで出し替えられる（消すときは notice.json を消すか、id を空に）。
// { id: 'お知らせごとの名前', event: true なら「参加する」のボタンを付ける, until: '…まで出す（ISO の時刻。無ければずっと）', ja: '…', en: '…', 'zh-Hant'・ko・es・fr・de: '…'（無ければ英語） }
// ✕ で閉じたお知らせ（id）は、その端末ではもう出さない（rhre-notice-seen）
const NOTICE_SEEN_KEY = 'rhre-notice-seen';
let noticeCheckedAt = 0;
async function checkNotice() {
  noticeCheckedAt = Date.now();
  try {
    // ?t= を付けて、サービスワーカー・ブラウザに取ってある古いものを使わせない
    const res = await fetch(`notice.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) { $('noticeBar').hidden = true; return; }
    const n = await res.json();
    const id = n && typeof n.id === 'string' ? n.id.slice(0, 80) : '';
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(NOTICE_SEEN_KEY) || '[]'); } catch (_) { /* 読めなければ空 */ }
    const l = getLang();
    const text = id ? (n[l] || (l === 'ja' ? n.ja : n.en) || n.en || n.ja) : '';
    if (!id || typeof text !== 'string' || !text.trim() || (n.until && Date.now() > Date.parse(n.until)) || (Array.isArray(seen) && seen.includes(id))) {
      $('noticeBar').hidden = true;
      return;
    }
    $('noticeText').textContent = text.trim().slice(0, 400);
    $('noticeBar').dataset.id = id;
    $('noticeJoin').hidden = n.event !== true; // イベントのお知らせには「参加する」を付ける
    $('noticeBar').hidden = false;
  } catch (_) { /* 読めなくてもアプリは使える */ }
}
setTimeout(checkNotice, 1500);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - noticeCheckedAt > 10 * 60_000) checkNotice(); });
$('noticeJoin').addEventListener('click', () => { if (room.client) return; openRoomModal(); room.goLobby = true; });
$('noticeDismiss').addEventListener('click', () => {
  const id = $('noticeBar').dataset.id || '';
  $('noticeBar').hidden = true;
  if (!id) return;
  try {
    let seen = JSON.parse(localStorage.getItem(NOTICE_SEEN_KEY) || '[]');
    if (!Array.isArray(seen)) seen = [];
    localStorage.setItem(NOTICE_SEEN_KEY, JSON.stringify([...seen.filter((x) => x !== id), id].slice(-20)));
  } catch (_) { /* 保存できない環境 */ }
});

// ---------------------------------------------------------------- 起動

buildTabs();
updateButtons();
document.fonts?.ready.then(() => { view.dirty = true; });
// あとから届いた文字（フォントの残りの字など）でも、キャンバスを描き直す
document.fonts?.addEventListener?.('loadingdone', () => { view.dirty = true; });
fetch(`data/games-${DEFAULT_DB_COMMIT}.json`).then((r) => r.json()).then((d) => { gamesIndex = d.games || []; renderGrid(); }).catch(() => {});
// ---------------------------------------------------------------- みんなで編集（メニューの「みんなで編集」。v1.15.0）
// 部屋のサーバー（server/room）を通して、ブロック・テンポなどの変更を部屋の全員に配る（js/room.js）。
// 曲は端末どうしで直接送る（js/songshare.js。サーバーは通らない）。再生開始の緑の旗は、それぞれの好きな所。
// 同じブロックを同時に変えたときは、サーバーにあとから届いたほうが勝つ。元に戻す・やり直すは自分の操作だけ。
// 入る前の自分のリミックスは、端末に取っておき（remixBeforeRoom）、抜けるときに戻すか選べる。
const ROOM_URL = (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('roomserver')) // 手元で試すとき
  || 'wss://rhre-web-room.pika1013.workers.dev/ws';

const room = {
  client: null,
  active: false, // 部屋のリミックスを編集している
  creating: false,
  code: '',
  you: null,
  members: [],
  pend: new Map(), // 送ったがまだ返ってこないブロック（番号 → 数）。その間にほかの人から届いた同じブロックの変更は入れない
  pendG: 0,
  parts: new Map(), // cid → { uids, g }
  deferredG: null, // 再生中に届いたテンポなどの変更（止めたら入れる）
  gTimer: 0, // 部屋の設定を比べ直すのを待つタイマー（roomAskG）
  kicked: [], // 外した人（管理者だけに届く。{ k, nick, at }）
  snaps: null, // 巻き戻せる中身の一覧（管理者が「部屋を巻き戻す」を押したとき。{ list, now }）
  queue: Promise.resolve(),
  state: null, // 届きかけの部屋のリミックス
  lastSel: '',
  selAt: 0,
  pbSent: null, // 再生バー：最後に知らせた自分の再生 { s, r, at, sent }（止まっているときは null）
  tries: 0,
  reconnecting: false,
  // 曲（第 2 段階）：部屋の曲の情報・受け取りの様子・送る部品
  song: null, // { hash, name, ext, size, by }
  get: { busy: false, pct: 0, phase: '', failed: false, tried: new Set(), wait: new Map() },
  share: null,
  sentHave: '',
  chat: [], // チャット（部屋の中だけ。抜けたら消す）
  unread: 0, // チャットを畳んでいる間に届いたメッセージの数
  shareAsked: false,
  uiAt: 0,
  // 第 3 段階：公開の部屋・入りたい人・みんなで再生
  info: { public: false, num: 0, locked: false, title: '', free: false, lockStart: false, noAskTracks: false, snd: false },
  asks: [], // 部屋を作った人だけができることのお願い（部屋を作った人の画面に出す）[{ id, nick, kind, at }]
  grants: {}, // 許可されたこと（種類 → 期限）
  pendingRun: null, // 許可されたら続ける操作 { kind, go, gesture }
  allowLoad: 0, // この時刻までは、部屋にいてもファイルを開ける（許可された・部屋を作った人）
  titleDraft: null, // 部屋の名前の欄に入れかけの文字（画面を描き直しても消えないように）
  titleFocus: false,
  isPublic: false,
  waiting: false, // 公開の部屋で、部屋を作った人の返事を待っている
  waitTimer: 0,
  knocks: [], // 入りたい人 [{ id, nick, at }]（部屋を作った人だけ）
  admitNoticed: false,
  together: false, // みんなで再生している
  iconsAt: 0,
  iconsSig: '',
  lobby: null, // 開いている公開の部屋の一覧（null＝一覧を見ていない）
  // 部屋の画像（v1.30.0）：画像のブロック・ゲームの表示の画像を、端末どうしで直接送る
  // イベント：参加者が 1 人ずつ作り、最後に主催者がみんなに流して評価する（server/room の event.js）
  ev: null, // { phase: wait・make・judge・end, min, end, show, me, people: [{ pk, nick, on, n, at, rank, text }] }
  evView: '', // 今画面に出している作品（pk。空は土台）
  evWant: '', // 主催者が見たい作品（つなぎ直したときに、もう一度頼む）
  evMin: 60, // 主催者が選んだ時間（分）
  evNoticed: false, // 参加する前の説明を見た
  evWarned: 0, // 残り時間を知らせた（分）
  evOwned: false, // 自分の作品（主催者は土台）を出したことがある
  other: false, // ほかの人の作品を出している（自分の自動保存に書かない）
  imgs: [], // 部屋の画像の一覧 [{ k: ブロックが使う名前, c: 中身の目印, size, by: 載せた人, nick, ok: 許可されている }]
  imgNo: new Set(), // 管理者が拒否した画像の中身の目印
  imgSent: new Set(), // 部屋に載せたが、まだ一覧に入っていない画像（k）
  imgMine: new Map(), // 自分が載せた許可待ち（k → c）。許可・拒否されたら知らせる
  imgByC: new Map(), // 中身の目印 → 画像のバイト（自分の画像・届いた画像・管理者が見る許可待ち）
  imgTried: new Map(), // 中身の目印 → 頼んで届かなかった人の番号
  imgFetching: new Set(), // 受け取っている途中の中身の目印
  imgJobs: 0, // 受け取りの数（同時に IMG_JOBS まで）
  imgTimer: 0,
  prev: new Map(), // 管理者：許可待ちの画像の見本（k → { url } か { failed: true }）
  imgAnswered: new Set(), // 管理者：許可・拒否を押して、返事を待っている許可待ち（k）
  imgBig: new Set(), // 管理者：確認のウィンドウで大きく見ている画像（k）
  // 部屋のカスタム効果音（v1.54.0）：置いたカスタム効果音のブロックの音を、画像と同じく端末どうしで直接送る。
  // 中身（音・名前など）は imgByC に一緒に入れ、受け渡しも画像と同じ道を使う。prev・imgAnswered は「s:」を付けた k
  snds: [], // [{ k: ブロックの datamodel, c, size, by, nick, ok, snd: true }]
  sndNo: new Set(), // 管理者が拒否した効果音の中身の目印
  sndSent: new Set(), // 部屋に載せたが、まだ一覧に入っていない効果音（k）
  sndMine: new Map(), // 自分が載せた許可待ち（k → c）
  sndToast: false, // 受け取ったことを知らせた
  // フォルダごと送る（v1.55.0）：フォルダは「目次」（k：pack:ゲームの ID）と、4MB くらいずつの「包み」（pack:ゲームの ID#番号）に分ける
  sndIdx: new Map(), // 届いた目次（ゲームの ID → { c, head, icon, ok, want：受け取る包みの番号 }）
  myParts: new Map(), // 自分のフォルダの包み（中身の目印 → { gid, i, keys }。頼まれたら端末の保存から作り直す）
  sndDone: new Set(), // 入れた包みの中身の目印
  packBusy: false, // 包みを受け取っている途中（重くならないように、1 つずつ）
  packKeep: 0, // ほかの人に送るために持っている、届いた包みの大きさ
  packWarned: new Set(), // 大きすぎて送れないと知らせたフォルダ
};
const ROOM_HTTP = ROOM_URL.replace(/^ws/, 'http').replace(/\/ws$/, '');
const ROOM_MAX = 10;
const EVENT_MAX = 60; // イベント（サーバーと同じ）
const PUBLIC_NOTE = () => t('公開の部屋では、曲や画像を送るために相手の端末と直接つながります。そのため、相手にだいたいの地域や回線の会社が分かることがあります（名前や細かい住所は分かりません）。');
const ROOM_G_KEYS = ['tempoTrackers', 'musicVolumes', 'timeSignatures', 'musicStartSec', 'defaultTempo', 'trackCount'];
const roomG = (g) => ({ ...g, db: remix.db.commit, name: fileName });
const roomWho = (m) => m?.nick || t('名前なし');
const roomJobs = (fn) => { room.queue = room.queue.then(fn).catch((e) => console.error(e)); return room.queue; };

// 自分の編集の前後をくらべて、送る変更（fwd）と元に戻す変更（inv）を作る
function roomDiff(beforeStr, afterStr) {
  const a = JSON.parse(beforeStr), b = JSON.parse(afterStr);
  const strip = (e) => { const { _uid, ...rest } = e; return rest; };
  const A = new Map(a.entities.map((e) => [e._uid, e]));
  const B = new Map(b.entities.map((e) => [e._uid, e]));
  const fwd = [], inv = [];
  for (const [uid, e] of B) {
    const ne = strip(e);
    const o = A.get(uid);
    if (!o) { fwd.push({ k: 'put', uid, e: ne }); inv.push({ k: 'del', uid }); continue; }
    const oe = strip(o);
    if (JSON.stringify(oe) !== JSON.stringify(ne)) { fwd.push({ k: 'put', uid, e: ne }); inv.push({ k: 'put', uid, e: oe }); }
  }
  for (const [uid, e] of A) if (!B.has(uid)) { fwd.push({ k: 'del', uid }); inv.push({ k: 'put', uid, e: strip(e) }); }
  const G = (x) => Object.fromEntries(ROOM_G_KEYS.map((k) => [k, x[k]]));
  if (JSON.stringify(G(a)) !== JSON.stringify(G(b))) { fwd.push({ k: 'g', v: roomG(G(b)) }); inv.push({ k: 'g', v: roomG(G(a)) }); }
  return { fwd, inv };
}

function roomSend(ops) {
  if (!ops.length || !room.client) return;
  for (const part of room.client.sendOps(ops)) {
    const uids = part.ops.filter((o) => o.uid).map((o) => o.uid);
    const g = part.ops.some((o) => o.k === 'g');
    room.parts.set(part.cid, { uids, g });
    for (const u of uids) room.pend.set(u, (room.pend.get(u) || 0) + 1);
    if (g) room.pendG++;
  }
}

function roomAck(cid) {
  const p = room.parts.get(cid);
  if (!p) return;
  room.parts.delete(cid);
  for (const u of p.uids) { const n = (room.pend.get(u) || 1) - 1; if (n > 0) room.pend.set(u, n); else room.pend.delete(u); }
  if (p.g) room.pendG = Math.max(0, room.pendG - 1);
}

function roomLocalEdit(beforeStr) {
  const { fwd, inv } = roomDiff(beforeStr, remix.snapshot());
  if (!fwd.length) return;
  roomSend(fwd);
  undoStack.push({ room: true, fwd, inv });
  if (!room.ev) roomSendIcons();
  roomImgSoon(); // 画像を置いたら、部屋に載せる
}

function roomUndo(isRedo) {
  const from = isRedo ? redoStack : undoStack, to = isRedo ? undoStack : redoStack;
  const step = from.pop();
  if (!step?.room) return;
  to.push(step);
  let ops = isRedo ? step.fwd : step.inv;
  // 管理者が「音楽の開始位置は管理者だけ」にしているときは、音楽の開始位置は今のまま
  if (roomStartLocked()) ops = ops.map((op) => (op.k === 'g' && op.v ? { ...op, v: { ...op.v, musicStartSec: remix.musicStartSec } } : op));
  roomApplyNow(ops);
  roomSend(ops);
  view.selection.clear();
  afterEdit();
}

// 変更をこの端末のリミックスに入れる（ブロックの入れ物はそのまま使い、選んでいるものが外れないように）
function roomApplyNow(ops) {
  const byUid = new Map(remix.entities.map((e) => [e.uid, e]));
  const added = [];
  const changed = new Set(), removed = new Set(); // 再生中なら、このブロックの音だけ作り直す
  let lost = false;
  for (const op of ops) {
    if (op.k === 'put' && op.e) {
      const ne = remix.entFromJSON({ ...op.e, _uid: op.uid });
      const ex = byUid.get(op.uid);
      if (ex) { const { flashAt, leafFlash } = ex; Object.assign(ex, ne, { flashAt, leafFlash }); changed.add(ex); }
      else { remix.entities.push(ne); byUid.set(op.uid, ne); added.push(ne); changed.add(ne); }
    } else if (op.k === 'del') {
      const ex = byUid.get(op.uid);
      if (!ex) continue;
      remix.entities.splice(remix.entities.indexOf(ex), 1);
      byUid.delete(op.uid);
      changed.delete(ex);
      removed.add(ex);
      if (view.selection.has(ex)) { view.selection.delete(ex); lost = true; }
    } else if (op.k === 'g' && op.v) {
      if (mode === 'playing') room.deferredG = op.v; // 再生中にテンポが変わると再生位置がずれるので、止めてから
      else remix.setRoomGlobals(op.v);
    }
  }
  remix.rebuild();
  // 再生中：ほかの人が置いた・変えた・消したブロックの音を、再生に入れる・やめる（v1.25.0。今までは ▶ を押したときのままだった）
  const playingThis = () => mode === 'playing' && player.remix === remix;
  if (playingThis()) player.editEntities(changed, removed);
  // 新しく来たブロックの音を読んでおく。再生中にまだ読んでいなかった音は、読めたらもう一度入れ直す（読む前は鳴らせないため）
  const urls = [...new Set(added.filter((e) => e.o).flatMap((e) => remix.soundUrlsOf(e.o)))];
  const missing = urls.filter((u) => !engine.buffers.has(u));
  if (missing.length) {
    const r = remix;
    engine.loadSounds(missing, remix.db).then(() => {
      if (r !== remix || !playingThis()) return;
      const still = added.filter((e) => remix.entities.includes(e) && remix.soundUrlsOf(e.o).some((u) => missing.includes(u)));
      if (still.length) player.editEntities(new Set(still), new Set());
    }).catch(() => {});
  }
  return { lost };
}

// ほかの人の変更：まだ読んでいないゲームの定義を読んでから入れる
async function roomApplyRemote(ops) {
  // 自分が送って、まだ返ってきていないブロックの変更は入れない（自分の変更があとでサーバーに届いて勝つ）
  ops = ops.filter((op) => (op.k === 'g' ? !room.pendG : !(room.pend.get(op.uid) > 0)));
  if (!ops.length || !remix) return;
  const ids = ops.filter((o) => o.k === 'put' && o.e?.datamodel).map((o) => o.e.datamodel);
  if (ids.length) await remix.db.ensureAll(ids).catch(() => {});
  const { lost } = roomApplyNow(ops);
  // 動かしている途中のブロックを、ほかの人が消したとき
  if (lost && view.drag && view.drag.mode !== 'scroll') {
    view.drag = null;
    view.moveState = null;
    view.resizeState = null;
    toast(t('ほかの人がこのブロックを消しました'), 2500, 'info');
  }
  afterRemoteEdit();
  roomImgSoon(); // ほかの人が画像のブロックを置いたら、受け取る
}

// 公開の部屋：一覧に出す「使っているゲーム」（多い順に 4 つ）。部屋を作った人が、変わったときだけ（15 秒に 1 回まで）
function roomSendIcons() {
  if (!room.active || !room.info.public || !room.you?.host || !remix) return;
  const now = Date.now();
  if (now - room.iconsAt < 15000) { clearTimeout(room.iconsTimer); room.iconsTimer = setTimeout(roomSendIcons, 15000 - (now - room.iconsAt) + 50); return; }
  const count = new Map();
  for (const e of remix.entities) {
    const id = e.game?.id;
    if (!id || id.startsWith('special') || id.startsWith('custom') || id === DISPLAY_GAME_ID || e.game.isCustom) continue;
    count.set(id, (count.get(id) || 0) + 1);
  }
  const icons = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id);
  const sig = icons.join(',');
  if (sig === room.iconsSig) return;
  room.iconsSig = sig;
  room.iconsAt = now;
  room.client?.info(icons);
}

// ---- 部屋を作った人だけができること：ファイルを開く・サンプル・新規作成（部屋のリミックスが全員分入れ替わる）・部屋の曲を決める・トラックの数・上下反転。
// ほかの人が押すと、部屋を作った人に許可をお願いできる。許可されたら 2 分間できる（サーバーでも確かめる）
const ASK_LABEL = {
  open: 'ファイルを開く（部屋のリミックスが入れ替わります）',
  sample: 'サンプルを開く（部屋のリミックスが入れ替わります）',
  new: '新規作成（部屋のリミックスが空になります）',
  song: '自分の曲を部屋の曲にする',
  tracks: 'トラックの数を変える',
  flip: 'トラックの上下を反転',
};
const REPLACE_KINDS = ['open', 'sample', 'new'];
function roomNeedHost(kind, run, { gesture = false } = {}) {
  if (!room.active) { run(); return; }
  // イベント：自分の作品のトラックの数・上下は自由。リミックスや曲の入れ替えは、始まる前の主催者だけ
  if (room.ev) {
    if (evLocked()) { evLockedToast(); return; }
    if (!room.you?.host) { if (['tracks', 'flip'].includes(kind)) run(); else toast(t('イベントの間は、ほかのリミックスや曲に替えられません'), 3000, 'info'); return; }
  }
  // 部屋のリミックスが入れ替わるものは、一度確かめてから
  const go = () => {
    if (REPLACE_KINDS.includes(kind)) confirmBox(t('部屋のリミックスを入れ替える'), t('部屋のリミックスが、全員の分入れ替わります。よろしいですか？'), t('入れ替える'), run);
    else run();
  };
  if (room.you?.host) { go(); return; }
  // 管理者が「トラックの数のお願いを受けない」にしているとき（v1.51.0）：頼むこともできない
  if (kind === 'tracks' && room.info.noAskTracks) { toast(t('トラックの数は変えられません（管理者の設定）'), 3500, 'info'); return; }
  // 許可されていれば 1 回だけできる
  if ((room.grants[kind] || 0) > Date.now()) { delete room.grants[kind]; go(); return; }
  confirmBox(t('管理者の許可が要ります'), t('「{action}」は、管理者だけができます。管理者に許可をお願いしますか？', { action: t(ASK_LABEL[kind]) }), t('お願いする'), () => {
    room.pendingRun = { kind, go, gesture };
    room.client?.ask(kind);
    toast(t('管理者に許可をお願いしました'), 3000, 'info');
  });
}
// 部屋にいても、このあと 2 分はファイルを開ける（部屋を作った人・許可された人）
function roomAllowLoad() { room.allowLoad = Date.now() + 120000; }

// 開いたリミックスを、部屋のリミックスとして全員に送る（前の中身は消える）。曲が入っていれば、部屋の曲にする
function roomReplaceRemix() {
  room.client.unacked = [];
  room.pend.clear();
  room.parts.clear();
  room.pendG = 0;
  undoStack.length = 0;
  redoStack.length = 0;
  const ops = [{ k: 'g', v: roomG(remix.roomGlobals()) }, ...remix.entities.map((e) => ({ k: 'put', uid: e.uid, e: remix.entToJSON(e) }))];
  room.client.replace(ops);
  if (musicFile && !musicFile.fromRoom) roomShareSong(false);
  // 開いたリミックスのカスタム効果音・画像を部屋に載せる（v1.56.0 より前は、次に編集するまで載らなかった）
  roomImgSoon(500);
}

// ---- みんなで再生：部屋を作った人が押すと、サーバーの時計で 1.5 秒後に全員が同じ所から再生を始める
function roomPlayTogether() {
  if (!room.active || !room.you?.host || !remix || loading) return;
  engine.unlock(); // タップの中で音を有効に
  const beat = remix.playbackStart;
  const at = room.client.serverNow() + 1500;
  room.client.play(beat, at);
  roomStartAt(beat, at);
  $('roomModal').hidden = true;
}

function roomStartAt(beat, at) {
  if (!remix || loading || playMode) return;
  if (mode === 'playing') stopPlayback();
  const go = () => {
    // 遅れて始めるとき（タップを待ったなど）は、その分だけ先から
    const late = Math.max(0, (room.client ? room.client.serverNow() : Date.now()) - at) / 1000;
    const from = remix.tempo.b2s(beat) + late * (player.speedSetting || 1);
    room.together = true; // みんなで再生は、効果音の読み込みを待たない（startPlayback の前に）
    startPlayback(from);
  };
  const wait = Math.max(0, at - (room.client ? room.client.serverNow() : Date.now()));
  // iPhone などで音がまだ有効になっていないときは、タップしてもらってから途中で入る
  if (engine.ctx && engine.ctx.state !== 'running') {
    toast(t('みんなで再生が始まりました。画面をタップすると、途中から入ります'), 5000, 'info');
    const once = () => { document.removeEventListener('pointerdown', once, true); engine.unlock(); setTimeout(go, Math.max(0, at - room.client.serverNow())); };
    document.addEventListener('pointerdown', once, true);
    return;
  }
  setTimeout(go, wait);
  toast(t('みんなで再生します'), 1500, 'info');
}

// ---- 入りたい人（部屋を作った人の画面の上に出す）
function renderKnocks() {
  // 入った人（「許可なしで入れる」をオンにして入れた人など）は消す
  room.knocks = room.knocks.filter((k) => Date.now() - k.at < 120000 && !room.members.some((m) => m.id === k.id));
  room.asks = room.asks.filter((a) => Date.now() - a.at < 120000 && room.members.some((m) => m.id === a.id));
  const host = !!room.you?.host;
  // 許可待ちの画像：確認のウィンドウを開いている間と、管理者の操作で「知らせる」をオフにしたときは出さない
  const imgNotify = host && settings.roomImgNotify !== false;
  const imgWait = imgNotify && $('imgOkModal').hidden ? roomImgOpen().length : 0;
  knockChimeCheck(host, imgNotify);
  const show = host && !!(room.knocks.length || room.asks.length || imgWait);
  // 編集画面の上の帯と、別のウィンドウに出したチャットの上の帯（v1.36.0）の両方に同じものを出す
  const boxes = [[document.getElementById('knockBox'), false], [chatPip?.document.getElementById('pipKnocks'), true]];
  for (const [box, inPip] of boxes) {
    if (!box) continue;
    box.textContent = '';
    box.hidden = !show;
    if (show) fillKnocks(box, inPip, imgWait);
  }
}

function fillKnocks(box, inPip, imgWait) {
  const row = (text) => {
    const r = document.createElement('div');
    r.className = 'knock';
    const p = document.createElement('span');
    p.textContent = text;
    r.append(p);
    box.append(r);
    return r;
  };
  const btn = (label, primary, fn) => {
    const b = document.createElement('button');
    b.className = primary ? 'btn primary' : 'btn';
    b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  };
  // 許可待ちの画像（v1.30.0）：押すと確認のウィンドウ。小さなウィンドウでは見にくいので、そちらは数だけ（元の画面の「見る」で開く）
  if (imgWait) {
    const r = row(t('画像・効果音の許可を待っています（{n}）', { n: imgWait }));
    if (!inPip) r.append(btn(t('見る'), true, openImgOk));
  }
  // ほかの人からのお願い（部屋を作った人だけができること）
  for (const a of room.asks) {
    row(t('{name}が「{action}」をしたいそうです', { name: a.nick || t('名前なし'), action: t(ASK_LABEL[a.kind]) }))
      .append(btn(t('許可する'), true, () => roomAnswerAsk(a, true)), btn(t('ことわる'), false, () => roomAnswerAsk(a, false)));
  }
  for (const k of room.knocks) {
    row(t('{name}が入りたがっています', { name: k.nick || t('名前なし') }))
      .append(btn(t('入れる'), true, () => roomAnswerKnock(k, true, false, inPip)), btn(t('ことわる'), false, () => roomAnswerKnock(k, false)));
  }
}

// 管理者への許可が新しく届いたら、チャットを別のウィンドウに出している間（パソコンだけ）は音で知らせる（v1.36.0。
// 本人「管理者でポップアップのチャットで他のことやってる時、管理者への許可が気づけない」→「帯と音かな。パソコンでやってる時だけでいいや」）
let knockSeen = new Set();
let knockChimeAt = 0;
let chimeCtx = null;
function knockChimeCheck(host, imgNotify) {
  const keys = new Set();
  if (host) {
    for (const k of room.knocks) keys.add(`k:${k.id}`);
    for (const a of room.asks) keys.add(`a:${a.id}:${a.kind}`);
    if (imgNotify) for (const x of roomImgOpen()) keys.add(`i:${rk(x)}`);
  }
  const fresh = [...keys].some((k) => !knockSeen.has(k));
  knockSeen = keys;
  if (fresh && chatPip) playKnockChime();
}
function playKnockChime() {
  const now = Date.now();
  if (now - knockChimeAt < 1500) return; // 続けて届いたときは 1 回だけ
  knockChimeAt = now;
  const ctx = chimeCtx;
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    // 「ピンポン」（高い音のあとに低い音）
    const t0 = ctx.currentTime + 0.02;
    [[1046.5, 0], [784, 0.16]].forEach(([f, d]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.5);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0 + d);
      o.stop(t0 + d + 0.55);
    });
    room.chimes = (room.chimes || 0) + 1; // 試し用の数
  } catch (e) { console.error('chime', e); }
}

function roomAnswerAsk(a, ok) {
  room.asks = room.asks.filter((x) => x !== a);
  room.client?.grant(a.id, a.kind, ok);
  renderKnocks();
}

function roomAnswerKnock(k, ok, noticed, fromPip) {
  // 公開の部屋で最初に「入れる」を押すときは、注意を出す（別のウィンドウのチャットで押したときは、そのウィンドウに）
  if (ok && room.info.public && !room.admitNoticed && !noticed) {
    confirmBox(t('入れる'), PUBLIC_NOTE(), t('入れる'), () => { room.admitNoticed = true; roomAnswerKnock(k, true, true); });
    if (fromPip) confirmToPip();
    return;
  }
  room.knocks = room.knocks.filter((x) => x.id !== k.id);
  if (ok) room.client?.admit(k.id); else room.client?.deny(k.id);
  renderKnocks();
}

// ---- 公開の部屋の一覧
async function showLobby() {
  room.lobby = { loading: true, rooms: [] };
  renderRoomUi();
  try {
    const res = await fetch(`${ROOM_HTTP}/lobby`, { cache: 'no-store' });
    const d = await res.json();
    if (!room.lobby) return;
    room.lobby = { rooms: d.rooms || [], max: d.max || ROOM_MAX };
  } catch (_) {
    if (!room.lobby) return;
    room.lobby = { rooms: [], error: true };
  }
  renderRoomUi();
}

function afterRemoteEdit() {
  for (const e of [...view.selection]) if (!remix.entities.includes(e)) view.selection.delete(e);
  view.dirty = true;
  updateButtons();
  updateCtxbar();
  if (currentTab === 'used' && !$('search').value) renderGrid();
  scheduleAutosave();
}

// 部屋の設定（トラックの数・テンポ・拍子・音楽の開始位置など）を、サーバーにあるものと比べ直す（v1.26.2）。
// 入ったとき・つなぎ直したとき・2 分ごとに getg を送り、返ってきた g がこの端末とちがえば合わせる
const ROOM_G_CHECK_MS = 2 * 60_000;
const stableJSON = (v) => (Array.isArray(v) ? `[${v.map(stableJSON).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stableJSON(v[k])}`).join(',')}}`
    : JSON.stringify(v));
function roomAskG(delay = 0) {
  clearTimeout(room.gTimer);
  room.gTimer = setTimeout(() => { if (room.active && !room.reconnecting) room.client?.askG(); }, delay);
}
setInterval(() => roomAskG(), ROOM_G_CHECK_MS);
function roomCheckG(g) {
  // 自分の変更がまだサーバーに届いていない間は、自分の変更が勝つので比べない
  if (!g || typeof g !== 'object' || !room.active || !remix || room.pendG || room.ev) return; // イベントは作品ごとに設定がちがう
  const pick = (x) => Object.fromEntries(ROOM_G_KEYS.filter((k) => x[k] !== undefined).map((k) => [k, x[k]]));
  const want = pick(g);
  // トラックの数は、はみ出すブロックがあれば足りる数まで（setRoomGlobals と同じ）
  if (want.trackCount !== undefined) want.trackCount = Math.max(1, Number(want.trackCount) || 5, remix.tracksNeeded());
  const have = pick(remix);
  if (Object.keys(want).every((k) => stableJSON(want[k]) === stableJSON(have[k]))) return;
  console.info('[room] 部屋の設定を合わせました', Object.keys(want).filter((k) => stableJSON(want[k]) !== stableJSON(have[k])));
  roomApplyNow([{ k: 'g', v: g }]);
  afterRemoteEdit();
}

function roomApplyDeferred() {
  if (!room.deferredG || !remix || mode === 'playing') return;
  remix.setRoomGlobals(room.deferredG);
  room.deferredG = null;
  remix.rebuild();
  afterRemoteEdit();
}

// 選んでいるブロックを、ほかの人に知らせる（変わったときだけ、0.25 秒に 1 回まで）
function roomTick(now) {
  roomPlaybar(now);
  if (now - room.selAt < 250 || !room.client?.open) return;
  room.selAt = now;
  const sig = [...view.selection].map((e) => e.uid).join(',');
  if (sig === room.lastSel) return;
  room.lastSel = sig;
  room.client.send({ t: 'sel', uids: sig ? sig.split(',') : [] });
}

// ---- 再生バー（v1.25.0）：再生している間だけ、ほかの人の再生バーをその人の色で出す
// 自分が再生しているときは、位置（秒）・速さ・サーバーの時計を知らせる。始めた・止めた・速さが変わった・位置が飛んだ（0.15 秒より離れた）ときと、
// 再生中は 3 秒ごと。受け取った人は、時計から今の位置を計算して動かす（毎回は送らない）。10 秒知らせが来なければ消す
function roomPlaybarSend(now) {
  const c = room.client;
  if (!room.active || !c?.open) return;
  const last = room.pbSent;
  if (mode === 'playing' && remix && !loading) {
    const r = player.speed || 1;
    const s = player.time - visualLag() * r; // 自分の画面の再生バーと同じ位置
    const at = c.serverNow();
    const guess = last ? last.s + ((at - last.at) / 1000) * last.r : NaN;
    if (!last || r !== last.r || !(Math.abs(guess - s) < 0.15) || now - last.sent > 3000) {
      room.pbSent = { s, r, at, sent: now };
      c.playbar(Math.round(s * 1000) / 1000, r, Math.round(at));
    }
  } else if (last) {
    room.pbSent = null;
    c.playbar();
  }
}
function roomPlaybar(now) {
  roomPlaybarSend(now);
  if (!view.peers) return;
  const sNow = room.client ? room.client.serverNow() : Date.now();
  for (const p of view.peers.values()) {
    let beat = null;
    if (p.pb && remix && Date.now() - p.pb.got < 10000) beat = remix.tempo.s2b(p.pb.s + ((sNow - p.pb.at) / 1000) * p.pb.r);
    if (beat !== p.playBeat) { p.playBeat = beat; view.dirty = true; }
  }
}
// 画面が隠れている（ほかのタブなど）と毎フレームの処理が止まるので、知らせるのは 1 秒ごとにも確かめる
setInterval(() => roomPlaybarSend(performance.now()), 1000);
const roomPeerPb = (pb) => (pb && Number.isFinite(pb.s) && pb.r > 0 && Number.isFinite(pb.at) ? { s: pb.s, r: pb.r, at: pb.at, got: Date.now() } : null);

function roomUpdatePeers() {
  const peers = new Map();
  for (const m of room.members) {
    if (m.id === room.you?.id) continue;
    const old = view.peers?.get(m.id);
    peers.set(m.id, { color: PEER_COLORS[m.color % PEER_COLORS.length], nick: m.nick || '', uids: old?.uids || new Set(m.sel || []), pb: old ? old.pb : roomPeerPb(m.pb), playBeat: old?.playBeat ?? null });
  }
  view.peers = peers;
  view.dirty = true;
}

// 入る前の自分のリミックスを取っておく（もう取ってあれば、そのまま＝つなぎ直し・読み込み直しのとき）
async function roomStash() {
  if (await store.get(slotKey('remixBeforeRoom'))) return;
  const rec = await store.get(slotKey('remix'));
  if (rec) await store.set(slotKey('remixBeforeRoom'), { rec, music: (await store.get(slotKey('music'))) || null });
}
async function roomUnstash(useIt) {
  const s = await store.get(slotKey('remixBeforeRoom'));
  if (s && !useIt) await pushPrevRemix(s.rec, s.music).catch(() => {}); // 消さずに「前のリミックス」へ（v1.31.0）
  await store.set(slotKey('remixBeforeRoom'), null);
  if (!useIt || !s) return;
  await store.set(slotKey('remix'), s.rec);
  await store.set(slotKey('music'), s.music);
  await openAutosave();
}

const roomHandlers = {
  hello(you, back, song, info) {
    room.you = you;
    evSet(info.ev || null);
    room.state = null;
    room.info = roomInfoOf(info);
    room.waiting = false;
    clearTimeout(room.waitTimer);
    room.sentHave = ''; // つなぎ直すとサーバーは「持っている」を忘れるので、もう一度知らせる
    room.pbSent = null; // 再生中なら、もう一度知らせる
    room.imgSent.clear(); // つなぎ直したら、許可待ちの画像はサーバーから外れているので、また載せる
    room.sndSent.clear();
    roomSetSong(song);
    if (room.creating && !back) {
      // 部屋を作った：今のリミックスを送る
      const ops = [{ k: 'g', v: roomG(remix.roomGlobals()) }, ...remix.entities.map((e) => { const { _uid, ...rest } = { ...remix.entToJSON(e) }; return { k: 'put', uid: e.uid, e: rest }; })];
      room.client.seed(ops);
    }
  },
  seeded() {
    room.creating = false;
    roomStarted();
    toast(room.ev ? t('イベントを作りました。お題と時間を決めて、みんなが集まったら始めてください') : !room.info.public ? t('部屋を作りました。合言葉を送って、友だちを呼びましょう') : room.info.free ? t('公開の部屋を作りました。だれでもすぐ入れます') : t('公開の部屋を作りました。入りたい人が来たら、画面の上に出ます'), 4000, 'info');
    // 曲があれば、部屋の人に送るか聞く
    if (musicFile && !musicFile.fromRoom) roomShareSong(false);
  },
  song(info) {
    roomSetSong(info);
    roomCheckSong();
    renderRoomUi();
  },
  sig(from, data) {
    room.share?.onSig(from, data);
  },
  waiting() {
    room.waiting = true;
    clearTimeout(room.waitTimer);
    room.waitTimer = setTimeout(() => { if (room.waiting) leaveRoom(t('返事がありませんでした')); }, 120000);
    renderRoomUi();
  },
  knock(id, nick) {
    room.knocks = room.knocks.filter((k) => k.id !== id && Date.now() - k.at < 120000);
    room.knocks.push({ id, nick, at: Date.now() });
    renderKnocks();
  },
  room(info) {
    const before = room.info.title || '';
    const lockBefore = !!room.info.lockStart;
    const noAskBefore = !!room.info.noAskTracks;
    room.info = roomInfoOf(info);
    if (room.active && !room.ev && room.info.lockStart !== lockBefore) {
      if (room.you?.host) toast(room.info.lockStart ? t('音楽の開始位置を、管理者だけが動かせるようにしました') : t('音楽の開始位置を、だれでも動かせるようにしました'), 2500, 'info');
      else toast(room.info.lockStart ? t('管理者が、音楽の開始位置を動かせないようにしました') : t('音楽の開始位置を、また動かせるようになりました'), 3500, 'info');
    }
    if (room.active && !room.ev && room.info.noAskTracks !== noAskBefore) {
      if (room.you?.host) toast(room.info.noAskTracks ? t('トラックの数のお願いを受けないようにしました') : t('トラックの数のお願いを受けるようにしました'), 2500, 'info');
      else toast(room.info.noAskTracks ? t('管理者が、トラックの数を頼めないようにしました') : t('トラックの数を、また管理者に頼めるようになりました'), 3500, 'info');
    }
    // 部屋の名前が変わったら知らせる（変えた本人には「変えました」）
    if (room.active && room.info.title !== before) {
      if (room.you?.host) { room.titleDraft = null; toast(room.ev ? t('お題を決めました') : t('部屋の名前を変えました'), 2000, 'info'); }
      else if (room.ev) { if (room.info.title) toast(t('お題：{name}', { name: room.info.title }), 4000, 'info'); }
      else if (room.info.title) toast(t('部屋の名前が「{name}」になりました', { name: room.info.title }), 3000, 'info');
    }
    renderRoomUi();
  },
  play(m) { roomStartAt(m.beat, m.at); },
  // 部屋を作った人へ：ほかの人からのお願い
  ask(id, nick, kind) {
    if (!ASK_LABEL[kind]) return;
    room.asks = room.asks.filter((a) => !(a.id === id && a.kind === kind) && Date.now() - a.at < 120000);
    room.asks.push({ id, nick, kind, at: Date.now() });
    renderKnocks();
  },
  // お願いした人へ：返事
  grant(kind, ok) {
    const p = room.pendingRun?.kind === kind ? room.pendingRun : null;
    if (!ok) {
      if (p) room.pendingRun = null;
      toast(t('管理者にことわられました'), 3000, 'info');
      return;
    }
    room.grants[kind] = Date.now() + 110000;
    if (!p) return;
    room.pendingRun = null;
    // ファイルを選ぶ画面は、押したときにしか開けない（ブラウザの決まり）ので、もう一度押してもらう
    if (p.gesture) toast(t('許可されました。もう一度「開く」を押してください'), 5000, 'info');
    else { delete room.grants[kind]; toast(t('許可されました'), 2000, 'info'); p.go(); }
  },
  // だれかが部屋のリミックスを入れ替えた（このあと新しい中身が届く）
  remix(id, nick, rb) {
    room.client.unacked = [];
    room.pend.clear();
    room.parts.clear();
    room.pendG = 0;
    undoStack.length = 0;
    redoStack.length = 0;
    if (rb) {
      // 管理者が部屋を巻き戻した（v1.27.0）
      room.snaps = null;
      const when = roomAgo(rb.now - rb.at);
      toast(id === room.you?.id
        ? t('部屋を「{when}」の中身に戻しました', { when })
        : t('{name}が部屋を「{when}」の中身に戻しました', { name: nick || t('名前なし'), when }), 3500, 'info');
      renderRoomUi();
      return;
    }
    toast(t('{name}がリミックスを入れ替えました', { name: nick || t('名前なし') }), 3000, 'info');
  },
  kicked(list) { room.kicked = list; renderRoomUi(); },
  snaps(list, now) { room.snaps = { list, now }; renderRoomUi(); },
  stop() {
    if (room.together && mode === 'playing') stopPlayback();
    room.together = false;
  },
  // チャット：畳んでいれば、「チャット」の横に届いた数を出す
  chat(m) {
    roomChatAdd(m);
    if (m.id !== room.you?.id && typeof m.text === 'string') playChatSound(); // チャットの音（v1.57.0）
    if (!chatShown() && m.id !== room.you?.id) {
      room.unread++;
      renderRoomChatHead();
    }
    chatTrQueue(m); // 訳しているときは、届いたメッセージも訳す（v1.43.0）
    if (!chatTrOn && chatTrInfo(m)) renderRoomChatHead(); // ほかの言語のメッセージが来たら「日本語に翻訳」を出す
  },
  tr(m) { chatTrGot(m); },
  chatlog(list) {
    if (chatSoundId()) chatSoundBuffer(chatSoundId()); // 部屋に入ったら、チャットの音を先に読んでおく
    room.chat = [];
    for (const m of list) roomChatAdd(m, true);
    renderRoomChat();
    if (chatTrOn) chatTrQueueAll();
  },
  chatslow() { toast(t('ゆっくり送ってください（10 秒に 5 回まで）'), 2500, 'info'); },
  state(m) {
    const st = room.state || (room.state = { g: null, ents: [] });
    if (m.g) st.g = m.g;
    if (typeof m.pk === 'string') st.pk = m.pk;
    st.ents.push(...(m.ents || []));
    if (!m.last) return;
    room.state = null;
    roomJobs(() => (room.active ? roomRebase(st) : roomLoadState(st)));
  },
  ops(m, mine) {
    if (mine) { roomAck(m.cid); return; }
    roomJobs(() => { if (!room.ev) return roomApplyRemote(m.ops || []); if ((m.pk || '') !== room.evView) return undefined; return roomApplyRemote(m.ops || []).then(() => { if (room.other) setStatus(summaryText()); evFollow(m.ops || []); }); });
  },
  g(g) { roomJobs(() => roomCheckG(g)); },
  // 部屋の画像の一覧（v1.30.0）
  imgs(list, no) {
    const me = room.you?.id;
    room.imgs = list.filter((x) => x && typeof x.k === 'string' && typeof x.c === 'string');
    room.imgNo = new Set(no);
    for (const x of room.imgs) room.imgSent.delete(x.k);
    // 自分が載せた許可待ち：許可された・拒否されたら知らせる
    let okN = 0, noN = 0, newN = 0;
    for (const [k, c] of [...room.imgMine]) {
      const x = room.imgs.find((y) => y.k === k);
      if (x && !x.ok) continue;
      room.imgMine.delete(k);
      if (x?.ok) okN++;
      else if (room.imgNo.has(c)) noN++;
    }
    for (const x of room.imgs) if (!x.ok && x.by === me && !room.imgMine.has(x.k)) { room.imgMine.set(x.k, x.c); newN++; }
    if (newN && !room.you?.host) toast(t('画像は、管理者が許可すると、部屋の人にも見えます'), 3500, 'info');
    if (okN) toast(t('管理者が画像を許可しました。部屋の人にも見えます'), 3000, 'info');
    if (noN) toast(t('管理者が画像を許可しませんでした。ほかの人には見えません'), 3500, 'info');
    roomImgReview();
    roomImgSoon(0);
  },
  ev(ev) { evSet(ev); renderRoomUi(); },
  evres(m) { evShowResult(m); },
  imgfull() { toast(t('画像が多すぎるので、部屋の人に届かない画像があります'), 3500, 'info'); },
  // 部屋のカスタム効果音の一覧（v1.54.0）
  snds(list, no) {
    const me = room.you?.id;
    room.snds = list.filter((x) => x && typeof x.k === 'string' && typeof x.c === 'string').map((x) => {
      const m = /^pack:([^#]+)(?:#(\d+))?$/.exec(x.k); // フォルダの目次・包み（v1.55.0）
      return { ...x, snd: true, pk: m ? m[1] : null, part: m && m[2] != null ? Number(m[2]) : null };
    });
    room.sndNo = new Set(no);
    // 部屋から消えたフォルダ（拒否された・置いた人が抜けた）は、持っている包みを捨てる
    for (const [gid, idx] of [...room.sndIdx]) {
      if (room.snds.some((x) => x.k === `pack:${gid}` && x.c === idx.c)) continue;
      room.sndIdx.delete(gid);
      for (const pt of idx.head.parts) if (!room.myParts.has(pt.c) && room.imgByC.delete(pt.c) && room.sndDone.has(pt.c)) room.packKeep = Math.max(0, room.packKeep - pt.n);
    }
    for (const x of room.snds) room.sndSent.delete(x.k);
    let okN = 0, noN = 0, newN = 0;
    for (const [k, c] of [...room.sndMine]) {
      const x = room.snds.find((y) => y.k === k);
      if (x && !x.ok) continue;
      room.sndMine.delete(k);
      if (x?.ok) okN++;
      else if (room.sndNo.has(c)) noN++;
    }
    for (const x of room.snds) if (!x.ok && x.by === me && !room.sndMine.has(x.k)) { room.sndMine.set(x.k, x.c); newN++; }
    if (newN && !room.you?.host) toast(t('カスタム効果音は、管理者が許可すると、部屋の人にも聞こえます'), 3500, 'info');
    if (okN) toast(t('管理者がカスタム効果音を許可しました。部屋の人にも聞こえます'), 3000, 'info');
    if (noN) toast(t('管理者がカスタム効果音を許可しませんでした。ほかの人には聞こえません'), 3500, 'info');
    roomImgReview();
    roomImgSoon(0);
  },
  sndfull() { toast(t('カスタム効果音が多すぎるので、部屋の人に届かない効果音があります'), 3500, 'info'); },
  sel(id, uids) {
    const p = view.peers?.get(id);
    if (p) { p.uids = new Set(uids); view.dirty = true; }
  },
  pb(m) {
    const p = view.peers?.get(m.id);
    if (p) { p.pb = roomPeerPb(m); view.dirty = true; }
  },
  members(list) {
    const before = new Map(room.members.map((m) => [m.id, m]));
    const hostBefore = room.members.find((m) => m.host)?.id;
    room.members = list;
    room.you = list.find((m) => m.id === room.you?.id) || room.you;
    chatTrDecide(); // 入ったとき、はじめから訳すか（v1.43.0）
    renderRoomChatHead();
    if (room.active && !room.reconnecting && !(room.ev && !(room.you?.host && room.ev.phase === 'wait'))) { // イベントは人が多いので、始まる前の主催者にだけ
      // 同じ人がつなぎ直して入れ替わっただけ（同じ色・同じ名前）のときは知らせない
      const joined = list.filter((m) => !before.has(m.id) && m.id !== room.you?.id);
      const left = [...before.values()].filter((m) => !list.some((x) => x.id === m.id) && m.id !== room.you?.id);
      const same = (a, b) => a.color === b.color && a.nick === b.nick;
      for (const m of joined) if (!left.some((x) => same(x, m))) toast(t('{name}が入りました', { name: roomWho(m) }), 2500, 'info');
      for (const m of left) if (!joined.some((x) => same(x, m))) toast(t('{name}が抜けました', { name: roomWho(m) }), 2500, 'info');
    }
    // 管理者が変わった（渡した・持ち主が戻った・前の管理者が抜けた）。入った・抜けたより後に出す（こちらを見せたい）
    const hostNow = list.find((m) => m.host);
    if (room.active && !room.reconnecting && hostBefore && hostNow && hostNow.id !== hostBefore) {
      if (hostNow.id === room.you?.id) toast(t('あなたが管理者になりました'), 3000, 'info');
      else toast(t('{name}が管理者になりました', { name: roomWho(hostNow) }), 3000, 'info');
      if (hostNow.id !== room.you?.id) { room.kicked = []; room.snaps = null; room.knocks = []; renderKnocks(); }
    }
    roomUpdatePeers();
    renderRoomUi();
    renderKnocks(); // 抜けた人のお願いは消す
    roomCheckSong();
    roomImgReview(); // 管理者が変わったとき
    roomImgSoon(); // 入ってきた人が画像を持っているかもしれない
  },
  err(code) {
    if (code === 'exists' && room.creating && room.tries++ < 3) { connectRoom(newRoomCode(), true, room.evCreate); return; }
    const msg = {
      old: t('アプリが古いので入れません。ページを読み込み直してください'),
      evclosed: t('イベントが終わりました。来てくれてありがとう！'),
      noroom: room.active ? t('部屋がなくなりました') : t('その合言葉の部屋は見つかりませんでした'),
      full: t('部屋がいっぱいです'),
      locked: t('この部屋は締め切られています'),
      denied: t('入れませんでした（管理者がことわりました）'),
      kicked: t('部屋から外されました'),
      replaced: t('ほかの画面からこの部屋に入り直したので、こちらは部屋を抜けました'),
      expired: t('しばらくだれも使わなかったので、部屋を閉じました'),
    }[code] || t('部屋に入れませんでした');
    leaveRoom(msg);
  },
  drop() {
    room.reconnecting = true;
    renderRoomUi();
  },
};

function connectRoom(code, create, event = false) {
  room.client?.leave();
  // チャットの翻訳は部屋ごとに決め直す（v1.43.0）
  chatTrOn = false;
  chatTrDecided = false;
  trQueue.length = 0;
  trTries.clear();
  room.code = code;
  room.state = null;
  room.client = new RoomClient(ROOM_URL, roomHandlers);
  room.share?.closeAll();
  room.share = canShareSongs() ? new SongShare((to, data) => room.client?.sendSig(to, data), roomGetSong, roomGetImage) : null;
  room.client.connect(code, { create, nick: settings.nick || '', device: onlineDeviceId(), isPublic: room.isPublic, lang: getLang(), free: !!settings.roomFree, event });
  room.evCreate = event;
  renderRoomUi();
}

function createRoom(isPublic, noticed) {
  if (!remix || loading) return;
  // 公開の部屋は、作る前に注意を出す
  if (isPublic && !noticed) {
    const how = settings.roomFree
      ? t('公開の部屋は、だれでも一覧から見つけて、許可なしですぐ入れます（部屋の画面の「許可なしで入れる」をオフにすると、あなたが許可した人だけになります）。')
      : t('公開の部屋は、だれでも一覧から見つけて「入りたい」を押せます。入れるのは、あなたが「入れる」を押した人だけです。');
    confirmBox(t('公開の部屋を作る'), `${how}\n\n${PUBLIC_NOTE()}`, t('作る'), () => createRoom(true, true));
    return;
  }
  if (mode === 'playing') stopPlayback();
  room.isPublic = !!isPublic;
  room.admitNoticed = !!isPublic; // 作るときに注意を見たので、最初の「入れる」では出さない
  room.creating = true;
  room.tries = 0;
  connectRoom(newRoomCode(), true);
}

// イベントを作る（主催者の端末だけ。今のリミックスが、みんなの土台になる）
function createEvent(ok) {
  if (!remix || loading) return;
  if (!ok) {
    confirmBox(t('イベントを作る'), `${t('今のリミックス（曲・テンポ・置いてあるブロック）が、全員の始まりの形になります。イベントは公開の部屋の一覧に出て、だれでもすぐ入れます。')}\n\n${PUBLIC_NOTE()}`, t('作る'), () => createEvent(true));
    return;
  }
  if (mode === 'playing') stopPlayback();
  room.isPublic = true;
  room.creating = true;
  room.tries = 0;
  connectRoom(newRoomCode(), true, true);
}

function joinRoom(code) {
  code = cleanRoomCode(code);
  if (!isRoomCode(code)) { toast(t('合言葉は 6 文字です（I・O・0・1 は使いません）'), 3000, 'info'); return; }
  if (mode === 'playing') stopPlayback();
  room.creating = false;
  room.isPublic = false;
  room.lobby = null;
  connectRoom(code, false);
}

// 部屋に入った：部屋のリミックスを開く
async function roomLoadState(st) {
  await roomStash();
  if (room.ev) evBeforeShow(st.pk || '');
  const json = emptyRemixJSON();
  json.databaseVersionCommit = st.g?.db || DEFAULT_DB_COMMIT;
  json.entities = st.ents.map(({ uid, e }) => ({ ...e, _uid: uid }));
  const name = st.g?.name || 'remix.rhref';
  await withLoading(name, async (onStatus) => {
    const res = await loadRemixJSON(json, { onStatus });
    if (st.g) { res.remix.setRoomGlobals(st.g); res.remix.rebuild(); }
    // 読み込み直して入り直したときは、端末に取ってある自分の曲（部屋から届いた曲は保存していない）をそのまま使う
    const music = room.rejoin ? (await store.get(slotKey('music'))) || null : null;
    await applyLoaded(res, name, { music, note: '部屋に入りました' });
  }, null, { roomJob: true });
  if (!remix || !room.client) return;
  roomStarted();
  if (room.ev) evAfterShow();
}

// つなぎ直した：サーバーの中身に合わせてから、届いたか分からない自分の変更を入れ直して送り直す
async function roomRebase(st) {
  if (room.ev) { await autosaveNow(); if (!room.client) return; evBeforeShow(st.pk || ''); }
  const ops = [];
  const have = new Set(st.ents.map((x) => x.uid));
  for (const { uid, e } of st.ents) ops.push({ k: 'put', uid, e });
  for (const e of remix.entities) if (!have.has(e.uid)) ops.push({ k: 'del', uid: e.uid });
  if (st.g) ops.push({ k: 'g', v: st.g });
  const ids = ops.filter((o) => o.k === 'put').map((o) => o.e?.datamodel).filter(Boolean);
  await remix.db.ensureAll(ids).catch(() => {});
  roomApplyNow(ops);
  for (const u of room.client.unacked) roomApplyNow(u.ops);
  room.client.resend();
  room.reconnecting = false;
  afterRemoteEdit();
  if (room.ev) evAfterShow();
  renderRoomUi();
  roomAskG(3000); // 送り直した変更が届いたあとで、部屋の設定を比べ直す
  roomImgSoon();
}

function roomStarted() {
  room.rejoin = false;
  room.waiting = false;
  room.active = true;
  setTimeout(roomSendIcons, 500);
  room.reconnecting = false;
  undoStack.length = 0;
  redoStack.length = 0;
  room.lastSel = '';
  try { sessionStorage.setItem('rhre-room', room.code); } catch (_) { /* 使えない */ }
  chatTrDecide(); // 一覧が先に届いていたとき（v1.43.0）
  roomUpdatePeers();
  updateButtons();
  renderRoomUi();
  roomCheckSong();
  roomAskG(3000); // 入ってすぐに、部屋の設定（トラックの数など）を比べ直す
  roomImgSoon(500); // 部屋の画像を受け取る・自分の画像を載せる
}

function leaveRoom(reason) {
  const was = room.active;
  const other = room.other, owned = room.evOwned || !!room.ev?.me;
  evReset();
  room.chat = [];
  room.unread = 0;
  $('roomChatInput').value = '';
  $('roomChatInput').blur();
  renderRoomChat();
  room.client?.leave();
  room.client = null;
  room.active = false;
  room.creating = false;
  room.reconnecting = false;
  room.code = '';
  room.members = [];
  room.pend.clear();
  room.parts.clear();
  room.pendG = 0;
  room.deferredG = null;
  room.share?.closeAll();
  room.share = null;
  roomSetSong(null);
  room.sentHave = '';
  room.shareAsked = false;
  room.waiting = false;
  clearTimeout(room.waitTimer);
  room.knocks = [];
  room.asks = [];
  room.grants = {};
  room.kicked = [];
  room.snaps = null;
  roomImgReset();
  roomAlignSong(); // 曲の始まりを、部屋の曲に合わせる前に戻す
  room.pendingRun = null;
  room.allowLoad = 0;
  room.together = false;
  room.iconsSig = '';
  room.info = roomInfoOf({});
  room.titleDraft = null;
  room.titleFocus = false;
  renderKnocks();
  // ほかの人から届いた曲は、部屋を抜けたら消す
  if (musicFile?.fromRoom) {
    musicFile = null;
    musicBuf = null;
    if (remix) remix.musicPresent = false;
    if (mode !== 'stopped') stopPlayback();
  }
  view.peers = null;
  room.pbSent = null;
  view.dirty = true;
  if (was) { undoStack.length = 0; redoStack.length = 0; }
  try { sessionStorage.removeItem('rhre-room'); } catch (_) { /* 使えない */ }
  updateButtons();
  renderRoomUi();
  if (reason) toast(reason, 4000, 'info');
  if (!was) return;
  // イベントでほかの人の作品を出していた：自分の作品（自動保存）に戻してから。自分の作品が無い人（見るだけ）は、入る前のリミックスに戻す
  if (other) {
    (owned ? openAutosave().catch(() => false) : roomUnstash(true)).then(() => { if (owned) askAfterRoom(); });
    return;
  }
  askAfterRoom();
}
function askAfterRoom() {
  // 入る前のリミックスに戻すか選ぶ（部屋を作った人は、もともと自分のリミックスなので聞かない）。
  // 続けるほうを選ぶと、取っておいたリミックスは消える（ボタンの名前と文で分かるようにする）。
  // 左上の × で閉じたときは決めずに残す（次に開いたときに、もう一度聞く）
  store.get(slotKey('remixBeforeRoom')).then((s) => {
    if (!s) return;
    confirmBox(t('部屋を抜けました'), t('部屋に入る前のリミックスに戻りますか？「部屋のリミックスを続ける」を押すと、部屋のリミックスをこのまま編集できます（入る前のリミックスは、メニューの「前のリミックス」に取っておきます）。'), t('前のリミックスに戻る'),
      () => roomUnstash(true), () => roomUnstash(false), t('部屋のリミックスを続ける'));
  });
}

// 部屋にいるままアプリを閉じたとき：入る前のリミックスが取ってあるまま残るので、次に開いたときに戻すか聞く
// （同じタブで読み込み直したときは、部屋に入り直すので聞かない。スマホの案内が出ている間は、閉じてから聞く）
async function askBeforeRoomRemix() {
  const html = document.documentElement;
  if (room.client || html.classList.contains('gate-ios')) return;
  if (html.classList.contains('gate-android')) {
    const mo = new MutationObserver(() => { if (!html.classList.contains('gate-android')) { mo.disconnect(); askBeforeRoomRemix(); } });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    return;
  }
  const s = await store.get(slotKey('remixBeforeRoom'));
  if (!s || room.client) return;
  confirmBox(t('部屋に入る前のリミックス'), t('部屋に入ったままアプリを閉じたので、入る前のリミックスを取ってあります。そちらに戻りますか？「今のリミックスを続ける」を押すと、取ってあったリミックスはメニューの「前のリミックス」に移します。'), t('前のリミックスに戻る'),
    () => roomUnstash(true), () => roomUnstash(false), t('今のリミックスを続ける'));
}

// ---- チャット（v1.24.0）：部屋の人どうしの短いメッセージ（120 文字まで）。部屋にいる間、編集画面の右下に小さく出す。
// 上の「チャット」を押すと畳む・開く（settings.roomChatOpen）。パソコンは Enter で書き始める（Enter で送る・Esc でやめる）。
// #roomChat は描き直さない（書きかけが消えないよう、中の一覧だけ書き換える）
const ROOM_CHAT_MAX = 120;
const roomChatOpen = () => settings.roomChatOpen !== false;
const chatShown = () => !!chatPip || roomChatOpen(); // 別のウィンドウに出している間は、いつも開いている
function roomChatAdd(m, quiet = false) {
  if (!m || typeof m.text !== 'string') return;
  room.chat.push({ id: m.id, nick: m.nick || '', color: Number(m.color) || 0, text: m.text, at: m.at || Date.now() });
  if (room.chat.length > 100) room.chat.splice(0, room.chat.length - 100);
  if (!quiet) renderRoomChat();
}
const chatTime = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function renderRoomChatHead() {
  const open = chatShown();
  $('roomChat').classList.toggle('collapsed', !open);
  $('roomChatToggle').setAttribute('aria-expanded', String(open));
  // ほかの言語の人がいるときは「常識の範囲内で！」の代わりに「日本語に翻訳」／「原文を表示」（v1.43.0）
  const tr = chatTrOn || chatTrNeeded();
  $('roomChatNote').hidden = tr;
  $('roomChatTr').hidden = !tr;
  $('roomChatTr').textContent = chatTrOn ? t('原文を表示') : t('日本語に翻訳');
  const u = $('roomChatUnread');
  u.hidden = open || !room.unread;
  u.textContent = room.unread > 99 ? '99+' : String(room.unread);
}
function renderRoomChat() {
  renderRoomChatHead();
  const log = $('roomChatLog');
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
  log.textContent = '';
  if (!room.chat.length) {
    const p = document.createElement('div');
    p.className = 'rc-empty';
    p.textContent = t('まだメッセージはありません');
    log.appendChild(p);
    return;
  }
  for (const m of room.chat) {
    const row = document.createElement('div');
    row.className = 'rc-line' + (m.id === room.you?.id ? ' mine' : '');
    const time = document.createElement('span');
    time.className = 'rc-time';
    time.textContent = chatTime(m.at);
    const dot = document.createElement('span');
    dot.className = 'room-dot';
    dot.style.background = PEER_COLORS[m.color % PEER_COLORS.length];
    const who = document.createElement('b');
    who.textContent = m.nick || t('名前なし');
    const text = document.createElement('span');
    text.textContent = m.text;
    chatTrText(m, text);
    row.append(time, dot, who, text);
    log.appendChild(row);
  }
  if (atBottom) log.scrollTop = log.scrollHeight;
}

// チャットの翻訳（v1.43.0）：ほかの言語の人がいる部屋では、チャットの見出しの「常識の範囲内で！」の代わりに「日本語に翻訳」（画面の言語）を出す。
// 押すと、ほかの言語のメッセージを部屋のサーバーに頼んで（tr。Cloudflare の AI）、訳した文を少し斜めの文字で出す（色は普通の文と同じ）。もう一度押す（「原文を表示」）と元の文に戻る。
// ほかの言語の人ばかりの部屋に入ったときは、はじめから訳す。同じ文の訳は部屋のサーバーが使い回す
const chatTr = new Map(); // `${訳す先}|${文}` → { s: 'run' | 'done' | 'err', out, timer }
let chatTrOn = false; // 訳す（今の部屋の間）
let chatTrDecided = false; // 入ったとき、はじめから訳すかを決めたか
let chatTrQuota = false; // 今日の無料の枠を使い切った
const TR_WAIT_MS = 30_000; // これだけ返事がなければ、訳せなかったことにしてやり直す（サーバーは 1 つの AI を 8 秒まで待ち、3 つまで試す）
const TR_PER_MIN = 35; // 1 分に頼む数（サーバーは 40 まで）
const trQueue = []; // 頼む順（あとに入れたものから）
const trTries = new Map(); // `${訳す先}|${文}` → 訳せなかった回数（v1.43.1。2 回までやり直す）
const trSentAt = [];
let trInflight = 0;
let trPumpTimer = 0;
// 訳すメッセージか（ほかの人の、画面と別の言語の文）
function chatTrInfo(m) {
  if (!m?.text || m.id === room.you?.id) return null;
  const to = getLang();
  const from = guessLang(m.text);
  if (!from || from === to) return null;
  return { from, to, key: `${to}|${m.text}` };
}
// ほかの言語の人がいるか（画面の言語を送ってくる人と、ほかの言語のメッセージで見る）
function chatTrNeeded() {
  const me = getLang();
  if (room.members.some((x) => x.id !== room.you?.id && x.ul && x.ul !== me)) return true;
  return room.chat.some((m) => chatTrInfo(m));
}
// 入ったとき：ほかの人がみんな別の言語なら、はじめから訳す
function chatTrDecide() {
  if (chatTrDecided || !room.active || !room.you?.id) return;
  if (!room.members.some((x) => x.id === room.you.id)) return; // この部屋の一覧がまだ届いていない
  chatTrDecided = true;
  const me = getLang();
  const others = room.members.filter((x) => x.id !== room.you.id);
  const known = others.map((x) => x.ul).filter(Boolean);
  let on = false;
  if (known.length) on = known.every((l) => l !== me);
  else {
    const said = room.chat.filter((m) => m.id !== room.you.id && guessLang(m.text));
    on = said.length > 0 && said.every((m) => chatTrInfo(m));
  }
  if (on) setChatTr(true);
}
function setChatTr(on) {
  chatTrOn = on;
  if (on) chatTrQueueAll();
  else trQueue.length = 0;
  renderRoomChat();
}
function chatTrQueue(m) {
  if (!chatTrOn || chatTrQuota) return;
  const info = chatTrInfo(m);
  if (!info || chatTr.has(info.key) || trQueue.some((x) => x.text === m.text)) return;
  trQueue.push(m);
  trPump();
}
function chatTrQueueAll() {
  for (const m of room.chat.slice(-30)) chatTrQueue(m);
}
function trPump() {
  if (!room.client) return;
  const now = Date.now();
  while (trSentAt.length && now - trSentAt[0] >= 60_000) trSentAt.shift();
  while (trQueue.length && trInflight < 3 && trSentAt.length < TR_PER_MIN && chatTrOn && !chatTrQuota) {
    const m = trQueue.pop(); // 新しいメッセージから
    const info = chatTrInfo(m);
    if (!info || chatTr.has(info.key)) continue;
    if (!room.client.send({ t: 'tr', text: m.text, to: info.to })) { trQueue.push(m); break; }
    trInflight++;
    trSentAt.push(now);
    const st = { s: 'run' };
    st.timer = setTimeout(() => {
      if (chatTr.get(info.key) !== st) return;
      trInflight = Math.max(0, trInflight - 1);
      trFailed(info.key, m);
      trPump();
    }, TR_WAIT_MS);
    chatTr.set(info.key, st);
  }
  if (trQueue.length && chatTrOn && !chatTrQuota && !trPumpTimer) trPumpTimer = setTimeout(() => { trPumpTimer = 0; trPump(); }, 2000);
}
// 訳せなかった（返事が来ない・AI がうまく動かなかった）：少し待って 2 回までやり直す（v1.43.1）。
// サーバーがまだ訳している途中なら、やり直しはその結果を待つだけなので、AI に余分に頼むことはない
function trFailed(key, msg) {
  const n = (trTries.get(key) || 0) + 1;
  trTries.set(key, n);
  if (n > 2 || !msg) { chatTr.set(key, { s: 'err' }); return; }
  chatTr.delete(key);
  setTimeout(() => chatTrQueue(msg), n === 1 ? 4000 : 15_000);
}
// 部屋のサーバーからの訳（頼んだ人にだけ届く）
function chatTrGot(m) {
  if (typeof m?.text !== 'string' || typeof m.to !== 'string') return;
  const key = `${m.to}|${m.text}`;
  const st = chatTr.get(key);
  if (st?.s === 'run') { clearTimeout(st.timer); trInflight = Math.max(0, trInflight - 1); }
  if (typeof m.out === 'string' && m.out) { chatTr.set(key, { s: 'done', out: m.out }); trTries.delete(key); }
  else if (m.err === 'fail') trFailed(key, room.chat.find((x) => x.text === m.text));
  else if (m.err === 'slow') { // 頼みすぎ：少し待ってもう一度
    chatTr.delete(key);
    const msg = room.chat.find((x) => x.text === m.text);
    if (msg) setTimeout(() => chatTrQueue(msg), 5000);
  } else {
    chatTr.set(key, { s: 'err' });
    if (m.err === 'quota' && !chatTrQuota) {
      chatTrQuota = true;
      trQueue.length = 0;
      toast(t('今日はもう訳せません'), 3000, 'info');
    }
  }
  renderRoomChat();
  trPump();
}
// メッセージの文：訳してあれば、訳した文を少し斜めの文字で
function chatTrText(m, span) {
  if (!chatTrOn) return;
  const info = chatTrInfo(m);
  const st = info && chatTr.get(info.key);
  if (st?.s !== 'done') return;
  slantInto(span, st.out); // 少しだけ斜めに（文字ごとに 7°）
  span.className = 'rc-tx';
  span.title = t('機械翻訳');
}
function setRoomChatOpen(open) {
  settings.roomChatOpen = open;
  saveSettings();
  if (open) room.unread = 0; // 開いたら読んだことにする
  renderRoomChatHead();
  if (open) $('roomChatLog').scrollTop = $('roomChatLog').scrollHeight;
  else $('roomChatInput').blur();
}
// 上の段のどこを押しても畳む・開く（別のウィンドウに出すボタンと、別のウィンドウの中では畳まない）
$('roomChatTr').addEventListener('click', (e) => { e.stopPropagation(); setChatTr(!chatTrOn); });
$('roomChatHead').addEventListener('click', (e) => {
  if (chatPip || e.target.closest('#roomChatPop')) return;
  setRoomChatOpen(!roomChatOpen());
});

// チャットの高さ（v1.41.0）：上の端のつまみを上下にドラッグ。ダブルタップで元の高さに（ゲーム一覧の #panelGrip と同じ）。
// 背の低い画面（スマホの横向き）とそれ以外で、別々に覚える（settings.chatH）。編集画面に入らない分は CSS の max-height で縮む
function applyChatHeight() {
  const h = settings.chatH?.[isShort() ? 'short' : 'tall'];
  const chat = $('roomChat');
  chat.classList.toggle('sized', !!h);
  if (h) chat.style.setProperty('--chat-h', `${h}px`); else chat.style.removeProperty('--chat-h');
}
{
  const grip = $('roomChatGrip');
  let lastDown = 0;
  // いちばん下（新しいメッセージ）を見ていたら、高さが変わっても（つまみ・ゲーム一覧の開け閉め・画面の大きさ）そのまま下に
  const log = $('roomChatLog');
  let atEnd = true;
  log.addEventListener('scroll', () => { atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 24; });
  try { new ResizeObserver(() => { if (atEnd) log.scrollTop = log.scrollHeight; }).observe(log); } catch (_) { /* 古いブラウザ */ }
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const key = isShort() ? 'short' : 'tall';
    const now = performance.now();
    if (now - lastDown < 320) {
      lastDown = 0;
      if (settings.chatH) delete settings.chatH[key];
      saveSettings();
      applyChatHeight();
      return;
    }
    lastDown = now;
    try { grip.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
    const chat = $('roomChat');
    const y0 = e.clientY, h0 = chat.offsetHeight;
    let moved = false;
    grip.classList.add('dragging');
    const move = (ev) => {
      if (!moved && Math.abs(ev.clientY - y0) < 3) return;
      moved = true;
      chat.classList.add('sized');
      chat.style.setProperty('--chat-h', `${Math.round(Math.max(84, h0 - (ev.clientY - y0)))}px`);
    };
    const up = () => {
      grip.classList.remove('dragging');
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      if (!moved) return;
      settings.chatH = { ...(settings.chatH || {}), [key]: chat.offsetHeight }; // 見えている高さ（上下の限りで止まった高さ）
      saveSettings();
      applyChatHeight();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });
  window.addEventListener('resize', applyChatHeight);
  applyChatHeight();
}

// ---- チャットを別のウィンドウに出す（v1.32.0）：本人「3 です。パソコンでの Chromium 系に対応して。僕は Brave 使ってます」。
// パソコンの Chrome・Edge・Brave など（Document Picture-in-Picture がある Chromium）だけ、「常識の範囲内で！」の右にボタン。
// ほかのウィンドウより上に出る小さなウィンドウへ #roomChat をそのまま移す（書きかけ・一覧・ボタンの動きはそのまま）。
// ウィンドウを閉じると元の場所（編集画面の右下）に戻す。部屋を抜けたら閉じる
const canChatPip = !isTouch && 'documentPictureInPicture' in window;
$('roomChatPop').hidden = !canChatPip;
let chatHome = null; // 戻す場所
async function openChatPip() {
  if (chatPip || !canChatPip || !room.active) return;
  let w;
  try {
    w = await window.documentPictureInPicture.requestWindow({ width: 340, height: 440 });
  } catch (e) {
    console.error('chat pip', e);
    toast(t('チャットを別のウィンドウに出せませんでした'), 3000, 'info');
    return;
  }
  const d = w.document;
  // 見た目：アプリの CSS（index.html の <style> と文字の <link>）と、テーマ・文字の設定を写す
  for (const n of document.querySelectorAll('style, link[rel="stylesheet"]')) d.head.appendChild(n.cloneNode(true));
  const root = document.documentElement;
  d.documentElement.lang = root.lang;
  d.documentElement.className = 'chat-pip';
  if (root.dataset.theme) d.documentElement.dataset.theme = root.dataset.theme;
  const font = root.style.getPropertyValue('--font');
  if (font) d.documentElement.style.setProperty('--font', font);
  d.title = `${t('チャット')} - RHRE Web`;
  const chat = $('roomChat');
  chatHome = { parent: chat.parentNode, next: chat.nextSibling };
  chatPip = w;
  chat.classList.add('in-pip');
  // 管理者への許可の帯（v1.36.0）：チャットの上
  const kb = d.createElement('div');
  kb.id = 'pipKnocks';
  kb.hidden = true;
  d.body.append(kb, chat);
  // 許可が届いたときの音（押したときに用意する。ブラウザは、押す前に音を鳴らせない）
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!chimeCtx && AC) chimeCtx = new AC();
    chimeCtx?.resume();
  } catch (_) { /* 音なしで続ける */ }
  room.unread = 0;
  renderRoomChat();
  renderKnocks();
  $('roomChatLog').scrollTop = $('roomChatLog').scrollHeight;
  w.addEventListener('pagehide', chatPipBack, { once: true });
}
// 別のウィンドウが閉じた：チャットを元の場所に戻す
function chatPipBack() {
  const w = chatPip;
  if (!w) return;
  const chat = w.document.getElementById('roomChat');
  if (confirmHome) closeConfirm(); // ウィンドウの中の確かめは、やめたことにする
  chatPip = null;
  if (chat && chatHome) {
    chat.classList.remove('in-pip');
    chatHome.parent.insertBefore(chat, chatHome.next && chatHome.next.parentNode === chatHome.parent ? chatHome.next : null);
  }
  chatHome = null;
  renderRoomChat();
  if (chatShown()) $('roomChatLog').scrollTop = $('roomChatLog').scrollHeight;
}
function closeChatPip() {
  const w = chatPip;
  if (!w) return;
  chatPipBack();
  try { w.close(); } catch (_) { /* もう閉じている */ }
}
$('roomChatPop').addEventListener('click', (e) => { e.stopPropagation(); openChatPip(); });
const roomChatTimes = []; // 自分が送った時刻（10 秒に 5 回まで。サーバーも同じように数える）
function roomSendChat() {
  const inp = $('roomChatInput');
  const text = [...inp.value.trim()].slice(0, ROOM_CHAT_MAX).join('');
  if (!text || !room.active || !room.client) return;
  const now = Date.now();
  while (roomChatTimes.length && now - roomChatTimes[0] >= 10_000) roomChatTimes.shift();
  if (roomChatTimes.length >= 5) { roomHandlers.chatslow(); return; } // 書いた文は消さない
  if (room.client.send({ t: 'chat', text })) { roomChatTimes.push(now); inp.value = ''; }
}
$('roomChatInput').addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); roomSendChat(); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.blur(); } // 編集に戻る
});

// ---- 曲（第 2 段階）：端末どうしで直接送る（js/songshare.js）。サーバーには曲の名前・大きさ・目印だけ
// 部屋で送るのは「送る形」：.mp4・.mov などの動画なら、音声だけを取り出した .m4a（js/mp4audio.js。音は作り直さないので、
// 読んだ音もタイミングも元の動画と同じ。映像のぶん、ずっと小さく速く届く）。ほかの曲はファイルそのまま。
// 部屋の曲の目印（hash）は、送る形の目印。受け取った人は、受け取ったもの（＝送る形）をそのまま、また送れる
const SONG_SHARE_V = 2; // 目印の作り方の版（v1.23.1 から送る形の目印。前に保存した目印は作り直す）
const songShareForms = new WeakMap(); // 曲のバイト列 → { bytes, ext, name, hash }
function songShareForm(mf) {
  if (mf.fromRoom) return { bytes: mf.bytes, ext: mf.extension, name: mf.filename, hash: mf.hash };
  let f = songShareForms.get(mf.bytes);
  if (!f) {
    const audio = extractMp4Audio(mf.bytes);
    f = audio
      ? { bytes: audio, ext: 'm4a', name: `${String(mf.filename || 'music').replace(/\.[^.]+$/, '')}.m4a` }
      : { bytes: mf.bytes, ext: mf.extension, name: mf.filename };
    songShareForms.set(mf.bytes, f);
  }
  return f;
}
const songNeedsHash = (mf) => !!mf && !mf.fromRoom && (!mf.hash || mf.hashV !== SONG_SHARE_V);
async function ensureSongHash(mf) {
  if (!songNeedsHash(mf)) return mf.hash;
  const f = songShareForm(mf);
  if (!f.hash) f.hash = await songHash(f.bytes);
  mf.hash = f.hash;
  mf.hashV = SONG_SHARE_V;
  return mf.hash;
}

// 部屋の情報（公開・番号・締める・名前・許可なしで入れる・音楽の開始位置は管理者だけ・トラックの数のお願いを受けない）
function roomInfoOf(info) {
  return { public: !!info.public, num: info.num || 0, locked: !!info.locked, title: info.title || '', free: !!info.free, lockStart: !!info.lockStart, noAskTracks: !!info.noAskTracks,
    // 部屋のサーバーが「トラックの数のお願いを受けない」を知っているか（前のサーバーでは、スイッチを出さない）
    noAskKnown: info.noAskTracks !== undefined,
    // 部屋のサーバーがカスタム効果音を扱えるか（v1.54.0。前のサーバーでは、効果音を載せない）
    snd: !!info.snd };
}
// 管理者が「音楽の開始位置は管理者だけ」にしていて、自分は管理者ではない（v1.27.0）
const roomStartLocked = () => !!(room.active && room.info.lockStart && !room.you?.host);
const roomStartLockedToast = () => toast(t('音楽の開始位置は、管理者だけが動かせます（管理者の設定）'), 3500, 'info');

// 部屋の曲と別のファイル（同じ曲を自分で選んだときなど）を使うときは、曲の始まりを部屋の曲に合わせる（この端末だけ。v1.27.0）。
// 部屋の曲の情報には、送った人の端末での曲の始まり（on：音の始まり＋mp3 の遅れ、秒）が入っている。
// 同じファイルなら、iPhone の Safari と PC の Chrome でも曲の始まりは同じ（試しで 0.1ms までいっしょ）
function songOnsetSec(buf) {
  if (buf.rhreOnsetSec == null) buf.rhreOnsetSec = detectOnset(buf) + (buf.rhreLeadRaw ?? buf.rhreLeadIn ?? 0);
  return buf.rhreOnsetSec;
}
function roomAlignSong() {
  if (!musicBuf) return;
  if (musicBuf.rhreLeadRaw == null) musicBuf.rhreLeadRaw = musicBuf.rhreLeadIn || 0;
  const raw = musicBuf.rhreLeadRaw;
  const s = room.active ? room.song : null;
  let lead = raw;
  if (s && musicFile && !musicFile.fromRoom && musicFile.hash !== s.hash && Number.isFinite(s.on)) {
    const d = s.on - songOnsetSec(musicBuf);
    // 長さが大きくちがう（別の曲らしい）ときと、3 秒より大きくずれるときは合わせない
    const sameLen = !Number.isFinite(s.dur) || Math.abs(musicBuf.duration - s.dur) <= 5 + Math.abs(d);
    if (Math.abs(d) >= 0.003 && Math.abs(d) <= 3 && sameLen) lead = raw + d;
  }
  if (lead === musicBuf.rhreLeadIn) return;
  musicBuf.rhreLeadIn = lead;
  view.dirty = true;
  if (lead !== raw) toast(t('部屋の曲と別のファイルなので、曲の始まりを部屋の曲に合わせました（{s} 秒）', { s: `${lead > raw ? '+' : ''}${(lead - raw).toFixed(3)}` }), 4000, 'info');
}

function roomSetSong(song) {
  const prev = room.song;
  if ((song?.hash || '') !== (prev?.hash || '')) {
    // 部屋の曲がほかの曲に替わったとき、前の部屋の曲を使っていた人は（自分で選んだファイルでも）新しい部屋の曲に替える（v1.28.1。
    // 曲を読み込むと部屋の曲になるようにしたので、前の曲を送った人もそのままにならないように）。前の部屋の曲と別の曲を使っている人はそのまま
    const hadPrev = !!(prev && musicFile && !musicFile.fromRoom && musicFile.hash && musicFile.hash === prev.hash);
    room.get = { busy: false, pct: 0, phase: '', failed: false, tried: new Set(), wait: new Map(), want: hadPrev };
  }
  room.song = song || null;
}

// 今この端末から送れる曲（部屋の曲と同じものを持っているとき）
function roomGetSong() {
  if (!musicFile?.hash || songNeedsHash(musicFile) || !room.song || musicFile.hash !== room.song.hash) return null;
  return { hash: musicFile.hash, bytes: songShareForm(musicFile).bytes };
}

// 部屋の曲を持っていなければ、持っている人から受け取る（だめなら別の人。だれからもだめなら、自分で選んでもらう）
// 「混んでいる」と断られた人には、少し待ってから頼み直す（v1.40.0。それまでは、だめだった人にしていた）
const SONG_BUSY_TRIES = 20; // 混んでいる人に頼み直す回数（2〜4 秒おきなので、1 分くらい）
const SONG_STUCK_MS = 45_000; // 念のため：「つないでいます」のままこれより長いときは、その受け取りをあきらめて頼み直す（v1.40.1）
async function roomCheckSong() {
  const s = room.song;
  if (!s || !room.active || !room.client) return;
  if (room.get.busy) {
    if (!(room.get.phase === 'connect' && Date.now() - room.get.busyAt > SONG_STUCK_MS)) return;
    room.get.busy = false;
    room.get.run = (room.get.run || 0) + 1; // 前の受け取りの結果は使わない
  }
  if (songNeedsHash(musicFile)) await ensureSongHash(musicFile).catch(() => '');
  // 部屋のサーバーにつなぎ直すと、同じ曲でも room.song が新しいものになるので、曲は目印で比べる（v1.40.1）
  if (room.song?.hash !== s.hash) return;
  roomAlignSong();
  if (musicFile?.hash === s.hash) {
    if (room.sentHave !== s.hash) { room.client.send({ t: 'have', hash: s.hash }); room.sentHave = s.hash; }
    room.get.failed = false;
    room.get.phase = '';
    renderRoomUi();
    return;
  }
  // 自分で選んだ別の曲を使っているときは、勝手に替えない（「部屋の曲を受け取る」を押したときだけ）。曲の始まりは部屋の曲に合わせる
  if (musicFile && !musicFile.fromRoom && !room.get.want) { renderRoomUi(); return; }
  if (!room.share) { roomSongFailed(); return; }
  const g = room.get;
  const holders = room.members.filter((m) => m.has === s.hash && m.id !== room.you?.id && !g.tried.has(m.id));
  if (!holders.length) { g.phase = ''; if (g.tried.size) roomSongFailed(); return; }
  const now = Date.now();
  const ready = holders.filter((m) => !((g.wait.get(m.id)?.at || 0) > now));
  if (!ready.length) {
    // 持っている人がみんな混んでいる：いちばん早く頼み直せる時まで待つ
    const next = Math.min(...holders.map((m) => g.wait.get(m.id)?.at || now));
    if (g.phase !== 'wait') { g.phase = 'wait'; renderRoomUi(); }
    clearTimeout(g.timer);
    g.timer = setTimeout(roomCheckSong, Math.max(200, next - now));
    return;
  }
  // 部屋を作った人ばかりに頼まないよう、受け取り済みの人がいればその中から
  const others = ready.filter((m) => m.id !== s.by);
  const pool = others.length ? others : ready;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const run = g.run = (g.run || 0) + 1; // この受け取りの番号（あきらめた受け取りの結果を使わないため）
  const mine = () => g.run === run;
  // 曲が替わった（g が新しくなった）・部屋を抜けた
  const gone = () => room.get !== g || room.song?.hash !== s.hash || !room.active;
  g.busy = true;
  g.busyAt = Date.now();
  g.failed = false;
  g.pct = 0;
  g.phase = 'connect';
  renderRoomUi();
  setTimeout(roomCheckSong, SONG_STUCK_MS + 1000); // 止まっていたら、ここで頼み直す
  try {
    const bytes = await room.share.fetch(pick.id, s.hash, (p) => { if (mine()) { g.pct = p; roomProgressUi(); } }, () => { if (mine()) { g.phase = 'recv'; renderRoomUi(); } });
    if (!mine()) return;
    // v1.40.0 までは、ここと下で room.song が新しいもの（つなぎ直したとき）だと busy のまま戻り、
    // ずっと「つないでいます」のままになっていた
    if (gone()) { g.busy = false; return; }
    if ((await songHash(bytes)) !== s.hash) throw new Error('hash');
    if (!mine()) return;
    if (gone()) { g.busy = false; return; }
    await roomUseSong(bytes, s);
    g.busy = false;
    g.phase = '';
    room.client?.send({ t: 'have', hash: s.hash });
    room.sentHave = s.hash;
    toast(t('曲が届きました：{f}', { f: s.name }), 3000, 'info');
    renderRoomUi();
  } catch (e) {
    if (!mine()) return;
    g.busy = false;
    if (gone()) return;
    if (e?.message === 'busy') {
      const w = g.wait.get(pick.id) || { n: 0, at: 0 };
      w.n++;
      w.at = Date.now() + 2000 + Math.random() * 2000;
      g.wait.set(pick.id, w);
      if (w.n >= SONG_BUSY_TRIES) g.tried.add(pick.id);
    } else g.tried.add(pick.id);
    setTimeout(roomCheckSong, 300);
  }
}

// 受け取れなかった曲を、もう一度、持っている人みんなに頼み直す
// （アプリに戻ってきたときも。裏にしている間に届かなかったことがあるため）
document.addEventListener('visibilitychange', () => { if (!document.hidden && room.active) { if (room.get.failed) roomRetrySong(); else roomCheckSong(); } });
function roomRetrySong() {
  if (!room.song || room.get.busy) return;
  room.get.tried.clear();
  room.get.wait.clear();
  room.get.failed = false;
  room.get.phase = '';
  roomCheckSong();
  renderRoomUi();
}

function roomSongFailed() {
  if (room.get.failed) return;
  room.get.failed = true;
  room.get.phase = '';
  toast(t('曲が届きませんでした。メニューの「音楽を選ぶ」で、同じ曲（{f}）を選んでください', { f: room.song?.name || '' }), 6000, 'info');
  renderRoomUi();
}

// 届いた曲を使う（音楽の開始位置は部屋のものをそのまま使う。端末には保存しない）
async function roomUseSong(bytes, s) {
  const buf = await engine.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  buf.rhreLeadIn = rhreMusicLeadIn(bytes, buf);
  if (mode !== 'stopped') stopPlayback();
  musicFile = { bytes, filename: s.name || `music.${s.ext || 'mp3'}`, extension: s.ext || 'mp3', fromRoom: true, hash: s.hash, hashV: SONG_SHARE_V };
  musicBuf = buf;
  remix.musicPresent = true;
  view.dirty = true;
}

// 自分の曲を、部屋の曲として送る。最初の 1 回だけ「送ってもよい曲だけ」と確かめる
async function roomShareSong(ok) {
  if (!musicFile || musicFile.fromRoom || !room.active) return;
  if (!ok && !room.shareAsked) {
    confirmBox(t('曲を送る'), t('この曲（{f}）を部屋の人に送ります。送るのは、送ってもよい曲だけにしてください。', { f: musicFile.filename }), t('送る'), () => roomShareSong(true));
    return;
  }
  room.shareAsked = true;
  await ensureSongHash(musicFile);
  // 送る形（動画なら音声だけの .m4a）の名前・大きさで知らせる
  const form = songShareForm(musicFile);
  room.client?.send({ t: 'song', song: { hash: musicFile.hash, name: form.name, ext: form.ext, size: form.bytes.byteLength, on: musicBuf ? songOnsetSec(musicBuf) : undefined, dur: musicBuf?.duration } });
  room.sentHave = musicFile.hash;
}

// みんなで編集の部屋で自分の曲を読み込んだら、部屋の曲にして送るか聞く（v1.28.1。本人「曲を読み込んだら自動的に部屋の曲になるように。
// 曲を読み込んだ時に「送りますか？」っていう警告を挟んで」）。部屋の曲と同じ曲なら聞かない。
// 管理者でない人は、送ると答えたら管理者に許可をお願いする（許可されたら送る）。どちらを選んでも、そのあと next（テンポを聞く）へ
async function roomOfferSong(next) {
  const mf = musicFile;
  if (!room.active || !room.client || !mf || mf.fromRoom || guide.on || (room.ev && !room.you?.host)) { next(); return; }
  if (room.song) {
    await ensureSongHash(mf).catch(() => '');
    if (musicFile !== mf) return;
    if (mf.hash && mf.hash === room.song.hash) { next(); return; }
  }
  const host = !!room.you?.host || (room.grants.song || 0) > Date.now();
  const msg = t('この曲（{f}）を部屋の曲にして、部屋の人に送りますか？送るのは、送ってもよい曲だけにしてください。', { f: mf.filename })
    + (host ? '' : t('（部屋の曲を決めるのは管理者なので、管理者に許可をお願いします）'));
  confirmBox(t('曲を送る'), msg, host ? t('送る') : t('お願いする'), () => {
    room.shareAsked = true;
    if (host) {
      if (!room.you?.host) delete room.grants.song;
      roomShareSong(true);
    } else {
      room.pendingRun = { kind: 'song', go: () => roomShareSong(true), gesture: false };
      room.client?.ask('song');
      toast(t('管理者に許可をお願いしました'), 3000, 'info');
    }
    next();
  }, () => next(), t('送らない'));
  confirmCancelAction = () => next(); // 左上の × で閉じたときも、テンポを聞く方へ進む
}

// ---- 部屋の画像（v1.30.0。本人「ミニゲームのプレイ画面とかを写したりしたかった」→「管理者の許可方式にしよっかな。管理者が画像を
// プレビューするみたいな。大量に送られてきた時のために、判断が必要な画像を新しいポップアップでリスト形式に表示して、許可、拒否を選ぶ」）。
// 画像のブロック・ゲームの表示の画像を、部屋の曲と同じく端末どうしで直接送る（サーバーには名前・中身の目印・大きさだけ）。
// 合言葉の部屋と管理者の画像は、すぐみんなに届く。公開の部屋で管理者でない人が置いた画像は、管理者が見て許可するまで、ほかの人には届かない。
// 受け取った画像は、中身の目印（SHA-256）が合うものだけ使う。許可待ちの画像は、管理者にだけ送る（roomGetImage）
const IMG_JOBS = 2; // 同時に受け取る相手の数
const IMG_SIZE_MAX = 5_000_000; // 部屋に載せる画像の大きさ（サーバーと同じ）
const imgHashOf = new WeakMap(); // 画像のバイト → 中身の目印
function localImage(k) { return extraFiles.find((f) => f.name === `${k}.png`)?.data || null; }
// 今のリミックスが使っている画像の名前（画像のブロックと、ゲームの表示のブロックの自分で決めた画像）
function usedTexKeys() { return new Set(remix.entities.map((e) => (e.type === DISPLAY_TYPE ? displayOf(e).texHash : e.extra?.texHash)).filter(Boolean)); }
async function imageHash(bytes) {
  let c = imgHashOf.get(bytes);
  if (!c) { c = await songHash(bytes); imgHashOf.set(bytes, c); }
  room.imgByC.set(c, bytes);
  return c;
}
function roomImgSoon(ms = 300) {
  clearTimeout(room.imgTimer);
  room.imgTimer = setTimeout(() => { roomSyncImages().catch((e) => console.error(e)); }, ms);
}
// 管理者に見せる許可待ち（ほかの人が載せたもの。画像のあとに効果音。フォルダは目次と包みをまとめて 1 つ：{ snd, pack, k, xs, by, nick, size }）
function roomImgPending() {
  if (!room.you?.host) return [];
  const me = room.you.id;
  const out = room.imgs.filter((x) => !x.ok && x.by !== me);
  const packs = new Map();
  for (const x of room.snds) {
    if (x.ok || x.by === me) continue;
    if (!x.pk) { out.push(x); continue; }
    let g = packs.get(x.pk);
    if (!g) { g = { snd: true, pack: x.pk, k: `pack:${x.pk}`, xs: [], by: x.by, nick: x.nick, size: 0 }; packs.set(x.pk, g); out.push(g); }
    g.xs.push(x);
    g.size += x.size;
  }
  return out;
}
// 見本・返事待ちの鍵（画像の名前と効果音の datamodel が同じでも分ける）
const rk = (x) => (x.snd ? `s:${x.k}` : x.k);

// 自分の画像を部屋に載せ、部屋の画像で持っていないものを受け取る
async function roomSyncImages() {
  if (room.ev) return; // イベントでは画像は送らない
  if (!room.active || !room.client || room.reconnecting || !remix) return;
  const known = new Set(room.imgs.map((x) => x.k));
  const add = [];
  for (const k of usedTexKeys()) {
    if (known.has(k) || room.imgSent.has(k)) continue;
    const bytes = localImage(k);
    if (!bytes || bytes.byteLength > IMG_SIZE_MAX) continue;
    const c = await imageHash(bytes);
    if (room.imgNo.has(c) || !room.active) continue;
    add.push({ k, c, size: bytes.byteLength });
  }
  if (add.length) {
    for (const x of add) room.imgSent.add(x.k);
    room.client.img(add);
  }
  await roomSyncSounds();
  roomFetchImages();
}

function roomFetchImages() {
  if (!room.active || !room.client || room.reconnecting) return;
  const me = room.you?.id;
  const isHost = !!room.you?.host;
  // もう持っている中身は、そのまま使う
  for (const x of room.imgs) {
    const b = room.imgByC.get(x.c);
    if (!b) continue;
    if (x.ok) { if (!localImage(x.k)) roomInstallImage(x.k, b); }
    else if (isHost && x.by !== me) roomSetPreview(x.k, b);
  }
  for (const x of room.snds) {
    if (x.pk) continue; // フォルダは roomPackTick
    const b = room.imgByC.get(x.c);
    if (!b) continue;
    if (x.ok) { if (!remix.db.get(x.k)) roomInstallSound(x, b); }
    else if (isHost && x.by !== me) roomSetSndPreview(x, b);
  }
  // 受け取るもの：頼む人ごとに、中身の目印をまとめる
  const ids = room.members.map((m) => m.id);
  const hostId = room.members.find((m) => m.host)?.id;
  const jobs = new Map();
  const plan = (c, order) => {
    const tried = room.imgTried.get(c);
    const who = order.find((id) => id && id !== me && ids.includes(id) && !tried?.has(id));
    if (!who) return false;
    if (!jobs.has(who)) jobs.set(who, []);
    if (!jobs.get(who).includes(c)) jobs.get(who).push(c);
    return true;
  };
  let changed = false;
  for (const x of [...room.imgs, ...room.snds]) {
    if (x.pk || room.imgByC.has(x.c) || room.imgFetching.has(x.c)) continue;
    if (x.snd && x.ok && remix.db.get(x.k)) continue; // 同じ効果音をもう持っている
    if (x.ok) {
      // 載せた人・管理者を先に、あとは受け取った人の中から（ばらばらの順で）
      const rest = ids.filter((id) => id !== x.by && id !== hostId).sort(() => Math.random() - 0.5);
      if (room.share) plan(x.c, [x.by, hostId, ...rest]);
    } else if (isHost && x.by !== me && !room.prev.has(rk(x))) {
      // 許可待ち：持っているのは載せた人だけ
      if (!room.share || !plan(x.c, [x.by])) { room.prev.set(rk(x), { failed: true }); changed = true; }
    }
  }
  if (changed) renderImgOk();
  for (const [who, cs] of jobs) {
    if (room.imgJobs >= IMG_JOBS) break;
    room.imgJobs++;
    for (const c of cs) room.imgFetching.add(c);
    const checks = [];
    room.share.fetchImages(who, cs, (c, bytes) => { checks.push(roomGotImage(c, bytes)); })
      .catch(() => new Set())
      .then(async () => {
        await Promise.all(checks);
        room.imgJobs = Math.max(0, room.imgJobs - 1);
        for (const c of cs) {
          room.imgFetching.delete(c);
          if (!room.imgByC.has(c)) {
            if (!room.imgTried.has(c)) room.imgTried.set(c, new Set());
            room.imgTried.get(c).add(who);
          }
        }
        roomImgSoon(300); // 届かなかったものは、ほかの人に頼む
      });
  }
  roomPackTick();
}

// 届いた画像（中身の目印が合うものだけ使う）
async function roomGotImage(c, bytes) {
  if (!room.active || (await songHash(bytes).catch(() => '')) !== c) return;
  imgHashOf.set(bytes, c);
  room.imgByC.set(c, bytes);
  const me = room.you?.id;
  for (const x of room.imgs) {
    if (x.c !== c) continue;
    if (x.ok) await roomInstallImage(x.k, bytes);
    else if (room.you?.host && x.by !== me) roomSetPreview(x.k, bytes);
  }
  for (const x of room.snds) {
    if (x.pk || x.c !== c) continue;
    if (x.ok) await roomInstallSound(x, bytes);
    else if (room.you?.host && x.by !== me) roomSetSndPreview(x, bytes);
  }
}
// 許可された画像を、このリミックスの画像にする（保存するファイルにも入る）
async function roomInstallImage(k, bytes) {
  if (localImage(k)) return;
  extraFiles.push({ name: `${k}.png`, data: bytes });
  await addTextureImage(k, bytes);
  view.dirty = true;
}
function roomSetPreview(k, bytes) {
  if (room.prev.get(k)?.url) return;
  room.prev.set(k, { url: URL.createObjectURL(new Blob([bytes], { type: 'image/png' })) });
  renderImgOk();
}
// ---- 部屋のカスタム効果音（v1.54.0。本人「みんなで編集で、カスタム音声を送る機能を作ってください」→ 置いた音だけ・
// 公開の部屋は管理者が聞いて許可（画像と同じ）・届いた音は自分の「カスタム」に残す）。
// 置いたカスタム効果音のブロック 1 つ（datamodel）ごとに、その音と、鳴らすのに要る定義（パターンなら中のキューも）を 1 つにまとめて送る。
// まとめ方：「RWS1」・頭の長さ（4 バイト）・頭（JSON：k・kind・名前・定義・files）・ファイルの中身を順に。
// kind：web（1 つずつ入れた音。custom_web）／ dir（data.json の無いフォルダ）／ json（data.json のあるフォルダ）。
// 受け取った人は、同じ形で自分のカスタムに入れる（同じフォルダがあれば、そこに足す）。もう持っている datamodel は受け取らない
const SND_SIZE_MAX = 10_000_000; // 1 つの大きさ（部屋のサーバーと同じ）
const SND_MAGIC = [0x52, 0x57, 0x53, 0x31]; // RWS1
const sndPackMemo = new WeakMap(); // データベースの効果音 → Promise<{ c, bytes } | null>
let sndInstallChain = Promise.resolve(); // 受け取った効果音を 1 つずつ入れる

// 今のリミックスに置いてあるカスタム効果音（datamodel）
function usedCustomKeys() { return new Set(remix.entities.filter((e) => e.o?.game?.isCustom).map((e) => e.id)); }

async function roomSyncSounds() {
  if (!room.info.snd || !room.active || !room.client || room.reconnecting || !remix) return;
  const known = new Map(room.snds.map((x) => [x.k, x]));
  const add = [];
  const packGames = new Map(); // フォルダごと入れたゲーム（ゲームの ID → ゲーム）
  for (const k of usedCustomKeys()) {
    const g = remix.db.get(k)?.game;
    if (g && g.id !== CUSTOM_GAME_ID && g.folder != null) { packGames.set(g.id, g); continue; }
    if (room.sndSent.has(k)) continue;
    const x = known.get(k);
    // 部屋にもうある：同じ中身を持っていれば、ほかの人に送れるようにしておく
    if (x && room.imgByC.has(x.c)) continue;
    const p = await sndPackOf(remix.db.get(k));
    if (!p || p.bytes.byteLength > SND_SIZE_MAX || !room.active) continue;
    if (x) { if (x.c === p.c) room.imgByC.set(p.c, p.bytes); continue; }
    if (room.sndNo.has(p.c)) continue;
    room.imgByC.set(p.c, p.bytes);
    add.push({ k, c: p.c, size: p.bytes.byteLength });
  }
  for (const [gid, g] of packGames) {
    const ik = `pack:${gid}`;
    if (room.sndSent.has(ik)) continue;
    const x = known.get(ik);
    if (x && (room.imgByC.has(x.c) || room.sndIdx.get(gid)?.c === x.c)) continue; // 部屋にもうある（同じ目次を持っている）
    const plan = await packPlanOf(g);
    if (!plan || !room.active) continue;
    if (plan.tooBig) {
      if (!room.packWarned.has(gid)) { room.packWarned.add(gid); toast(t('「{name}」は大きすぎるので、部屋の人に送れません（フォルダは {n}MB まで）', { name: g.name, n: PACK_MAX / 1_000_000 }), 4500, 'info'); }
      continue;
    }
    // 同じフォルダがもう部屋にある：中身が同じなら、自分もほかの人に送れるようにしておく
    if (x) { if (x.c === plan.idx.c) packRegister(plan); continue; }
    if (room.sndNo.has(plan.idx.c)) continue;
    packRegister(plan);
    add.push({ k: ik, c: plan.idx.c, size: plan.idx.bytes.byteLength }, ...plan.parts.map((pt, i) => ({ k: `pack:${gid}#${i}`, c: pt.c, size: pt.n })));
  }
  if (add.length && room.active && room.client) {
    for (const x of add) room.sndSent.add(x.k);
    // サーバーは 1 回に 50 個まで受け取る（v1.56.0 より前は、それより多いと残りが載らなかった）
    for (let i = 0; i < add.length; i += 50) room.client.snd(add.slice(i, i + 50));
  }
}

// ---- 部屋のカスタム効果音が全部届いているかを、2 分ごとに確かめる（v1.56.0。本人「数分おきにカスタム効果音がちゃんと全て受信されているか
// 確認するシステムを作り、抜けているところがあったら読み込み直すようにしてください。」）
// ・載せたのに部屋の一覧に入っていない効果音（サーバーが受け取れなかった）は、載せ直す
// ・まだ受け取れていない効果音・フォルダの目次と包みは、前につながらなかった相手にも頼み直す
// ・入れたはずのフォルダの音が足りなければ、その包みを受け取り直す
// ・置いてあるカスタム効果音で、音が読めていないものは、読み直す
const ROOM_SND_CHECK_MS = 2 * 60_000;
function roomSndCheck() {
  if (room.ev || !room.info.snd || !room.active || !room.client || room.reconnecting || !remix) return Promise.resolve();
  const inRoom = new Set(room.snds.map((x) => x.k));
  for (const k of [...room.sndSent]) if (!inRoom.has(k)) room.sndSent.delete(k);
  for (const x of room.snds) if (!room.imgByC.has(x.c)) room.imgTried.delete(x.c);
  // 受け取った音を入れ終わってから比べる
  const job = sndInstallChain.then(async () => {
    if (!room.active || !remix) return;
    for (const idx of room.sndIdx.values()) {
      if (!idx.ok) continue;
      const want = packWanted(idx);
      for (const i of want) {
        const pt = idx.head.parts[i];
        if (!room.sndDone.has(pt.c) || room.imgFetching.has(pt.c)) continue;
        room.sndDone.delete(pt.c);
        if (!room.myParts.has(pt.c) && room.imgByC.delete(pt.c)) room.packKeep = Math.max(0, room.packKeep - pt.n);
      }
      idx.want = want;
    }
    const miss = [...remix.allSoundCues().keys()].filter((u) => /^(custom|cpack):/.test(u) && !engine.buffers.has(u));
    if (miss.length) {
      for (const u of miss) engine.failedSounds?.delete(u);
      for (const u of miss.filter((x) => x.startsWith('custom:'))) { const c = customSounds.find((y) => `custom:${y.id}` === u); if (c) await decodeCustom(c); }
      await engine.loadSounds(miss.filter((u) => u.startsWith('cpack:')), remix.db);
      view.dirty = true;
    }
    roomImgSoon(0);
  }).catch((e) => console.error(e));
  sndInstallChain = job;
  return job;
}
setInterval(roomSndCheck, ROOM_SND_CHECK_MS);

function sndPackOf(o) {
  if (!o?.game?.isCustom) return Promise.resolve(null);
  if (!sndPackMemo.has(o)) sndPackMemo.set(o, buildSndPack(o).catch((e) => { console.error(e); return null; }));
  return sndPackMemo.get(o);
}

// 1 つずつ入れた音（custom_web）の 1 つ分。フォルダの音はフォルダごと（buildPackPlan）。
// v1.54.0 の dir・json（ブロック 1 つ分）は、前のバージョンのアプリから届いたときのために、受け取る側（installSndPack）だけ残す
async function buildSndPack(o) {
  const k = o.id;
  if (o.game.id !== CUSTOM_GAME_ID) return null;
  const c = customSounds.find((x) => `${CUSTOM_GAME_ID}/${x.id}` === k);
  if (!c) return null;
  const bytes = encodeSndPack({ k, kind: 'web', name: c.name }, [{ key: c.id, bytes: c.bytes }]);
  return { c: await songHash(bytes), bytes };
}

function encodeSndPack(head, files) {
  const hb = new TextEncoder().encode(JSON.stringify({ ...head, files: files.map((f) => ({ key: f.key, n: f.bytes.byteLength })) }));
  const out = new Uint8Array(8 + hb.length + files.reduce((n, f) => n + f.bytes.byteLength, 0));
  out.set(SND_MAGIC, 0);
  new DataView(out.buffer).setUint32(4, hb.length, true);
  out.set(hb, 8);
  let o = 8 + hb.length;
  for (const f of files) { out.set(f.bytes, o); o += f.bytes.byteLength; }
  return out;
}

// 届いた中身を読む（形がおかしければ null）
function decodeSndPack(bytes) {
  try {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength < 8 || SND_MAGIC.some((b, i) => bytes[i] !== b)) return null;
    const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true);
    if (8 + n > bytes.byteLength || n > 2_000_000) return null;
    const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n)));
    if (!head || typeof head.k !== 'string' || !Array.isArray(head.files) || head.files.length > 500) return null;
    let o = 8 + n;
    const files = [];
    for (const f of head.files) {
      if (typeof f?.key !== 'string' || !Number.isInteger(f.n) || f.n < 0 || o + f.n > bytes.byteLength) return null;
      files.push({ key: f.key, bytes: bytes.slice(o, o + f.n) });
      o += f.n;
    }
    if (o !== bytes.byteLength) return null;
    return { head, files };
  } catch (_) { return null; }
}

// 確認のウィンドウに出す名前
function sndPackName(pk) {
  const h = pk.head;
  if (h.kind === 'json') return String(h.defs?.find((d) => d?.id === h.k)?.name || h.k);
  return String(h.name || h.k);
}

// 許可された効果音を、自分のカスタムに入れる（部屋を抜けても残る）
function roomInstallSound(x, bytes) {
  const job = sndInstallChain.then(async () => {
    if (!room.active || !remix || remix.db.get(x.k)) return;
    const pk = decodeSndPack(bytes);
    if (!pk || pk.head.k !== x.k) return;
    if (!(await installSndPack(pk))) return;
    if (!room.sndToast) {
      room.sndToast = true;
      toast(t('部屋のカスタム効果音を受け取りました。この端末の「カスタム」のタブにも入れたので、部屋を抜けても使えます'), 5000, 'info');
    }
  }).catch((e) => console.error(e));
  sndInstallChain = job;
  return job;
}

async function installSndPack({ head: h, files }) {
  const audio = files.filter((f) => f.key !== 'icon.png');
  const icon = files.find((f) => f.key === 'icon.png')?.bytes || null;
  const pngIcon = icon && icon.byteLength <= 1_000_000 && icon[0] === 0x89 && icon[1] === 0x50 ? icon : null;
  if (h.kind === 'web') {
    const cid = h.k.startsWith(`${CUSTOM_GAME_ID}/`) ? h.k.slice(CUSTOM_GAME_ID.length + 1) : '';
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(cid) || customSounds.some((c) => c.id === cid) || audio.length !== 1) return false;
    const c = { id: cid, name: String(h.name || cid).slice(0, 100), bytes: audio[0].bytes };
    await decodeCustom(c);
    if (!engine.buffers.has(`custom:${cid}`)) return false;
    customSounds.push(c);
    await store.set('customSounds', customSounds);
    buildCustomGame();
    return true;
  }
  let meta = null;
  const writes = [];
  if (h.kind === 'dir') {
    const folder = String(h.folder || '');
    const pre = `cpack:${folder}/`;
    const f = audio[0];
    if (!folder || folder.includes('/') || audio.length !== 1 || !f.key.startsWith(pre)) return false;
    const rel = f.key.slice(pre.length);
    if (!rel || rel.includes('/') || !PACK_AUDIO.test(rel)) return false;
    // この端末で作り直したときに、同じ datamodel になるか
    const base = rel.replace(/\.[^.]+$/, '');
    if (h.k !== `custom_${folder}/${base.endsWith('.loop') ? `${base.slice(0, -5)} - loop` : base}`) return false;
    meta = customPacks.find((m) => m.folder === folder);
    if (meta && meta.json != null) return false; // 同じ名前の data.json のフォルダがある
    if (!meta) { meta = { folder, json: null, files: [], icon: pngIcon, addedAt: Date.now() }; customPacks.push(meta); }
    if (!meta.files.includes(rel)) meta.files.push(rel);
    writes.push([f.key, f.bytes]);
  } else if (h.kind === 'json') {
    const gid = String(h.game?.id || '');
    // 元のゲーム（RHRE-database）と同じ ID のものは入れない（元のゲームの効果音が置き換わらないように）
    if (!/^[^/\s]{1,64}$/.test(gid) || gamesIndex.some((x) => x.id === gid) || gid.startsWith('special') || gid === DISPLAY_GAME_ID || gid === PLAYALONG_GAME_ID) return false;
    const mine = (id) => typeof id === 'string' && (id.startsWith(`${gid}/`) || id.startsWith(`${gid}_`));
    const defs = (Array.isArray(h.defs) ? h.defs : []).filter((d) => d && typeof d === 'object' && mine(d.id)).slice(0, 500);
    if (!defs.some((d) => d.id === h.k)) return false;
    if (audio.some((f) => !f.key.startsWith('cpack:') || !defs.some((d) => f.key === `cpack:${d.id}.${d.fileExtension || 'ogg'}`))) return false;
    meta = customPacks.find((m) => m.folder === gid);
    if (meta && meta.json == null) return false; // 同じ名前の data.json の無いフォルダがある
    let d;
    if (meta) { try { d = parseLenientJSON(meta.json); } catch (_) { return false; } }
    else d = { id: gid, name: String(h.game.name || gid).slice(0, 100), series: typeof h.game.series === 'string' ? h.game.series : 'other', objects: [] };
    if (!meta && typeof h.game.group === 'string') d.group = h.game.group;
    if (!meta && h.game.noDisplay) d.noDisplay = true;
    if (!Array.isArray(d.objects)) d.objects = [];
    const star = (v) => (typeof v === 'string' ? v.split('*').join(String(d.id || gid)) : v);
    const have = new Set(d.objects.map((o) => star(o?.id)));
    const add = defs.filter((x) => !have.has(x.id));
    if (!add.length) return false;
    d.objects.push(...add);
    if (!meta) { meta = { folder: gid, json: '', files: [], icon: pngIcon, addedAt: Date.now() }; customPacks.push(meta); }
    meta.json = JSON.stringify(d, null, 2);
    for (const f of audio) {
      writes.push([f.key, f.bytes]);
      const rel = f.key.startsWith(`cpack:${gid}/`) ? f.key.slice(gid.length + 7) : null;
      if (rel && !meta.files.includes(rel)) meta.files.push(rel);
    }
  } else return false;
  writes.push(['customPacks', customPacks]);
  try { await store.putMany(writes); } catch (e) { storeFailed('customPacks', e); }
  buildCustomPacks();
  await refreshCustomInRemix();
  if (currentTab === 'custom' && !$('search').value) renderGrid();
  return true;
}

// ---- フォルダごと送る（v1.55.0。本人「相手がフォルダごと入れてたら、フォルダごと送るようにして。パターンひとつとかでもなく。全部送る。
// 重くなんない程度の量を一度に。」）。フォルダのブロックを 1 つでも置いたら、そのフォルダの音を全部送る。
// 目次（kind: pack。k は pack:ゲームの ID）：名前など・data.json の定義（全部）・包みの一覧（中身の目印・大きさ・入っているファイル）・アイコン。
// 包み（kind: packpart。k は pack:ゲームの ID#番号）：ファイルを決まった順に並べて PACK_PART くらいずつに分けたもの。
// 受け取る人は目次を見て、持っていないファイルの入った包みだけを、1 つずつ受け取る（置いてあるブロックの音の包みを先に）。
// 包みが届くたびに自分の「カスタム」に入れる（data.json の定義は、ファイルがそろったキューと、中身がそろったものから足す）。
// 送る人は包みを持ち続けず、頼まれたら端末の保存から作り直す（同じ中身になるか目印で確かめる）。
// 届いた包みは、ほかの人にも送れるように PACK_KEEP_MAX まで持っておく
const PACK_PART = 4_000_000; // 1 つの包みの大きさのめやす
const PACK_FILE_MAX = 9_500_000; // これより大きいファイルは送らない（部屋のサーバーの 1 つの上限が 10MB）
const PACK_MAX = 100_000_000; // 1 つのフォルダ
const PACK_KEEP_MAX = 40_000_000;
const packPlanMemo = new WeakMap(); // ゲーム → Promise<{ gid, head, idx: { c, bytes }, parts } | { tooBig } | null>
const packPartHead = (gid, i) => ({ k: `pack:${gid}#${i}`, kind: 'packpart', of: gid });
const byStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // 端末の言語によらない並び
const packHas = (key) => packFileKeys.has(String(key).toLowerCase());

function starDef(raw, star) {
  const def = { ...raw, id: star(raw.id) };
  if (Array.isArray(raw.cues)) def.cues = raw.cues.map((c) => ({ ...c, id: star(c?.id) }));
  if (raw.introSound) def.introSound = star(raw.introSound);
  if (raw.endingSound) def.endingSound = star(raw.endingSound);
  if (raw.intervals && typeof raw.intervals === 'object') def.intervals = Object.fromEntries(Object.entries(raw.intervals).map(([r, v]) => [r, star(v)]));
  return def;
}

function packPlanOf(g) {
  if (!packPlanMemo.has(g)) packPlanMemo.set(g, buildPackPlan(g).catch((e) => { console.error(e); return null; }));
  return packPlanMemo.get(g);
}

async function buildPackPlan(g) {
  const meta = customPacks.find((m) => m.folder === g.folder);
  if (!meta) return null;
  const gid = g.id;
  let d = null, keys;
  if (meta.json == null) keys = meta.files.filter((f) => !f.includes('/') && PACK_AUDIO.test(f)).sort(byStr).map((f) => `cpack:${meta.folder}/${f}`);
  else {
    d = parseLenientJSON(meta.json);
    keys = [...new Set(g.objects.filter((o) => o.type === 'cue' && typeof o.url === 'string' && o.url.startsWith('cpack:')).map((o) => o.url))].sort(byStr);
  }
  const parts = [];
  let cur = [], curN = 0, total = 0;
  const flush = async () => {
    if (!cur.length) return;
    const bytes = encodeSndPack(packPartHead(gid, parts.length), cur);
    parts.push({ c: await songHash(bytes), n: bytes.byteLength, files: cur.map((f) => f.key) });
    cur = [];
    curN = 0;
  };
  for (const key of keys) {
    const ab = await customRegistry.readFile(key);
    if (!ab || ab.byteLength > PACK_FILE_MAX) continue;
    total += ab.byteLength;
    if (total > PACK_MAX) return { tooBig: true };
    if (cur.length && curN + ab.byteLength > PACK_PART) await flush();
    cur.push({ key, bytes: new Uint8Array(ab) });
    curN += ab.byteLength;
  }
  await flush();
  if (!parts.length) return null;
  const star = (v) => (typeof v === 'string' ? v.split('*').join(gid) : v);
  const head = {
    k: `pack:${gid}`, kind: 'pack',
    game: { id: gid, name: g.name, series: d?.series, group: d?.group, noDisplay: d?.noDisplay },
    dir: meta.json == null ? meta.folder : null,
    defs: d ? (d.objects || []).filter((raw) => raw && typeof raw === 'object').map((raw) => starDef(raw, star)) : null,
    parts,
  };
  const bytes = encodeSndPack(head, meta.icon && meta.icon.byteLength <= 1_000_000 ? [{ key: 'icon.png', bytes: meta.icon }] : []);
  if (bytes.byteLength > SND_SIZE_MAX) return null;
  return { gid, head, idx: { c: await songHash(bytes), bytes }, parts };
}

// 自分のフォルダ：目次は持っておき、包みは頼まれたら作り直す
function packRegister(plan) {
  room.imgByC.set(plan.idx.c, plan.idx.bytes);
  plan.parts.forEach((pt, i) => room.myParts.set(pt.c, { gid: plan.gid, i, keys: pt.files }));
}
async function packPartBytes(c) {
  const mp = room.myParts.get(c);
  if (!mp) return null;
  const files = [];
  for (const key of mp.keys) {
    const ab = await customRegistry.readFile(key);
    if (!ab) return null;
    files.push({ key, bytes: new Uint8Array(ab) });
  }
  const bytes = encodeSndPack(packPartHead(mp.gid, mp.i), files);
  return (await songHash(bytes)) === c ? bytes : null;
}

// 届いた目次が正しい形か
function packIdxOk(h, x) {
  if (!h || h.kind !== 'pack' || h.k !== x.k || typeof h.game?.id !== 'string' || h.game.id !== x.pk || !Array.isArray(h.parts) || !h.parts.length || h.parts.length > 300) return false;
  if (h.parts.some((pt) => !pt || typeof pt.c !== 'string' || !Array.isArray(pt.files) || !pt.files.length || pt.files.some((k) => typeof k !== 'string' || !k.startsWith('cpack:')))) return false;
  const gid = h.game.id;
  if (h.dir != null) {
    const folder = String(h.dir);
    const pre = `cpack:${folder}/`;
    return !!folder && !folder.includes('/') && gid === `custom_${folder}` && h.parts.every((pt) => pt.files.every((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/') && PACK_AUDIO.test(k)));
  }
  // 元のゲーム（RHRE-database）と同じ ID のものは入れない（元のゲームの効果音が置き換わらないように）
  if (!/^[^/\s]{1,64}$/.test(gid) || gamesIndex.some((g) => g.id === gid) || gid.startsWith('special') || gid === DISPLAY_GAME_ID || gid === PLAYALONG_GAME_ID) return false;
  if (!Array.isArray(h.defs) || h.defs.length > 5000) return false;
  // ファイルは、定義にあるキューの音だけ
  const urls = new Set(h.defs.filter((o) => o && typeof o.id === 'string' && (o.type || 'cue') === 'cue').map((o) => `cpack:${o.id}.${o.fileExtension || 'ogg'}`));
  return h.parts.every((pt) => pt.files.every((k) => urls.has(k)));
}

// 今のリミックスのブロック（このフォルダのもの）が鳴らすファイル
function packUsedKeys(idx) {
  const h = idx.head;
  const gid = h.game.id;
  const out = new Set();
  const ids = remix.entities.map((e) => e.id).filter((id) => id.startsWith(`${gid}/`) || id.startsWith(`${gid}_`));
  if (!ids.length) return out;
  if (h.dir != null) {
    const pre = `cpack:${h.dir}/`;
    const names = new Set(ids.map((id) => id.slice(gid.length + 1)));
    for (const pt of h.parts) for (const k of pt.files) {
      const base = k.slice(pre.length).replace(/\.[^.]+$/, '');
      if (names.has(base.endsWith('.loop') ? `${base.slice(0, -5)} - loop` : base)) out.add(k);
    }
  } else {
    const byId = new Map(h.defs.filter((o) => typeof o?.id === 'string').map((o) => [o.id, o]));
    const seen = new Set();
    const visit = (id) => {
      const o = byId.get(id);
      if (!o || seen.has(id)) return;
      seen.add(id);
      if ((o.type || 'cue') === 'cue') out.add(`cpack:${o.id}.${o.fileExtension || 'ogg'}`);
      for (const r of [...(Array.isArray(o.cues) ? o.cues.map((c) => c?.id) : []), ...(o.intervals && typeof o.intervals === 'object' ? Object.values(o.intervals) : []), o.introSound, o.endingSound]) visit(r);
    };
    for (const id of ids) visit(id);
  }
  return out;
}

// 受け取る包み：持っていないファイルが入っているもの（置いてあるブロックの音の包みを先に）
function packWanted(idx) {
  const h = idx.head;
  const meta = customPacks.find((m) => m.folder === (h.dir ?? h.game.id));
  if (meta && (meta.json == null) !== (h.dir != null)) return []; // 同じ名前で、形のちがうフォルダがある
  const used = packUsedKeys(idx);
  const want = [];
  h.parts.forEach((pt, i) => { if (pt.files.some((k) => !packHas(k))) want.push(i); });
  const first = (i) => (h.parts[i].files.some((k) => used.has(k)) ? 0 : 1);
  return want.sort((a, b) => first(a) - first(b) || a - b);
}

// data.json の定義を足す：ファイルがそろったキューと、中で使うものがそろったもの（パターンなど）。足した数を返す
function mergePackDefs(d, defs, gid, present) {
  const star = (v) => (typeof v === 'string' ? v.split('*').join(String(d.id || gid)) : v);
  const have = new Set(d.objects.map((o) => star(o?.id)));
  const mine = (id) => typeof id === 'string' && (id.startsWith(`${gid}/`) || id.startsWith(`${gid}_`));
  const rest = new Map((Array.isArray(defs) ? defs : []).filter((o) => o && typeof o === 'object' && mine(o.id) && !have.has(o.id)).map((o) => [o.id, o]));
  const refs = (o) => [...(Array.isArray(o.cues) ? o.cues.map((c) => c?.id) : []), ...(o.intervals && typeof o.intervals === 'object' ? Object.values(o.intervals) : []), o.introSound, o.endingSound].filter((r) => typeof r === 'string');
  let n = 0;
  for (let more = true; more;) {
    more = false;
    for (const [id, o] of rest) {
      const ready = (o.type || 'cue') === 'cue' ? present.has(`cpack:${o.id}.${o.fileExtension || 'ogg'}`.toLowerCase()) : refs(o).every((r) => have.has(r) || !mine(r));
      if (!ready) continue;
      d.objects.push(o);
      have.add(id);
      rest.delete(id);
      more = true;
      n++;
    }
  }
  return n;
}

// 届いた包み（files。目次だけで定義を足すときは空）を、自分のカスタムに入れる
async function installPackPart(idx, files) {
  const h = idx.head;
  const gid = h.game.id;
  const writes = files.map((f) => [f.key, f.bytes]);
  let meta;
  if (h.dir != null) {
    const folder = String(h.dir);
    meta = customPacks.find((m) => m.folder === folder);
    if (meta && meta.json != null) return false;
    if (!files.length) return false;
    if (!meta) { meta = { folder, json: null, files: [], icon: idx.icon, addedAt: Date.now() }; customPacks.push(meta); }
    for (const f of files) { const rel = f.key.slice(folder.length + 7); if (!meta.files.includes(rel)) meta.files.push(rel); }
  } else {
    meta = customPacks.find((m) => m.folder === gid);
    if (meta && meta.json == null) return false;
    let d;
    if (meta) { try { d = parseLenientJSON(meta.json); } catch (_) { return false; } }
    else {
      d = { id: gid, name: String(h.game.name || gid).slice(0, 100), series: typeof h.game.series === 'string' ? h.game.series : 'other', objects: [] };
      if (typeof h.game.group === 'string') d.group = h.game.group;
      if (h.game.noDisplay) d.noDisplay = true;
    }
    if (!Array.isArray(d.objects)) d.objects = [];
    const present = new Set([...packFileKeys.keys(), ...files.map((f) => f.key.toLowerCase())]);
    const added = mergePackDefs(d, h.defs, gid, present);
    if (!files.length && !added) return false;
    if (!meta) { meta = { folder: gid, json: '', files: [], icon: idx.icon, addedAt: Date.now() }; customPacks.push(meta); }
    meta.json = JSON.stringify(d, null, 2);
    for (const f of files) {
      const rel = f.key.startsWith(`cpack:${gid}/`) ? f.key.slice(gid.length + 7) : null;
      if (rel && !meta.files.includes(rel)) meta.files.push(rel);
    }
  }
  writes.push(['customPacks', customPacks]);
  try { await store.putMany(writes); } catch (e) { storeFailed('customPacks', e); }
  buildCustomPacks();
  packRefreshSoon();
  return true;
}

// 包みが続けて届くので、リミックスの読み直しはまとめて
let packRefreshTimer = 0;
function packRefreshSoon() {
  clearTimeout(packRefreshTimer);
  packRefreshTimer = setTimeout(() => {
    refreshCustomInRemix().catch((e) => console.error(e));
    if (currentTab === 'custom' && !$('search').value) renderGrid();
  }, 600);
}

function roomQueuePackInstall(idx, bytes) {
  const job = sndInstallChain.then(async () => {
    if (!room.active) return;
    const files = bytes ? decodeSndPack(bytes)?.files : [];
    if (!files || !(await installPackPart(idx, files))) return;
    if (files.length && !room.sndToast) {
      room.sndToast = true;
      toast(t('部屋のカスタム効果音を受け取りました。この端末の「カスタム」のタブにも入れたので、部屋を抜けても使えます'), 5000, 'info');
    }
  }).catch((e) => console.error(e));
  sndInstallChain = job;
}

// フォルダ：許可されたら持っている包みを入れ、次に受け取るもの（目次 → 包み）を 1 つだけ頼む
function roomPackTick() {
  if (!room.active || !room.client || room.reconnecting || !remix) return;
  const me = room.you?.id;
  const isHost = !!room.you?.host;
  const entry = (k, c) => room.snds.find((x) => x.k === k && x.c === c);
  for (const [gid, idx] of room.sndIdx) {
    const ix = entry(`pack:${gid}`, idx.c);
    if (!ix) continue;
    if (ix.ok && !idx.ok) {
      // 許可された（管理者は、聞くために受け取った包みをそのまま入れる）
      idx.ok = true;
      idx.want = packWanted(idx);
      if (!idx.want.length && idx.head.dir == null) roomQueuePackInstall(idx, null);
    }
    if (!idx.ok) continue;
    for (const i of idx.want) {
      const pt = idx.head.parts[i];
      if (room.sndDone.has(pt.c)) continue;
      const b = room.imgByC.get(pt.c);
      if (b && entry(`pack:${gid}#${i}`, pt.c)?.ok) { room.sndDone.add(pt.c); roomQueuePackInstall(idx, b); }
    }
  }
  if (room.packBusy || !room.share) return;
  const ids = room.members.map((m) => m.id);
  const hostId = room.members.find((m) => m.host)?.id;
  // 許可されたものは、載せた人・管理者を先に、あとは受け取った人の中から。許可待ちは載せた人だけが持っている
  const pick = (x) => {
    const tried = room.imgTried.get(x.c);
    const order = x.ok ? [x.by, hostId, ...ids.filter((id) => id !== x.by && id !== hostId).sort(() => Math.random() - 0.5)] : [x.by];
    return order.find((id) => id && id !== me && ids.includes(id) && !tried?.has(id)) || null;
  };
  const failed = (gid) => { const k = `s:pack:${gid}`; room.prev.set(k, { ...(room.prev.get(k) || {}), failed: true }); renderImgOk(); };
  for (const x of room.snds) {
    if (!x.pk || x.part != null || x.by === me || room.imgByC.has(x.c) || room.imgFetching.has(x.c)) continue;
    if (room.sndIdx.get(x.pk)?.c === x.c) continue;
    if (!x.ok && !isHost) continue;
    const who = pick(x);
    if (!who) { if (!x.ok && !room.prev.get(`s:pack:${x.pk}`)?.failed) failed(x.pk); continue; }
    packFetch(x, who);
    return;
  }
  for (const [gid, idx] of room.sndIdx) {
    const ix = entry(`pack:${gid}`, idx.c);
    if (!ix || (!ix.ok && !(isHost && ix.by !== me))) continue;
    for (const i of idx.want) {
      const pt = idx.head.parts[i];
      if (room.sndDone.has(pt.c) || room.imgByC.has(pt.c) || room.imgFetching.has(pt.c)) continue;
      const x = entry(`pack:${gid}#${i}`, pt.c);
      if (!x || x.ok !== ix.ok) continue; // 包みの許可が目次とずれているあいだは待つ
      const who = pick(x);
      if (!who) { if (!x.ok && !room.prev.get(`s:pack:${gid}`)?.failed) failed(gid); continue; }
      packFetch(x, who);
      return;
    }
  }
}

function packFetch(x, who) {
  room.packBusy = true;
  room.imgFetching.add(x.c);
  let got = null;
  room.share.fetchImages(who, [x.c], (c, bytes) => { if (c === x.c) got = bytes; })
    .catch(() => null)
    .then(async () => {
      let ok = false;
      if (got && room.active && (await songHash(got).catch(() => '')) === x.c) ok = await roomGotPackItem(x, got).catch((e) => { console.error(e); return false; });
      room.imgFetching.delete(x.c);
      if (!ok) {
        if (!room.imgTried.has(x.c)) room.imgTried.set(x.c, new Set());
        room.imgTried.get(x.c).add(who);
      }
      room.packBusy = false;
      roomImgSoon(ok ? 50 : 300);
    });
}

// 届いた目次・包み（中身の目印は確かめてある）
async function roomGotPackItem(x, bytes) {
  const pk = decodeSndPack(bytes);
  if (!pk) return false;
  if (x.part == null) {
    if (!packIdxOk(pk.head, x)) return false;
    const icon = pk.files.find((f) => f.key === 'icon.png')?.bytes || null;
    const idx = { c: x.c, head: pk.head, icon: icon && icon.byteLength <= 1_000_000 && icon[0] === 0x89 && icon[1] === 0x50 ? icon : null, ok: !!x.ok, want: [] };
    room.sndIdx.set(x.pk, idx);
    room.imgByC.set(x.c, bytes); // 目次は小さいので、ほかの人にも送れるように持っておく
    if (x.ok) {
      idx.want = packWanted(idx);
      if (!idx.want.length && pk.head.dir == null) roomQueuePackInstall(idx, null);
    } else {
      // 管理者が聞く：包みを全部受け取る
      idx.want = pk.head.parts.map((_, i) => i);
      room.prev.set(`s:pack:${x.pk}`, { files: [], name: String(pk.head.game.name || x.pk), count: pk.head.parts.reduce((n, pt) => n + pt.files.length, 0), got: 0, total: pk.head.parts.length, ready: false });
      renderImgOk();
    }
    return true;
  }
  const idx = room.sndIdx.get(x.pk);
  const pt = idx?.head.parts[x.part];
  if (!pt || pt.c !== x.c) return false;
  const h = pk.head;
  if (h.kind !== 'packpart' || h.k !== x.k || h.of !== x.pk || pk.files.length !== pt.files.length || pk.files.some((f, i) => f.key !== pt.files[i])) return false;
  if (x.ok) {
    room.sndDone.add(x.c);
    if (room.packKeep + bytes.byteLength <= PACK_KEEP_MAX) { room.imgByC.set(x.c, bytes); room.packKeep += bytes.byteLength; }
    roomQueuePackInstall(idx, bytes);
  } else {
    room.imgByC.set(x.c, bytes); // 管理者が聞く分（許可したら、これを入れる）
    const p = room.prev.get(`s:pack:${x.pk}`);
    if (p) {
      p.files.push(...pk.files);
      p.got++;
      p.ready = p.got >= p.total;
      renderImgOk();
    }
  }
  return true;
}

// 管理者：許可待ちの効果音の見本
function roomSetSndPreview(x, bytes) {
  if (room.prev.get(rk(x))?.ready) return;
  const pk = decodeSndPack(bytes);
  const files = pk && pk.head.k === x.k ? pk.files.filter((f) => f.key !== 'icon.png') : [];
  room.prev.set(rk(x), files.length ? { files, name: sndPackName(pk), ready: true } : { failed: true });
  renderImgOk();
}

// 管理者：見本の音を鳴らす（音が何個かあれば、順に）。もう一度押すと止める
let roomSndOut = null; // { key, out }
function roomSndStop(key) {
  if (!roomSndOut || (key && roomSndOut.key !== key)) return;
  try { roomSndOut.out.disconnect(); } catch (_) { /* 済み */ }
  clearTimeout(roomSndOut.timer);
  roomSndOut = null;
  renderImgOk();
}
async function roomSndPlay(x) {
  const key = rk(x);
  if (roomSndOut?.key === key) { roomSndStop(); return; }
  roomSndStop();
  const p = room.prev.get(key);
  if (!p?.files?.length) return;
  engine.unlock();
  previewer.stop();
  const ctx = engine.context;
  const out = ctx.createGain();
  out.connect(engine.master);
  const me = { key, out, timer: 0 };
  roomSndOut = me;
  renderImgOk();
  let at = ctx.currentTime + 0.05;
  for (const f of [...p.files]) {
    let buf = null;
    try { buf = await engine.decodeSfx(f.bytes.slice().buffer); } catch (_) { /* 読めない音 */ }
    if (roomSndOut !== me) return;
    if (!buf) continue;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(out);
    at = Math.max(at, ctx.currentTime + 0.02);
    src.start(at);
    at += buf.duration + 0.3;
  }
  me.timer = setTimeout(() => { if (roomSndOut === me) roomSndStop(); }, Math.max(0, (at - ctx.currentTime) * 1000));
}

function sndOkRow(x, mk) {
  const p = room.prev.get(rk(x));
  const row = mk('div', 'img-ok-row snd');
  const pic = mk('div', 'img-ok-pic');
  if (p?.files?.length) {
    const pb = mk('button', 'btn', roomSndOut?.key === rk(x) ? t('止める') : t('聞く'));
    pb.type = 'button';
    pb.addEventListener('click', () => roomSndPlay(x));
    pic.append(pb);
  } else pic.textContent = p?.failed ? t('聞けませんでした') : t('読み込み中…');
  const info = mk('div', 'img-ok-info');
  const size = x.size >= 1_000_000 ? `${(x.size / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(x.size / 1024))} KB`;
  if (x.pack) {
    // フォルダ：名前・効果音の数・大きさ。届いている途中なら、どこまで届いたか
    const bits = [p?.name || x.pack];
    if (p?.count) bits.push(t('効果音 {n} 個', { n: p.count }));
    bits.push(size);
    if (p && !p.ready && !p.failed && p.total) bits.push(t('読み込み中 {d}/{n}', { d: p.got, n: p.total }));
    info.append(mk('b', '', t('{name}のフォルダ', { name: x.nick || t('名前なし') })), mk('span', '', bits.join(' ／ ')));
  } else info.append(mk('b', '', t('{name}の効果音', { name: x.nick || t('名前なし') })), mk('span', '', `${p?.name ? `${p.name} ／ ` : ''}${size}`));
  const btns = mk('div', 'img-ok-btns');
  const no = mk('button', 'btn', t('拒否'));
  no.type = 'button';
  no.addEventListener('click', () => roomImgAnswer([x], false));
  const ok = mk('button', 'btn primary', t('許可'));
  ok.type = 'button';
  ok.disabled = !p?.ready; // 聞けない効果音（フォルダは全部届くまで）は許可しない
  ok.addEventListener('click', () => roomImgAnswer([x], true));
  btns.append(no, ok);
  row.append(pic, info, btns);
  return row;
}

// ほかの人に送ってよい画像：許可された画像はだれにでも、許可待ちは管理者にだけ（見て決めてもらうため）。
// d：相手の頼み（offer）。フォルダの目次・包みは、受け取れるアプリ（d.pk）にだけ送る（前のバージョンのアプリは入れられないので）
async function roomGetImage(c, from, d) {
  if (!room.active) return null;
  const xs = [...room.imgs, ...room.snds].filter((x) => x.c === c);
  if (xs.some((x) => x.pk) && !d?.pk) return null;
  const bytes = room.imgByC.get(c) || (room.myParts.has(c) ? await packPartBytes(c) : null);
  if (!bytes) return null;
  if (xs.some((x) => x.ok)) return bytes;
  const host = room.members.find((m) => m.host);
  return xs.length && host && host.id === from ? bytes : null;
}

// 管理者：許可待ちが変わった。見本を片付け、「画像を確認」の数と上の帯を合わせる
// （確認のウィンドウは自分では開かない。管理者の操作の「画像を確認」か、上の帯の「見る」で開く）
function roomImgReview() {
  const pend = roomImgPending();
  const keys = new Set(pend.map(rk));
  for (const [k, p] of [...room.prev]) if (!keys.has(k)) { if (p.url) URL.revokeObjectURL(p.url); if (p.files) roomSndStop(k); room.prev.delete(k); }
  for (const k of [...room.imgAnswered]) if (!keys.has(k)) room.imgAnswered.delete(k);
  for (const k of [...room.imgBig]) if (!keys.has(k)) room.imgBig.delete(k);
  // 管理者になったとき、自分が前に載せた許可待ちがあれば許可する
  if (room.you?.host) {
    const mine = room.imgs.filter((x) => !x.ok && x.by === room.you.id).map((x) => x.k);
    if (mine.length) room.client?.imgOk(mine, true);
    const mineS = room.snds.filter((x) => !x.ok && x.by === room.you.id).map((x) => x.k);
    if (mineS.length) room.client?.sndOk(mineS, true);
  }
  if (!room.you?.host) roomSndStop();
  if (!room.you?.host) $('imgOkModal').hidden = true;
  roomImgBtn();
  renderImgOk();
  renderKnocks();
}
// 管理者の操作の「画像を確認」：待っている数を出す（部屋の画面を作り直さずに、文字だけ変える）
function roomImgBtn() {
  const b = $('roomImgBtn');
  if (!b) return;
  const n = roomImgOpen().length;
  b.textContent = n ? t('画像・効果音を確認（{n}）', { n }) : t('画像・効果音を確認');
  b.className = n ? 'btn primary' : 'btn';
}
// 確認のウィンドウに出す許可待ち（許可・拒否を押したものは出さない）
function roomImgOpen() { return roomImgPending().filter((x) => !room.imgAnswered.has(rk(x))); }
function openImgOk() {
  if (!room.you?.host) return;
  $('imgOkModal').hidden = false;
  renderImgOk();
  renderKnocks();
}
// xs：許可待ちの画像・効果音（room.imgs・room.snds の中身）
function roomImgAnswer(xs, ok) {
  xs = xs.filter((x) => !room.imgAnswered.has(rk(x)));
  if (!xs.length) return;
  for (const x of xs) { room.imgAnswered.add(rk(x)); if (x.snd) roomSndStop(rk(x)); }
  const ki = xs.filter((x) => !x.snd).map((x) => x.k);
  const ks = xs.filter((x) => x.snd).flatMap((x) => (x.xs ? x.xs.map((y) => y.k) : [x.k]));
  if (ki.length) room.client?.imgOk(ki, ok);
  if (ks.length) room.client?.sndOk(ks, ok);
  if (!roomImgOpen().length) $('imgOkModal').hidden = true;
  roomImgBtn();
  renderImgOk();
  renderKnocks();
}
function renderImgOk() {
  if ($('imgOkModal').hidden) return;
  const list = roomImgOpen();
  const box = $('imgOkList');
  box.textContent = '';
  const mk = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
  if (!list.length) box.append(mk('p', 'note', t('確認を待っている画像・効果音はありません')));
  for (const x of list) {
    if (x.snd) { box.append(sndOkRow(x, mk)); continue; }
    const p = room.prev.get(x.k);
    const row = mk('div', 'img-ok-row' + (room.imgBig.has(x.k) ? ' big' : ''));
    const pic = mk('div', 'img-ok-pic');
    if (p?.url) {
      const img = document.createElement('img');
      img.src = p.url;
      img.alt = '';
      pic.append(img);
      pic.title = t('タップで大きく');
      pic.addEventListener('click', () => { if (room.imgBig.has(x.k)) room.imgBig.delete(x.k); else room.imgBig.add(x.k); renderImgOk(); });
    } else pic.textContent = p?.failed ? t('見られませんでした') : t('読み込み中…');
    const info = mk('div', 'img-ok-info');
    info.append(mk('b', '', t('{name}の画像', { name: x.nick || t('名前なし') })), mk('span', '', `${Math.max(1, Math.round(x.size / 1024))} KB`));
    const btns = mk('div', 'img-ok-btns');
    const no = mk('button', 'btn', t('拒否'));
    no.type = 'button';
    no.addEventListener('click', () => roomImgAnswer([x], false));
    const ok = mk('button', 'btn primary', t('許可'));
    ok.type = 'button';
    ok.disabled = !p?.url; // 見られない画像は許可しない
    ok.addEventListener('click', () => roomImgAnswer([x], true));
    btns.append(no, ok);
    row.append(pic, info, btns);
    box.append(row);
  }
  $('imgOkAll').hidden = list.length < 2;
  $('imgOkAllowAll').disabled = !list.some(roomPrevReady);
}
// 見本が届いている（見られる・聞ける）か
const roomPrevReady = (x) => { const p = room.prev.get(rk(x)); return !!(x.snd ? p?.ready : p?.url); };
$('imgOkDenyAll').addEventListener('click', () => roomImgAnswer(roomImgOpen(), false));
$('imgOkAllowAll').addEventListener('click', () => roomImgAnswer(roomImgOpen().filter(roomPrevReady), true));
$('imgOkClose').addEventListener('click', () => { $('imgOkModal').hidden = true; roomSndStop(); renderKnocks(); });
function roomImgReset() {
  clearTimeout(room.imgTimer);
  for (const p of room.prev.values()) if (p.url) URL.revokeObjectURL(p.url);
  room.imgs = [];
  room.imgNo = new Set();
  room.imgSent.clear();
  room.imgMine.clear();
  room.imgByC.clear();
  room.imgTried.clear();
  room.imgFetching.clear();
  room.imgJobs = 0;
  room.prev.clear();
  room.imgAnswered.clear();
  room.imgBig.clear();
  roomSndStop();
  room.snds = [];
  room.sndNo = new Set();
  room.sndSent.clear();
  room.sndMine.clear();
  room.sndToast = false;
  room.sndIdx.clear();
  room.myParts.clear();
  room.sndDone.clear();
  room.packBusy = false;
  room.packKeep = 0;
  room.packWarned.clear();
  $('imgOkModal').hidden = true;
}

const fmtMB = (n) => `${(n / 1048576).toFixed(1)} MB`;
const roomHashing = new WeakSet(); // 目印を作っている途中の曲
function roomSongStatus() {
  const s = room.song;
  if (!s) return '';
  if (musicFile?.hash === s.hash) return t('この端末にあります');
  if (musicFile && !musicFile.fromRoom && !room.get.want) return musicBuf && musicBuf.rhreLeadIn !== (musicBuf.rhreLeadRaw ?? musicBuf.rhreLeadIn) ? t('部屋の曲と別のファイルを使っています（曲の始まりは部屋の曲に合わせています）') : t('部屋の曲とちがう曲を使っています');
  if (room.get.busy) return room.get.phase === 'recv' ? t('受け取っています {p}%', { p: Math.floor(room.get.pct * 100) }) : t('曲を持っている人につないでいます…');
  if (room.get.failed) return t('届きませんでした。メニューの「音楽を選ぶ」で、同じ曲を選んでください');
  if (room.get.phase === 'wait') return t('曲を持っている人が混んでいるので、順番を待っています…');
  return t('受け取る準備をしています…');
}
// 受け取っている途中は、札と曲の欄の文字だけ書き換える（0.3 秒に 1 回まで）
function roomProgressUi() {
  const now = performance.now();
  if (now - room.uiAt < 300) return;
  room.uiAt = now;
  renderRoomUi();
}

// URL の ?room=合言葉 で開いたとき・読み込み直したときに、部屋に入る
function maybeJoinRoom() {
  if (room.client) return; // 読み込みが終わる前に、もう部屋に入った（入り直すと、チャットの翻訳などが戻ってしまう。v1.43.1）
  const q = new URLSearchParams(location.search);
  const code = cleanRoomCode(q.get('room'));
  if (q.has('room')) {
    q.delete('room');
    history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
    if (!isRoomCode(code)) return;
    const ask = () => confirmBox(t('みんなで編集'), t('部屋 {code} に入りますか？', { code }), t('入る'), () => joinRoom(code));
    const html = document.documentElement;
    // iPhone の「ホーム画面に追加」の案内が出ているとき：先へ進めないので聞かない（案内に合言葉を出している）
    if (html.classList.contains('gate-ios')) return;
    // Android の案内が出ているとき：閉じてから聞く
    if (html.classList.contains('gate-android')) {
      const mo = new MutationObserver(() => { if (!html.classList.contains('gate-android')) { mo.disconnect(); ask(); } });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
      return;
    }
    ask();
    return;
  }
  let again = '';
  try { again = sessionStorage.getItem('rhre-room') || ''; } catch (_) { /* 使えない */ }
  if (isRoomCode(again)) { room.rejoin = true; joinRoom(again); }
  else askBeforeRoomRemix();
}

// ---- 画面：下の段の「部屋」の札と、「みんなで編集」のウィンドウ
function openRoomModal() {
  closeFeatureTip('tipCollab'); // 「みんなで編集」を開いたら、お知らせはもう出さない
  $('menuModal').hidden = true;
  room.lobby = null;
  room.goLobby = false;
  room.step = 'name';
  renderRoomUi();
  $('roomModal').hidden = false;
}

function renderRoomUi() {
  const badge = $('roomBadge');
  if (!room.client) badge.hidden = true;
  else {
    badge.hidden = false;
    badge.textContent = '';
    if (room.reconnecting || !room.active) badge.textContent = room.active ? t('つなぎ直しています…') : room.waiting ? t('返事を待っています…') : t('つないでいます…');
    else {
      if (!room.ev) for (const m of room.members) {
        const d = document.createElement('span');
        d.className = 'room-dot';
        d.style.background = PEER_COLORS[m.color % PEER_COLORS.length];
        badge.appendChild(d);
      }
      badge.append(room.ev ? t('イベント・{n} 人', { n: room.members.length }) : room.info.title ? t('{title}・{n} 人', { title: room.info.title, n: room.members.length })
        : room.info.public ? t('公開の部屋 #{num}・{n} 人', { num: room.info.num, n: room.members.length }) : t('部屋 {code}・{n} 人', { code: room.code, n: room.members.length }));
      if (room.get.busy && room.get.phase === 'recv') badge.append(` ・${t('曲 {p}%', { p: Math.floor(room.get.pct * 100) })}`);
      else if (room.get.busy || room.get.phase === 'wait') badge.append(` ・${t('曲を待っています')}`);
    }
  }
  renderEvBar();
  const chatOn = !!(room.client && room.active); // チャットは部屋に入っている間だけ
  if (!chatOn && chatPip) closeChatPip(); // 部屋を抜けたら、別のウィンドウのチャットも閉じる
  const chatNew = chatOn && $('roomChat').hidden;
  $('roomChat').hidden = !chatOn;
  if (chatNew) { // 出してから描く（隠れたままだと、いちばん下（新しいメッセージ）に合わせられない）
    renderRoomChat();
    $('roomChatLog').scrollTop = $('roomChatLog').scrollHeight;
  }
  const body = $('roomBody');
  body.textContent = '';
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
  if (!room.client && room.lobby) { renderLobby(body, el); return; }
  if (!room.client) { renderRoomSteps(body, el); return; }
  if (room.waiting) {
    body.append(el('p', null, t('管理者の返事を待っています…')));
    const stop = el('button', 'btn', t('やめる'));
    stop.addEventListener('click', () => leaveRoom());
    const row = el('div', 'row');
    row.append(stop);
    body.append(row);
    return;
  }
  if (!room.active) {
    body.append(el('p', null, room.reconnecting ? t('つなぎ直しています…') : t('つないでいます…')));
    const stop = el('button', 'btn', t('やめる'));
    stop.addEventListener('click', () => leaveRoom());
    const row = el('div', 'row');
    row.append(stop);
    body.append(row);
    return;
  }
  if (room.ev) { renderEvent(body, el); return; }
  const kind = room.info.public ? t('公開の部屋 #{num}', { num: room.info.num }) : t('友だちだけの部屋');
  if (room.info.title) body.append(el('h3', 'room-title', room.info.title), el('p', 'room-label', kind));
  else body.append(el('h3', 'room-h', kind));
  // 部屋の名前：部屋を作った人だけが付けられる・変えられる（20 文字まで）
  if (room.you?.host) {
    const tr = el('div', 'room-title-row');
    const ti = el('input');
    ti.className = 'room-input';
    ti.maxLength = 40;
    ti.autocomplete = 'off';
    ti.enterKeyHint = 'done';
    ti.placeholder = t('部屋の名前（20 文字まで）');
    ti.setAttribute('aria-label', t('部屋の名前'));
    ti.value = room.titleDraft ?? room.info.title ?? '';
    ti.addEventListener('input', () => { room.titleDraft = ti.value; });
    ti.addEventListener('focus', () => { room.titleFocus = true; });
    ti.addEventListener('blur', () => { room.titleFocus = false; });
    const tb = el('button', 'btn', room.info.title ? t('変える') : t('名前を付ける'));
    tb.addEventListener('click', () => {
      const v = [...ti.value.trim()].slice(0, 20).join('');
      room.titleDraft = null;
      room.titleFocus = false;
      if (v !== (room.info.title || '')) room.client?.title(v);
    });
    ti.addEventListener('keydown', (e) => { if (e.key === 'Enter') tb.click(); });
    tr.append(ti, tb);
    body.append(tr);
    // 描き直しても、入れかけの文字と入力中の状態を残す
    if (room.titleFocus && !$('roomModal').hidden) requestAnimationFrame(() => { ti.focus(); ti.setSelectionRange(ti.value.length, ti.value.length); });
  }
  if (room.info.public) {
    // 公開の部屋：一覧から入ってもらうので、合言葉は出さない
    body.append(el('p', 'note', room.info.locked ? t('締めています。新しい人は入れません。') : room.info.free ? t('一覧に出ています。だれでもすぐ入れます。') : t('一覧に出ています。入りたい人が来たら、画面の上に出ます。')));
  } else {
    body.append(el('p', 'room-label', t('合言葉')), el('div', 'room-code', room.code));
    const share = el('button', 'btn primary', t('合言葉を送る'));
    share.addEventListener('click', shareRoom);
    const row = el('div', 'row');
    row.append(share);
    body.append(row);
  }
  if (room.reconnecting) body.append(el('p', 'note', t('つなぎ直しています…')));
  renderRoomSong(body, el);
  body.append(el('h3', 'room-h', t('部屋にいる人（{n}/{max}）', { n: room.members.length, max: ROOM_MAX })));
  const ul = el('ul', 'room-members');
  for (const m of room.members) {
    const li = el('li');
    const d = el('span', 'room-dot');
    d.style.background = PEER_COLORS[m.color % PEER_COLORS.length];
    li.append(d, roomWho(m));
    if (m.id === room.you?.id) li.append(el('small', null, t('（あなた）')));
    if (m.host) li.append(el('small', null, t('管理者')));
    // 管理者は、ほかの人に管理者を渡せる・外せる
    if (room.you?.host && m.id !== room.you.id) {
      const acts = el('span', 'room-acts');
      const hb = el('button', 'chip', t('管理者にする'));
      hb.addEventListener('click', () => confirmBox(t('管理者にする'), t('{name}を管理者にしますか？あなたは管理者ではなくなります（部屋を抜けて戻っても、管理者には戻りません）。', { name: roomWho(m) }), t('管理者にする'), () => room.client?.makeHost(m.id)));
      const kb = el('button', 'chip', t('外す'));
      kb.addEventListener('click', () => confirmBox(t('外す'), t('{name}を部屋から外しますか？「外した人」の一覧から戻すまで、この端末からはこの部屋に入れなくなります。', { name: roomWho(m) }), t('外す'), () => room.client?.kick(m.id)));
      acts.append(hb, kb);
      li.append(acts);
    }
    ul.append(li);
  }
  body.append(ul);
  // 部屋を作った人だけの操作
  if (room.you?.host) {
    body.append(el('h3', 'room-h', t('管理者の操作')));
    const rl = el('div', 'row');
    const tog = el('button', 'btn', t('みんなで再生'));
    tog.addEventListener('click', roomPlayTogether);
    const lk = el('button', 'btn', room.info.locked ? t('締めるのをやめる') : t('締める（新しい人を入れない）'));
    lk.addEventListener('click', () => room.client?.lock(!room.info.locked));
    rl.append(tog, lk);
    body.append(rl, el('p', 'note', t('「みんなで再生」を押すと、全員の端末で、あなたの再生開始（緑の旗）から同時に再生します。')));
    // 公開の部屋：許可なしで入れる（v1.25.0。選んだものは次に作る公開の部屋にも使う＝settings.roomFree）
    if (room.info.public) {
      const fr = el('label', 'room-free');
      const sw = el('span', 'switch');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.setAttribute('role', 'switch');
      cb.checked = !!room.info.free;
      sw.append(cb, el('span'));
      fr.append(el('span', null, t('許可なしで入れる')), sw);
      cb.addEventListener('change', () => {
        settings.roomFree = cb.checked;
        saveSettings();
        room.client?.free(cb.checked);
      });
      body.append(fr, el('p', 'note', t('オンにすると、入りたい人を待たせずに、だれでもすぐ入れます（外した人は入れません）。次に作る公開の部屋も同じになります。')));
      // 部屋の画像の確認（v1.30.0）：管理者でない人が置いた画像は、ここから一覧を開いて許可・拒否する
      const ir = el('div', 'row');
      const ib = el('button', 'btn');
      ib.id = 'roomImgBtn';
      ib.addEventListener('click', () => { $('roomModal').hidden = true; openImgOk(); });
      ir.append(ib);
      const nr = el('label', 'room-free');
      const nsw = el('span', 'switch');
      const ncb = el('input');
      ncb.type = 'checkbox';
      ncb.setAttribute('role', 'switch');
      ncb.checked = settings.roomImgNotify !== false;
      nsw.append(ncb, el('span'));
      nr.append(el('span', null, t('許可待ちの画像・効果音を知らせる')), nsw);
      ncb.addEventListener('change', () => { settings.roomImgNotify = ncb.checked; saveSettings(); renderKnocks(); });
      body.append(ir, nr, el('p', 'note', t('オンにすると、確認を待っている画像・効果音があるとき、画面の上に知らせます。')));
      roomImgBtn();
    }
    // 音楽の開始位置は管理者だけ（v1.27.0）
    {
      const lr = el('label', 'room-free');
      const sw = el('span', 'switch');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.setAttribute('role', 'switch');
      cb.checked = !!room.info.lockStart;
      sw.append(cb, el('span'));
      lr.append(el('span', null, t('音楽の開始位置は管理者だけ')), sw);
      cb.addEventListener('change', () => room.client?.lockStart(cb.checked));
      body.append(lr, el('p', 'note', t('オンにすると、ほかの人は音楽の開始位置（赤い旗）を動かせません。テンポの自動検出でも動きません。')));
    }
    // トラックの数のお願いを受けない（v1.51.0）。部屋のサーバーが新しくなるまでは出さない
    if (room.info.noAskKnown) {
      const lr = el('label', 'room-free');
      const sw = el('span', 'switch');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.setAttribute('role', 'switch');
      cb.checked = !!room.info.noAskTracks;
      sw.append(cb, el('span'));
      lr.append(el('span', null, t('トラックの数のお願いを受けない')), sw);
      cb.addEventListener('change', () => room.client?.noAskTracks(cb.checked));
      body.append(lr, el('p', 'note', t('オンにすると、ほかの人はトラックの数を変えるお願いもできません（メニューの「トラックの数」を押すと「変えられません」と出ます）。')));
    }
    // 部屋の巻き戻し（v1.27.0）：部屋のサーバーが数分ごとに取っておいた中身に、全員の分戻す
    const rbRow = el('div', 'row');
    const rbBtn = el('button', 'btn', room.snaps ? t('巻き戻すのをやめる') : t('部屋を巻き戻す'));
    rbBtn.addEventListener('click', () => {
      if (room.snaps) { room.snaps = null; renderRoomUi(); return; }
      room.client?.askSnaps();
    });
    rbRow.append(rbBtn);
    body.append(rbRow);
    if (room.snaps) {
      const { list, now } = room.snaps;
      if (!list.length) body.append(el('p', 'note', t('まだ取っておいた中身がありません。編集が始まると、3 分ごとに取っておきます。')));
      else {
        body.append(el('p', 'note', t('どのときに戻しますか？部屋の中身（ブロック・テンポなど）が、全員の分戻ります。戻す前の中身も取っておくので、あとでまた戻せます。')));
        const ul2 = el('ul', 'room-members room-snaps');
        for (const sn of list) {
          const when = roomAgo(now - sn.at);
          const li = el('li');
          li.append(el('span', null, when), el('small', null, t('ブロック {n} 個', { n: sn.n })));
          const b = el('button', 'chip', t('戻す'));
          b.addEventListener('click', () => confirmBox(t('部屋を巻き戻す'), t('部屋の中身を、全員の分「{when}」に戻しますか？', { when }), t('戻す'), () => room.client?.rollback(sn.id)));
          const acts = el('span', 'room-acts');
          acts.append(b);
          li.append(acts);
          ul2.append(li);
        }
        body.append(ul2);
      }
    }
    // 外した人（v1.27.0）：戻すと、もう一度入れるようになる
    if (room.kicked.length) {
      body.append(el('h3', 'room-h', t('外した人')));
      const ul3 = el('ul', 'room-members');
      for (const k of room.kicked) {
        const li = el('li');
        li.append(el('span', null, k.nick || t('名前なし')));
        const b = el('button', 'chip', t('戻す'));
        b.addEventListener('click', () => { room.client?.unban(k.k); toast(t('{name}を戻しました（また入れるようになります）', { name: k.nick || t('名前なし') }), 2500, 'info'); });
        const acts = el('span', 'room-acts');
        acts.append(b);
        li.append(acts);
        ul3.append(li);
      }
      body.append(ul3);
    }
  }
  const leave = el('button', 'btn danger', t('部屋を抜ける'));
  leave.addEventListener('click', () => { $('roomModal').hidden = true; leaveRoom(); });
  const row2 = el('div', 'row');
  row2.append(leave);
  body.append(row2);
}

// 部屋の曲の欄（部屋の画面・イベントの画面）
function renderRoomSong(body, el) {
  body.append(el('h3', 'room-h', t('部屋の曲')));
  const sec = el('div', 'room-song');
  if (room.song) {
    sec.append(el('p', 'room-song-name', `${room.song.name}（${fmtMB(room.song.size)}）`), el('p', 'note', roomSongStatus()));
    if (room.get.failed) {
      if (MAY_RELAY) sec.append(el('p', 'note room-relay', t('iCloud の「プライベートリレー」や VPN を使っていると、曲が届かないことがあります。設定の自分の名前 →「iCloud」→「プライベートリレー」で切ってから、「もう一度受け取る」を押してみてください（切っている間は、見ているサイトに IP アドレスが伝わります）。')));
      const rb = el('button', 'btn primary', t('もう一度受け取る'));
      rb.addEventListener('click', roomRetrySong);
      const rr = el('div', 'row');
      rr.append(rb);
      sec.append(rr);
    }
  } else {
    sec.append(el('p', 'note', t('まだありません。メニューの「音楽を選ぶ」で曲を選ぶと、部屋の曲にして送るか聞かれます。')));
  }
  // 曲の目印をまだ作っていなければ作ってから出し直す（部屋の曲と同じ曲かを見分けるため）
  if (songNeedsHash(musicFile) && !roomHashing.has(musicFile)) {
    const mf = musicFile;
    roomHashing.add(mf);
    ensureSongHash(mf).then(() => { if (musicFile === mf) { renderRoomUi(); roomCheckSong(); } }).catch(() => {}).finally(() => roomHashing.delete(mf));
  }
  if (musicFile && !musicFile.fromRoom && musicFile.hash && !songNeedsHash(musicFile) && (!room.song || musicFile.hash !== room.song.hash)) {
    const r = el('div', 'row');
    if (room.song && !room.get.want) {
      const gb = el('button', 'btn', t('部屋の曲を受け取る'));
      gb.addEventListener('click', () => { room.get.want = true; room.get.tried.clear(); room.get.failed = false; roomCheckSong(); renderRoomUi(); });
      r.append(gb);
    }
    const sb = el('button', 'btn', room.song ? t('自分の曲を部屋の曲にする') : t('この曲を部屋の人に送る'));
    sb.addEventListener('click', () => roomNeedHost('song', () => roomShareSong(false)));
    r.append(sb);
    sec.append(r);
  }
  body.append(sec);
}

// 部屋の巻き戻し：取っておいたのがどれくらい前か（1 分より前は「1 分以内」）
const roomAgo = (ms) => (ms < 60000 ? t('1 分以内') : t('{m} 分前', { m: Math.round(ms / 60000) }));

// 部屋の外の画面を、1 つずつ聞く段階に分ける：名前 → 作る／入る → どんな部屋か／どの部屋か
function renderRoomSteps(body, el) {
  const step = room.step || 'name';
  const choice = (title, sub, fn, primary) => {
    const b = el('button', `room-choice${primary ? ' primary' : ''}`);
    b.type = 'button';
    b.append(el('b', null, title), el('span', null, sub));
    b.addEventListener('click', fn);
    return b;
  };
  const back = (to) => {
    const b = el('button', 'btn', t('もどる'));
    b.addEventListener('click', () => { room.step = to; renderRoomUi(); });
    const r = el('div', 'row');
    r.append(b);
    return r;
  };
  if (step === 'name') {
    body.append(el('h3', 'room-q', t('まず、あなたの名前を決めてください')));
    const ni = el('input');
    ni.id = 'roomNick';
    ni.className = 'room-input';
    ni.maxLength = 16;
    ni.autocomplete = 'off';
    ni.enterKeyHint = 'next';
    ni.placeholder = t('名前');
    ni.value = settings.nick || '';
    const next = el('button', 'btn primary', t('次へ'));
    const go = () => {
      settings.nick = ni.value.trim().slice(0, 16);
      saveSettings();
      if (room.goLobby) { room.goLobby = false; room.step = 'join'; showLobby(); return; } // お知らせの「参加する」から来た
      room.step = 'choose';
      renderRoomUi();
    };
    next.addEventListener('click', go);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const r = el('div', 'row');
    r.append(next);
    body.append(ni, el('p', 'note', t('部屋の人に見える名前です。なくても大丈夫です。')), r);
    return;
  }
  if (step === 'choose') {
    body.append(el('p', 'room-step', settings.nick ? t('{name}さん', { name: settings.nick }) : t('名前なし')), el('h3', 'room-q', t('どうしますか？')));
    body.append(
      choice(t('部屋を作る'), t('今のリミックスで部屋を作って、みんなを呼びます'), () => { room.step = 'create'; renderRoomUi(); }, true),
      choice(t('部屋に入る'), t('友だちの部屋や、公開の部屋に入ります'), () => { room.step = 'join'; renderRoomUi(); }),
      el('p', 'note', t('チャットやみんなで編集でのやりとりは、使う人どうしの自己責任でお願いします。作者はチャットの中身を見ておらず、やりとりで起きたトラブルの責任は負えません。名前・住所・連絡先など、自分のことが分かる情報は書かないでください。困った人がいたら、部屋を抜けるか、管理者が外してください。')),
      back('name'),
    );
    return;
  }
  if (step === 'create') {
    body.append(el('p', 'room-step', t('部屋を作る')), el('h3', 'room-q', t('どんな部屋にしますか？')));
    body.append(
      choice(t('友だちだけの部屋'), t('合言葉を知っている人だけが入れます'), () => createRoom(false), true),
      choice(t('公開の部屋'), settings.roomFree ? t('だれでも一覧から見つけて、許可なしですぐ入れます') : t('だれでも一覧から見つけて「入りたい」を送れます。入れるのは、あなたが許可した人だけです'), () => createRoom(true)),
      // イベントはまだ公開しない（2026-12-20、本人）。確認用のページと、手元で試すときだけに出す
      ...(/^(rhre-web-preview\.|127\.0\.0\.1$|localhost$)/.test(location.hostname) ? [choice(t('イベント'), t('同じ曲でみんなが 1 人ずつ作り、あなたが見て回って、最後に全員で聴いて評価します（この端末だけに出ています）'), () => createEvent())] : []),
      back('choose'),
    );
    return;
  }
  if (step === 'join') {
    body.append(el('p', 'room-step', t('部屋に入る')), el('h3', 'room-q', t('どの部屋に入りますか？')));
    const box = el('div', 'room-choice-box');
    box.append(el('b', null, t('友だちの部屋')), el('span', null, t('友だちから聞いた 6 文字の合言葉を入れてください')));
    const ji = el('input');
    ji.id = 'roomCodeInput';
    ji.className = 'room-input room-code-input';
    ji.maxLength = 6;
    ji.autocomplete = 'off';
    ji.autocapitalize = 'characters';
    ji.spellcheck = false;
    ji.enterKeyHint = 'go';
    ji.placeholder = 'ABC234';
    ji.addEventListener('input', () => { const v = cleanRoomCode(ji.value); if (v !== ji.value) ji.value = v; });
    const jb = el('button', 'btn primary', t('入る'));
    jb.addEventListener('click', () => joinRoom(ji.value));
    ji.addEventListener('keydown', (e) => { if (e.key === 'Enter') jb.click(); });
    const jr = el('div', 'room-join');
    jr.append(ji, jb);
    box.append(jr);
    body.append(box, choice(t('公開の部屋をさがす'), t('今開いている公開の部屋の一覧から選びます'), showLobby), back('choose'));
  }
}

function renderLobby(body, el) {
  const L = room.lobby;
  body.append(el('p', 'room-label', t('公開の部屋の一覧')), el('p', 'note', PUBLIC_NOTE()));
  if (L.loading) body.append(el('p', null, t('さがしています…')));
  else if (L.error) body.append(el('p', null, t('一覧を読み込めませんでした。インターネットにつながっているか確かめてください。')));
  else if (!L.rooms.length) body.append(el('p', null, t('今は公開の部屋がありません。「部屋を作る」→「公開の部屋」で作れます。')));
  else {
    const ul = el('ul', 'room-lobby');
    const langName = (c) => LANGS.find((x) => x.code === c)?.name || '';
    for (const r of L.rooms) {
      const li = el('li');
      const head = el('div', 'rl-head');
      head.append(el('b', null, r.title || `#${r.num}`), el('span', null, [r.title ? `#${r.num}` : '', langName(r.lang), t('{n}/{max} 人', { n: r.count, max: r.max || L.max || ROOM_MAX })].filter(Boolean).join(' ・ ')));
      const icons = el('div', 'rl-icons');
      for (const id of r.icons || []) {
        const img = el('img');
        img.alt = '';
        img.loading = 'lazy';
        img.src = `${remix?.db.base || ''}games/${id}/icon.png`;
        img.onerror = () => { img.remove(); };
        icons.append(img);
      }
      const full = r.count >= (r.max || L.max || ROOM_MAX);
      if (r.event) { li.className = 'ev'; head.prepend(el('em', null, r.event === 'wait' ? t('イベント・もうすぐ') : r.event === 'make' ? t('イベント・開催中') : t('イベント・評価の時間'))); }
      const jb = el('button', 'btn primary', full ? t('満員') : r.event ? t('参加する') : r.free ? t('入る') : t('入りたい'));
      jb.disabled = full;
      jb.addEventListener('click', () => { if (r.event) evAskJoin(() => { room.evNoticed = true; joinRoom(r.code); }); else joinRoom(r.code); });
      li.append(head, icons, jb);
      ul.append(li);
    }
    body.append(ul);
  }
  const row = el('div', 'row');
  const back = el('button', 'btn', t('もどる'));
  back.addEventListener('click', () => { room.lobby = null; room.step = 'join'; renderRoomUi(); });
  const again = el('button', 'btn', t('もう一度さがす'));
  again.addEventListener('click', showLobby);
  row.append(back, again);
  body.append(row);
}

async function shareRoom() {
  const url = `${location.origin}${location.pathname}?room=${room.code}`;
  const text = room.ev ? t('RHRE Web のイベントに参加しよう！{name}', { name: room.info.title || '' }) : t('RHRE Web で一緒にリミックスを作ろう！合言葉：{code}', { code: room.code });
  try {
    if (navigator.share) { await navigator.share({ text, url }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast(t('コピーしました'), 2000, 'info');
  } catch (_) {
    toast(`${text} ${url}`, 6000, 'info');
  }
}
// ---------------------------------------------------------------- イベント（本人「イベントを開催する。僕はみんなが個人個人で編集しているところを
// 見れる。そして最後に僕がみんなのやつを聞いて、評価する」）。同じ曲・同じ土台から 1 人ずつ作り、最後に主催者がみんなに流して評価する。
// 仕組みは部屋と同じ（サーバーは server/room の event.js）。作っている間、ほかの人の作品は主催者だけが見られる。
// 今画面に出している作品は room.evView。ほかの人の作品の間（room.other）は、編集も自動保存もしない
const EV_RANK = () => [t('やり直し'), t('平凡'), t('ハイレベル')];
const EV_MINUTES = [30, 45, 60, 90, 120];
const evHost = () => !!(room.ev && room.you?.host);
const evLeft = () => (room.ev ? Math.max(0, room.ev.end - (room.client ? room.client.serverNow() : Date.now())) : 0); // 残り（ミリ秒）
const evPerson = (pk) => room.ev?.people.find((p) => p.pk === pk) || null;
const evName = (p) => p?.nick || t('名前なし');
const evClock = (ms) => {
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p2 = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`;
};

// 今は編集できない理由（できるなら空）
function evLocked() {
  const ev = room.ev;
  if (!ev || !room.active) return '';
  if (room.other) return 'other';
  if (room.you?.host) return ev.phase === 'wait' ? '' : 'host';
  if (ev.phase === 'wait') return 'wait';
  if (ev.phase === 'make') return !ev.me ? 'look' : evLeft() <= 0 ? 'time' : '';
  return 'over';
}
function evLockedToast() {
  toast({
    other: t('ほかの人の作品なので、見るだけです'),
    host: t('イベントが始まったので、土台は変えられません'),
    wait: t('まだ始まっていません。始まると編集できます'),
    look: t('見るだけの参加です'),
    time: t('時間です。編集は締め切りました'),
    over: t('編集の時間は終わりました'),
  }[evLocked()] || '', 2500, 'info');
}

// イベントの様子が届いた
function evSet(ev) {
  const was = room.ev;
  room.ev = ev;
  if (!ev) return;
  ev.people = Array.isArray(ev.people) ? ev.people : [];
  if (!was) {
    room.evWarned = ev.phase === 'make' ? Math.ceil((ev.end - (ev.now || Date.now())) / 60000) : 999;
    if (!room.you?.host && !room.evNoticed && !room.rejoin) evAskJoin(() => { room.evNoticed = true; }, () => leaveRoom());
  } else if (was.phase !== ev.phase) {
    if (ev.phase === 'make') {
      room.evWarned = 999;
      $('roomModal').hidden = !room.you?.host;
      toast(room.you?.host ? t('始まりました！「一覧」から、みんなの様子を見られます') : t('スタート！{m} 分で作ってください', { m: ev.min }), 5000, 'info');
    } else if (ev.phase === 'judge') toast(t('そこまで！評価の時間です。みんなで聴きましょう'), 5000, 'info');
    else if (ev.phase === 'end') { $('evRateModal').hidden = true; $('roomModal').hidden = false; }
  } else if (ev.phase === 'make' && ev.end > was.end + 1000) {
    room.evWarned = 999;
    toast(t('時間が {m} 分のびました', { m: Math.round((ev.end - Math.max(was.end, ev.now || 0)) / 60000) }), 4000, 'info');
  }
}
function evReset() {
  if (room.ev) clearTimeout(autosaveTimer); // ほかの人の作品を、自分の自動保存に書かない
  room.ev = null;
  room.evView = '';
  room.evWant = '';
  room.evNoticed = false;
  room.evOwned = false;
  room.other = false;
  $('evRateModal').hidden = true;
  $('evResult').hidden = true;
  renderEvBar();
}

// 参加する前の説明（主催者に見えること・最後に全員に出ること）
function evAskJoin(go, cancel) {
  confirmBox(t('イベントに参加する'), `${t('みんなが同じ曲で、1 人ずつリミックスを作ります。作っているところは、主催者に見えます。最後に、作品・名前・主催者の評価が、参加者みんなに出ます。')}\n\n${PUBLIC_NOTE()}`, t('参加する'), go, cancel);
}

// 画面に出す作品が替わる前（pk：空は土台）。自分の作品は、呼ぶ前に自動保存してある
function evBeforeShow(pk) {
  const mine = pk === '' || pk === room.ev.me;
  const changed = pk !== room.evView;
  if ((changed || !mine) && mode !== 'stopped') stopPlayback();
  room.other = !mine;
  if (mine) room.evOwned = true;
  if (changed || !mine) {
    if (room.client) room.client.unacked = [];
    room.pend.clear();
    room.parts.clear();
    room.pendG = 0;
    undoStack.length = 0;
    redoStack.length = 0;
    view.selection.clear();
    view.drag = null;
    view.moveState = null;
    view.resizeState = null;
    if (view.peers) for (const p of view.peers.values()) { p.uids = new Set(); p.pb = null; }
  }
  room.evView = pk;
  room.evMoved = changed;
}
function evAfterShow() {
  if (!room.ev || !remix) return;
  setStatus(summaryText());
  if (room.evMoved) {
    room.evMoved = false;
    view.momentum = null;
    // 曲が 0 拍より前から始まるときは、曲の始まりから再生する
    remix.playbackStart = Math.min(0, remix.tempo.s2b(remix.musicStartSec || 0));
    const ends = remix.entities.filter((e) => e.type !== 'endEntity').map((e) => e.beat + e.width);
    if (room.other && room.ev.phase === 'make' && ends.length) evScrollTo(Math.max(...ends), 0.6); // 見ている人が作っている所（いちばん後ろ）
    else view.scrollBeat = -(view.W * 0.3) / view.ppb;
    updateTimebox(remix.tempo.b2s(remix.playbackStart), remix.playbackStart);
  }
  // つなぎ直したあと：見ていた人の作品を、もう一度出してもらう
  if (evHost() && room.ev.phase === 'make' && room.evWant && room.evWant !== room.evView) room.client?.evWatch(room.evWant);
  view.dirty = true;
  renderEvBar();
}
function evScrollTo(beat, at) { view.scrollBeat = Math.max(-(view.W * 0.3) / view.ppb, beat - (view.W * at) / view.ppb); view.dirty = true; }
// 見ている人が、画面の外にブロックを置いた・変えたら、そこへ動かす（主催者が画面を動かした直後は動かさない）
function evFollow(ops) {
  if (!room.other || room.ev?.phase !== 'make' || mode !== 'stopped') return;
  if (performance.now() - (view.lastUser || 0) < 4000) return;
  const op = [...ops].reverse().find((o) => o.k === 'put' && Number.isFinite(Number(o.e?.beat)));
  if (!op) return;
  const beat = Number(op.e.beat), x = (beat - view.scrollBeat) * view.ppb;
  if (x < view.W * 0.08 || x > view.W * 0.85) evScrollTo(beat, 0.5);
}

function evWatch(pk) { room.evWant = pk; room.client?.evWatch(pk); }
// 一覧の次・前の人（評価では、みんなに流す作品を替える）
function evStep(d) {
  const list = room.ev.people;
  if (!list.length) { toast(t('まだだれも参加していません'), 2000, 'info'); return; }
  const i = list.findIndex((p) => p.pk === room.evView);
  const p = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length];
  if (room.ev.phase === 'judge') room.client?.evShow(p.pk); else evWatch(p.pk);
}

// 帯（トラックの下のまん中）：残り時間・お題・見ている作品。主催者には、見る人を替えるボタンと評価のボタンも
let evBarSig = '';
function evTimeText() {
  const ev = room.ev;
  if (ev.phase === 'wait') return t('もうすぐ始まります');
  if (ev.phase === 'make') { const l = evLeft(); return l > 0 ? t('残り {t}', { t: evClock(l) }) : t('締め切りました'); }
  return ev.phase === 'judge' ? t('評価の時間') : t('おつかれさまでした！');
}
function renderEvBar() {
  const bar = $('evBar');
  const ev = room.active ? room.ev : null;
  if (!ev) { bar.hidden = true; evBarSig = ''; return; }
  const host = evHost(), p = evPerson(room.evView);
  const playing = mode === 'playing' && room.together;
  const sig = JSON.stringify([getLang(), ev.phase, host, room.evView, p?.nick, host ? p?.n : 0, p?.rank, room.other, room.info.title, playing, ev.people.length]);
  bar.hidden = false;
  bar.classList.toggle('judge', host && ev.phase === 'judge' && room.other);
  if (sig !== evBarSig) {
    evBarSig = sig;
    bar.textContent = '';
    const mk = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
    const btn = (text, fn, cls = '', label = '') => { const b = mk('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };
    const time = mk('span', 'eb-time');
    time.id = 'evTime';
    const info = btn('', openRoomModal, 'eb-info', t('イベントの画面を開く'));
    info.append(time, mk('span', 'eb-text', room.other ? `${t('{name} の作品', { name: evName(p) })}${host && p?.n != null ? `（${t('{n} 個', { n: p.n })}）` : ''}${p?.rank != null ? ` ・ ${EV_RANK()[p.rank]}` : ''}` : room.info.title ? t('お題：{name}', { name: room.info.title }) : t('イベント')));
    bar.append(info);
    if (host && (ev.phase === 'make' || ev.phase === 'judge')) {
      bar.prepend(btn('‹', () => evStep(-1), 'eb-nav', t('前の人')));
      bar.append(btn('›', () => evStep(1), 'eb-nav', t('次の人')));
      if (ev.phase === 'judge' && room.other) {
        bar.append(btn(playing ? t('止める') : t('みんなで再生'), () => { if (playing) stopPlayback(); else roomPlayTogether(); }, 'eb-main'), btn(t('評価する'), () => openEvRate(room.evView), 'eb-main'));
      }
      bar.append(btn(t('一覧'), openRoomModal, 'eb-sub'));
    }
  }
  evTick();
}
// 残り時間の文字と、「あと 5 分」などの知らせ
function evTick() {
  const ev = room.active ? room.ev : null, x = $('evTime');
  if (!ev || !x) return;
  const text = evTimeText();
  if (x.textContent !== text) x.textContent = text;
  const left = evLeft();
  x.classList.toggle('soon', ev.phase === 'make' && left < 60_000);
  for (const n of document.querySelectorAll('.ev-left')) if (n.textContent !== text) n.textContent = text;
  if (ev.phase !== 'make') return;
  for (const m of [0, 1, 5, 10]) {
    if (left <= m * 60_000 && room.evWarned > m) {
      room.evWarned = m;
      if (!m) {
        if (view.drag && view.drag.mode !== 'scroll') { view.drag = null; view.moveState = null; view.resizeState = null; view.dirty = true; }
        toast(room.you?.host ? t('時間です！「一覧」から評価に進めます') : t('時間です！編集を締め切りました。評価が始まるまで待ってください'), 6000, 'info');
        renderRoomUi();
      } else if (left > (m - 1) * 60_000) toast(t('あと {m} 分です', { m }), 3500, 'info');
      break;
    }
  }
}
setInterval(() => { if (room.ev) renderEvBar(); }, 500);

// 評価を付ける（主催者）
let evRatePk = '', evRateRank = null;
function openEvRate(pk) {
  const p = evPerson(pk);
  if (!p) return;
  evRatePk = pk;
  evRateRank = p.rank ?? null;
  $('evRateName').textContent = t('{name} の作品', { name: evName(p) });
  $('evRateText').value = p.text || '';
  evRateDraw();
  $('roomModal').hidden = true;
  $('evRateModal').hidden = false;
}
function evRateDraw() {
  const box = $('evRateRanks');
  box.textContent = '';
  EV_RANK().forEach((name, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ev-rank r${i}${evRateRank === i ? ' on' : ''}`;
    b.setAttribute('aria-pressed', String(evRateRank === i));
    b.textContent = name;
    b.addEventListener('click', () => { evRateRank = i; evRateDraw(); });
    box.append(b);
  });
  $('evRateOk').disabled = evRateRank == null;
}
$('evRateOk').addEventListener('click', () => {
  if (evRateRank == null) return;
  $('evRateModal').hidden = true;
  room.client?.evRate(evRatePk, evRateRank, [...$('evRateText').value.trim()].slice(0, 80).join(''));
});
$('evRateCancel').addEventListener('click', () => { $('evRateModal').hidden = true; });

// 評価の発表（全員の画面に大きく。ひとことを先に、少しおいて段階）
let evResTimer = 0, evResTimer2 = 0;
function evShowResult(m) {
  if (!room.ev || ![0, 1, 2].includes(m.rank)) return;
  clearTimeout(evResTimer);
  clearTimeout(evResTimer2);
  const box = $('evResult'), rank = $('evResRank');
  $('evResName').textContent = t('{name} の作品', { name: m.nick || t('名前なし') });
  $('evResText').textContent = m.text || '';
  rank.className = `ev-rank r${m.rank}`;
  rank.textContent = EV_RANK()[m.rank];
  rank.style.visibility = 'hidden';
  box.hidden = false;
  evResTimer = setTimeout(() => { rank.style.visibility = ''; }, m.text ? 1600 : 700);
  evResTimer2 = setTimeout(() => { box.hidden = true; }, 9000);
}
$('evResult').addEventListener('click', () => { clearTimeout(evResTimer); clearTimeout(evResTimer2); $('evResult').hidden = true; });

// 「みんなで編集」のウィンドウの中（イベントにいる間）
function renderEvent(body, el) {
  const ev = room.ev, host = evHost();
  const row = (...xs) => { const r = el('div', 'row'); r.append(...xs); return r; };
  const btn = (text, fn, cls = 'btn') => { const b = el('button', cls, text); b.addEventListener('click', fn); return b; };
  const close = () => { $('roomModal').hidden = true; };
  body.append(el('p', 'room-label', t('イベント')), el('h3', 'room-title', room.info.title || t('お題はまだ決まっていません')), el('p', 'ev-left', evTimeText()));
  if (room.reconnecting) body.append(el('p', 'note', t('つなぎ直しています…')));
  if (host && (ev.phase === 'wait' || ev.phase === 'make')) {
    // お題（部屋の名前と同じ仕組み。描き直しても入れかけの文字を残す）
    const ti = el('input', 'room-input');
    ti.maxLength = 80;
    ti.autocomplete = 'off';
    ti.enterKeyHint = 'done';
    ti.placeholder = t('お題（40 文字まで）');
    ti.setAttribute('aria-label', t('お題'));
    ti.value = room.titleDraft ?? room.info.title ?? '';
    ti.addEventListener('input', () => { room.titleDraft = ti.value; });
    ti.addEventListener('focus', () => { room.titleFocus = true; });
    ti.addEventListener('blur', () => { room.titleFocus = false; });
    const set = btn(t('決める'), () => {
      const v = [...ti.value.trim()].slice(0, 40).join('');
      room.titleDraft = null;
      room.titleFocus = false;
      if (v !== (room.info.title || '')) room.client?.title(v);
    });
    ti.addEventListener('keydown', (e) => { if (e.key === 'Enter') set.click(); });
    const tr = el('div', 'room-title-row');
    tr.append(ti, set);
    body.append(tr);
    if (room.titleFocus && !$('roomModal').hidden) requestAnimationFrame(() => { ti.focus(); ti.setSelectionRange(ti.value.length, ti.value.length); });
  }
  if (host && ev.phase === 'wait') {
    body.append(el('h3', 'room-h', t('作る時間')));
    const r = el('div', 'ev-mins');
    for (const m of EV_MINUTES) {
      const b = btn(t('{m} 分', { m }), () => { room.evMin = m; renderRoomUi(); }, `chip${room.evMin === m ? ' on' : ''}`);
      b.setAttribute('aria-pressed', String(room.evMin === m));
      r.append(b);
    }
    body.append(r, row(
      btn(t('始める'), () => confirmBox(t('イベントを始める'), `${t('{m} 分の時間が始まります。始まったら、土台（曲・テンポ・ブロック）は変えられません。', { m: room.evMin })}${room.song ? '' : `\n\n${t('まだ曲を送っていません。曲がないまま始めますか？')}`}`, t('始める'), () => { room.evWant = ''; room.client?.evStart(room.evMin); }), 'btn primary'),
      btn(t('リンクを送る'), shareRoom),
    ), el('p', 'note', t('参加者は、あなたの今のリミックスから始めます。始まる前に入った人には、先に曲が届きます。')));
  }
  if (host && ev.phase === 'make') {
    body.append(row(
      btn(t('評価に進む'), () => confirmBox(t('評価に進む'), evLeft() > 0 ? t('まだ時間が残っています。編集を締め切って、評価に進みますか？') : t('評価に進みますか？このあと、参加者の作品は変えられません。'), t('進む'), () => { room.evWant = ''; room.client?.evPhase('judge'); }), evLeft() > 0 ? 'btn' : 'btn primary'),
      btn(t('5 分のばす'), () => room.client?.evAdd(5 * 60_000)),
      btn(t('リンクを送る'), shareRoom),
    ));
  }
  if (host && ev.phase === 'judge') {
    body.append(el('p', 'note', t('「流す」を押すと、その作品が全員の画面に出ます。画面の下の「みんなで再生」で一緒に聴いて、「評価する」で発表します。')),
      row(btn(t('結果を出して終わる'), () => {
        const n = ev.people.filter((p) => p.rank == null).length;
        confirmBox(t('結果を出して終わる'), n ? t('まだ評価していない作品が {n} 個あります。終わりますか？', { n }) : t('全員の画面に、結果の一覧が出ます。'), t('終わる'), () => room.client?.evPhase('end'));
      })));
  }
  if (!host) {
    const say = { wait: t('始まるまで待っていてください。始まると、自分の作品を編集できます。'), make: ev.me ? t('自分の作品を作ってください。作品は自動で主催者に届くので、何もしなくて大丈夫です。') : t('見るだけの参加です'), judge: t('主催者が 1 つずつ流します。一緒に聴いてください。') }[ev.phase];
    if (say) body.append(el('p', 'note', say));
  }
  // 参加者の一覧（評価の前は主催者だけが中身を見られる。終わったら、評価の高い順）
  const people = [...ev.people];
  if (ev.phase === 'end') people.sort((a, b) => (b.rank ?? -1) - (a.rank ?? -1));
  if (ev.phase === 'wait') {
    const ms = room.members.filter((m) => !m.host);
    body.append(el('h3', 'room-h', t('集まっている人（{n} 人）', { n: ms.length })));
    const ul = el('ul', 'room-members');
    for (const m of ms) {
      const li = el('li', null, roomWho(m));
      if (m.id === room.you?.id) li.append(el('small', null, t('（あなた）')));
      if (host) { if (room.song) li.append(el('small', null, m.has === room.song.hash ? t('曲が届いた') : t('曲はまだ'))); li.append(evKick(m.id, roomWho(m), el)); }
      ul.append(li);
    }
    body.append(ul);
  } else {
    body.append(el('h3', 'room-h', ev.phase === 'end' ? t('結果') : t('参加者（{n} 人）', { n: people.length })));
    const ul = el('ul', 'room-members ev-people');
    for (const p of people) {
      const li = el('li', room.evView === p.pk && p.pk !== ev.me ? 'now' : null);
      const who = el('span', 'ev-who');
      who.append(evName(p));
      if (p.pk === ev.me) who.append(el('small', null, t('（あなた）')));
      if (host && ev.phase === 'make') who.append(el('small', null, `${t('ブロック {n} 個', { n: p.n || 0 })}${p.at ? ` ・ ${roomAgo(Math.max(0, (room.client ? room.client.serverNow() : Date.now()) - p.at))}` : ''}${p.on ? '' : ` ・ ${t('いません')}`}`));
      if (p.rank != null && p.text) who.append(el('small', null, p.text));
      li.append(who);
      if (p.rank != null) li.append(el('b', `ev-rank r${p.rank}`, EV_RANK()[p.rank]));
      if (host) {
        const acts = el('span', 'room-acts');
        if (ev.phase === 'make') { acts.append(btn(t('見る'), () => { close(); evWatch(p.pk); }, 'chip')); if (p.id) acts.append(evKick(p.id, evName(p), el)); }
        if (ev.phase === 'judge') acts.append(btn(t('流す'), () => { close(); room.client?.evShow(p.pk); }, 'chip'), btn(p.rank == null ? t('評価') : t('付け直す'), () => openEvRate(p.pk), 'chip'));
        li.append(acts);
      }
      ul.append(li);
    }
    if (!people.length) body.append(el('p', 'note', t('まだだれも参加していません')));
    body.append(ul);
    if (host && ev.phase === 'make' && room.other) body.append(row(btn(t('土台に戻る'), () => { close(); evWatch(''); })));
  }
  renderRoomSong(body, el);
  if (host && ev.phase === 'end') body.append(row(btn(t('イベントを閉じる'), () => confirmBox(t('イベントを閉じる'), t('全員がイベントを抜けて、イベントの中身は消えます。参加者の作品は、それぞれの端末に残ります。'), t('閉じる'), () => { close(); room.client?.evClose(); }), 'btn danger')));
  body.append(row(btn(t('イベントを抜ける'), () => {
    if (ev.phase === 'end') { close(); leaveRoom(); return; }
    confirmBox(t('イベントを抜ける'), host ? t('抜けてもイベントは続きます。30 分以内に、公開の部屋の一覧かリンクから戻ると、また主催者になります。') : t('抜けても、作品は主催者に残ります。もう一度入ると、続きから作れます。'), t('抜ける'), () => { close(); leaveRoom(); });
  }, 'btn')));
}
function evKick(id, name, el) {
  const b = el('button', 'chip', t('外す'));
  b.addEventListener('click', () => confirmBox(t('外す'), t('{name}をイベントから外しますか？この端末からは、もう入れなくなります。', { name }), t('外す'), () => room.client?.kick(id)));
  return b;
}

$('roomBadge').addEventListener('click', openRoomModal);
$('roomClose').addEventListener('click', () => { $('roomModal').hidden = true; room.lobby = null; room.titleFocus = false; });

// 公開の部屋が新しくできたお知らせ（左上の |◀ の下に小さく。6 秒で消える。押すとすぐ消える）
// 動きは付けない（パッと出てパッと消える。本人の希望）。更新内容には書かない（本人の希望）。
// オンライン人数のサーバー（server/online）から {newRoom} が届いたら出す（部屋のサーバーが新しい公開の部屋を伝える）。
// 設定の「公開の部屋のお知らせ」で消せる（settings.roomNotice）。部屋にいるとき・部屋の画面を開いているとき・
// プレイモード・プレゼンテーションモードでは出さない。再生中に届いたら、止めたときに出す（1 分以内なら）。30 秒に 1 回まで
function showRoomNotice() {
  clearTimeout(roomNotice.timer);
  roomNotice.pending = 0;
  roomNotice.last = Date.now();
  $('roomNotice').hidden = false;
  roomNotice.timer = setTimeout(hideRoomNotice, 6000);
}
function hideRoomNotice() {
  clearTimeout(roomNotice.timer);
  $('roomNotice').hidden = true;
}
function roomNoticeBlocked() {
  return settings.roomNotice === false || !!room.client || !$('roomModal').hidden || playMode
    || root.classList.contains('presenting') || root.classList.contains('pa-playing');
}
function onNewPublicRoom() {
  if (roomNoticeBlocked() || Date.now() - roomNotice.last < 30000) return;
  if (mode === 'playing') { roomNotice.pending = Date.now(); return; }
  showRoomNotice();
}
function flushRoomNotice() {
  if (!roomNotice.pending) return;
  const fresh = Date.now() - roomNotice.pending < 60000;
  roomNotice.pending = 0;
  if (fresh && !roomNoticeBlocked()) showRoomNotice();
}
$('roomNotice').addEventListener('click', hideRoomNotice);

// ---- 公開の部屋ができたら、この端末に通知する（Web Push。設定の「公開の部屋ができたら通知する」でオンにした端末だけ。はじめはオフ）
// アプリを閉じていても届く。登録・解除は部屋のサーバー（server/room の /push/sub・/push/unsub）、通知を出すのは sw.js。
// 押すと公開の部屋の一覧を開く（開いていなければ ?lobby で開く）。更新内容・使い方には書かない（公開の部屋のお知らせと同じく本人の希望）。
// 鍵を作り直したとき（VAPID_PUBLIC が変わったとき）は、次に開いたときに登録し直す
const VAPID_PUBLIC = 'BLxk-Xmo_1JQP6YUnMuZIUz4vZVrhiwjPn-i1aYZbK40lQqzCB7GxVmILfeJpA8bhI2N_cnV6-pccfeMJSJkK0E';
const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search));
function b64uBytes(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
function sameBytes(buf, bytes) {
  if (!buf) return false;
  const a = new Uint8Array(buf);
  return a.length === bytes.length && a.every((x, i) => x === bytes[i]);
}
const pushRegistration = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('no sw')), 10000))]);
// 登録する（hello：オンにしたとき。新しい登録なら、サーバーが確かめの通知を 1 つ送る）。答えは { ok, sent }
async function pushSubscribe(hello) {
  const reg = await pushRegistration();
  const key = b64uBytes(VAPID_PUBLIC);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameBytes(sub.options?.applicationServerKey, key)) { try { await sub.unsubscribe(); } catch (_) { /* そのまま作り直す */ } sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const res = await fetch(`${ROOM_HTTP}/push/sub`, { method: 'POST', body: JSON.stringify({ sub: sub.toJSON(), lang: getLang(), d: onlineDeviceId(), hello: !!hello }) });
  if (!res.ok) throw new Error(`push ${res.status}`);
  settings.roomPushLang = getLang();
  settings.roomPushAt = Date.now();
  saveSettings();
  return res.json().catch(() => ({}));
}
async function pushUnsubscribe() {
  try {
    const reg = await pushRegistration();
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    fetch(`${ROOM_HTTP}/push/unsub`, { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe();
  } catch (_) { /* 解除できなくても、サーバーは届かなくなった宛先を消す */ }
}
function roomPushNote(text) { $('roomPushState').textContent = text || ''; $('roomPushState').hidden = !text; }
function roomPushUnsupported() {
  return isIOS && !inStandalone
    ? t('iPhone・iPad では、Safari の共有ボタンから「ホーム画面に追加」した RHRE Web で使えます')
    : t('この端末・ブラウザでは通知を使えません');
}
$('roomPushToggle').addEventListener('change', async () => {
  const box = $('roomPushToggle');
  if (!box.checked) {
    settings.roomPush = false;
    saveSettings();
    roomPushNote('');
    await pushUnsubscribe();
    return;
  }
  if (!pushCan()) { box.checked = false; roomPushNote(roomPushUnsupported()); return; }
  // 許可を聞くのは、押したすぐあと（iPhone は、押したときでないと聞けない）
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') { box.checked = false; roomPushNote(t('通知が許可されていません。端末の設定で、RHRE Web の通知を許可してください')); return; }
  box.disabled = true;
  roomPushNote(t('登録しています…'));
  try {
    const r = await pushSubscribe(true);
    settings.roomPush = true;
    saveSettings();
    roomPushNote(r.sent === 201 ? t('オンにしました。確かめの通知を 1 つ送りました') : t('オンにしました'));
  } catch (_) {
    box.checked = false;
    settings.roomPush = false;
    saveSettings();
    roomPushNote(t('登録できませんでした。ネットにつながっているか確かめて、もう一度試してください'));
  }
  box.disabled = false;
});
// 開いたとき（1 日に 1 回）・画面の言語を変えたとき：登録し直す（通知の言葉を合わせる・サーバーから消えた登録を戻す）
async function syncRoomPush() {
  if (!settings.roomPush || !pushCan()) return;
  if (Notification.permission !== 'granted') { settings.roomPush = false; saveSettings(); return; }
  if (settings.roomPushLang === getLang() && Date.now() - (settings.roomPushAt || 0) < 24 * 3600e3) return;
  try { await pushSubscribe(false); } catch (_) { /* 次に開いたときにまた */ }
}
// 通知を押したとき：公開の部屋の一覧を開く（部屋にいるときは、部屋の画面を開くだけ）
function openLobbyFromPush() {
  openRoomModal();
  if (room.client) return;
  room.step = 'join';
  showLobby();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.t === 'openLobby') openLobbyFromPush(); });
// お試し（見た目の確認用）：URL に ?demo=roomnotice（確認用のページは window.RHRE_DEMO でも）で 10 秒ごとに出す。設定で消していれば出さない
if ((new URLSearchParams(location.search).get('demo') || window.RHRE_DEMO) === 'roomnotice') {
  const demo = () => { if (!roomNoticeBlocked()) showRoomNotice(); };
  setTimeout(demo, 1500);
  setInterval(demo, 10000);
}

// 動作確認用（URL に ?debug を付けたときだけ）
if (/[?&]debug\b/.test(location.search)) window.__rhre = { view, engine, player, get remix() { return remix; }, get judge() { return judge; }, get musicBuf() { return musicBuf; }, get videoBlob() { return videoBlob; }, get videoDiag() { return videoDiag; }, room, loadMusic: (bytes, name) => loadMusicBytes(bytes, name), askTempo: () => askTempo(null), addTexture: (hash, bytes) => addTextureImage(hash, bytes), pickTexture: (ent) => pickTexture(ent), edit: (fn) => edit(fn), undo: () => undo(), redo: () => redo(), createRoom: (pub) => createRoom(pub, true), joinRoom: (code) => joinRoom(code), leaveRoom: () => leaveRoom(), addCustomFiles: (files) => addCustomSoundFiles(files), importCustom: (entries, fb) => importCustomEntries(entries, fb), placeAt: (o, beat, track) => placeAt(o, beat, track), buildRhref: () => buildRhref(), openBuffer: (ab, name) => openBuffer(ab, name), sndCheck: () => roomSndCheck(), rebuildPacks: () => { buildCustomPacks(); return refreshCustomInRemix(); }, get customSounds() { return customSounds; }, get customPacks() { return customPacks; }, store, chatTr: () => ({ on: chatTrOn, q: trQueue.length, inflight: trInflight, sent: trSentAt.length, list: [...chatTr].map(([k, v]) => [k.slice(0, 30), v.s]), tries: [...trTries] }) };

applySettings();
setStatus(t('読み込み中…')); // index.html の最初の文字は日本語なので、画面の言語で出し直す
// 訳の読み込みが間に合わなかったときは、届いたら切り替える
langLate?.then((l) => { if (l && uiLang() === l) refreshLanguage(); });
(async () => {
  await restoreCustomSounds().catch(() => {});
  await restoreCustomPacks().catch(() => {});
  const pick = await pickSlot().catch((e) => { console.error('pickSlot', e); if (slot === null) slot = ''; return {}; });
  const hadSave = !pick.copy && !!(await store.get(slotKey('remix')))?.json;
  const restored = await openAutosave(pick.copy || undefined).catch(() => false);
  if (pick.moved) toast(t('閉じたタブのリミックスを、メニューの「前のリミックス」に取っておきました'), 7000, 'info');
  if (!restored) {
    await openSample(); // 開けなかった自動保存は、上書きする前に「前のリミックス」へ移る（withLoading）
    if (hadSave) toast(t('前回のリミックスを開けなかったので、メニューの「前のリミックス」に取っておきました'), 7000, 'info');
  }
  // ブラウザに、このサイトのデータを消さないようお願いする（v1.31.0。Firefox は確かめの画面が出るので頼まない）
  try {
    if (navigator.storage?.persist && !/Firefox\//.test(navigator.userAgent)) navigator.storage.persisted().then((p) => p || navigator.storage.persist()).catch(() => {});
  } catch (_) { /* 使えない */ }
  maybeStartTour();
  maybeJoinRoom();
  // 通知を押して開いたとき（?lobby）：公開の部屋の一覧を開く
  const q = new URLSearchParams(location.search);
  if (q.has('lobby')) {
    q.delete('lobby');
    history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
    if (!root.classList.contains('gate-ios') && !root.classList.contains('gate-android')) openLobbyFromPush();
  }
  setTimeout(syncRoomPush, 4000);
})();
