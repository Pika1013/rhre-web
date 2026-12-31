import { displayPlan, displayAt, boundarySegments, DISPLAY_TYPE } from './gamedisplay.js?v=1';
// エディタ画面（トラックとエンティティ）の描画とタッチ操作。見た目は RHRE fresh のデスクトップ版の配置に合わせている。

export let FONT = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Hiragino Sans", system-ui, sans-serif';
// 画面の言語に合わせて変える（中国語は台湾の字体に。index.html の --font と同じもの）
export function setCanvasFont(f) { if (f) FONT = f; }

// マウスやトラックパッドを使える（右の端の上下のつまみを出す。v1.51.0）
const FINE_POINTER = typeof matchMedia === 'function' ? matchMedia('(any-pointer: fine)') : null;
export const C = {
  bg: '#242424',
  gridRGB: '156,199,238',
  grid: '#9cc7ee',
  beatNum: '#a8cbeb',
  timeSig: 'rgba(122, 162, 206, 0.85)',
  music: '#ff2a2a',
  playback: '#1fe01f',
  tempoTri: '#2b34b8',
  tempoText: '#5361ff',
  volText: '#ff9d2e',
  playhead: '#ffe14d',
  select: '#19f0ff',
  entity: {
    cue: '#d6d6d6',
    pattern: '#8fb3ff',
    keepTheBeat: '#ffc56e',
    equidistant: '#ff9393',
    randomCue: '#c7a2ff',
    multiCue: '#f4a8d8',
    pitchDependent: '#a3dcff',
    special: '#9b9b9b',
    // RHRE fresh の getRenderColor と同じく、プレイアロング・画像・Music Distortion・ピッチベンドはキューの色、メジャーは繰り返しの色
    playalongEntity: '#d6d6d6',
    textureEntity: '#d6d6d6',
    musicDistortEntity: '#d6d6d6',
    pitchBenderEntity: '#d6d6d6',
    tapeMeasure: '#ffc56e',
    missing: '#ff4d4d',
  },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

export function fmtTime(sec) {
  const neg = sec < 0;
  const s = Math.abs(sec);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${neg ? '-' : ''}${String(m).padStart(2, '0')}:${r.toFixed(3).padStart(6, '0')}`;
}

// キャンバスに描く言葉（設定で英語にできる）
// 画像のブロックの絵の大きさ（v1.31.0、RHRE Web だけ）：トラックの段ぜんぶの高さに対する %（10〜100）。
// ent.extra に入れるので .rhref のブロックにそのまま書かれる（RHRE fresh は知らない値なので読み飛ばす）。無ければ 100
export const TEX_SIZE_KEY = 'rhreWebTexSize';
export const texSizeOf = (e) => Math.min(100, Math.max(10, Math.round(Number(e.extra?.[TEX_SIZE_KEY]) || 100)));
export const LABELS = { music: '音楽開始', playback: '再生開始', volume: '音量', tempoHint: 'ここをタップでテンポ、拍子、音量を変更できます→', noTexture: '<画像なし>' };

// プレゼンテーション（と動画）では出さないブロック（RHRE fresh の hideInPresentationMode）
const HIDE_IN_PRESENTATION = new Set(['subtitleEntity', 'shakeEntity', 'tapeMeasure', 'musicDistortEntity', 'playalongEntity', DISPLAY_TYPE]);

// プレイアロングのブロックのアイコン（RHRE fresh の images/gameicon/playable_entities.png）
const PLAYALONG_ICON = new Image();
PLAYALONG_ICON.src = 'assets/playalong/playable_entities.png?v=1';

// 曲名・アーティスト名の帯（RHRE fresh の images/ui/song_title.png。640×32、右の端が斜め）
const SONG_BAR = new Image();
SONG_BAR.src = 'assets/ui/song_title.png?v=1';
const SONG_BAR_SEC = 0.5; // 出入りにかかる秒（RHRE fresh の SONG_SUBTITLE_TRANSITION）
// libGDX の Interpolation.circle
const circleEase = (a) => (a <= 0.5 ? (1 - Math.sqrt(1 - (2 * a) ** 2)) / 2 : (Math.sqrt(1 - (2 * a - 2) ** 2) + 1) / 2);
const hiddenBar = () => ({ str: '', at: -Infinity, out: false });

// 選んでいる画像は、RHRE fresh と同じく選択の色（0, 0.75, 0.75）を掛けた絵にする
const tintCache = new WeakMap();
function tintedImage(img) {
  let c = tintCache.get(img);
  if (c) return c;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = 'rgb(0,191,191)';
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0);
  tintCache.set(img, c);
  return c;
}

// テーマ（色）。トラックまわりの色を入れ替える
const THEMES = {
  dark: { bg: '#242424', grid: '#9cc7ee', beatNum: '#a8cbeb', timeSig: 'rgba(122, 162, 206, 0.85)', tempoTri: '#2b34b8', tempoText: '#5361ff', gridRGB: '156,199,238' },
  black: { bg: '#000000', grid: '#7fb0de', beatNum: '#9cc2e6', timeSig: 'rgba(110, 150, 196, 0.8)', tempoTri: '#3a44d0', tempoText: '#7480ff', gridRGB: '127,176,222' },
  light: { bg: '#eef1f5', grid: '#5d84ad', beatNum: '#3c5f85', timeSig: 'rgba(70, 110, 160, 0.45)', tempoTri: '#2b34b8', tempoText: '#2b34b8', gridRGB: '93,132,173' },
};
// 名前（ダーク・ブラック・ライト）か、色の組 { bg, grid, gridRGB, beatNum, timeSig, tempoTri, tempoText } を受け取る
export function applyTheme(spec) {
  const t = typeof spec === 'string' ? (THEMES[spec] || THEMES.dark) : spec;
  for (const k of Object.keys(t)) C[k] = t[k];
}

const iconCache = new Map();
function getIcon(url, onload) {
  if (!url) return null;
  let e = iconCache.get(url);
  if (!e) {
    const img = new Image();
    // ほかのサイト（jsDelivr）の絵は、許可を付けて読む。付けないと、描いたキャンバスを動画にできなくなる
    if (/^https?:/.test(url) && !url.startsWith(location.origin)) img.crossOrigin = 'anonymous';
    e = { img, ok: false };
    img.onload = () => { e.ok = true; onload?.(); };
    img.src = url;
    iconCache.set(url, e);
  }
  return e.ok ? e.img : null;
}
export { getIcon };

// 今のゲームの区間と「ゲームの表示」ブロックは js/gamedisplay.js（video.js と同じものを使う）

// アイコンを読み終わるまで待つ（動画の書き出しで、最初のコマからアイコンが出るように）。読めなければ null
export function loadIcon(url, timeoutMs = 8000) {
  return new Promise((res) => {
    if (!url) { res(null); return; }
    const now = getIcon(url);
    if (now) { res(now); return; }
    const e = iconCache.get(url);
    const done = () => { clearTimeout(timer); res(e.ok || (e.img.complete && e.img.naturalWidth) ? e.img : null); };
    const timer = setTimeout(done, timeoutMs);
    e.img.addEventListener('load', () => { e.ok = true; done(); }, { once: true });
    e.img.addEventListener('error', done, { once: true });
  });
}

function fitImage(g, img, x, y, side) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const k = side / Math.max(iw, ih);
  const w = iw * k, h = ih * k;
  g.drawImage(img, x + (side - w) / 2, y + (side - h) / 2, w, h);
}

export class EditorView {
  // fixed：動画の書き出し用。画面に置かないキャンバスに、決めた大きさ（W×H を scale 倍）で描く。触る操作は付けない
  constructor(canvas, handlers = {}, fixed = null) {
    this.cv = canvas;
    this.fixed = fixed;
    this.ctx = canvas.getContext('2d');
    this.h = handlers;
    this.remix = null;
    this.ppb = 48;
    this.scrollBeat = -2;
    this.playhead = null;
    // プレゼンテーション中に左上に出す今のゲーム { x, cy, maxW, info }（app.js が入れる）。null なら出さない
    this.gameDisplay = null;
    this.selection = new Set();
    // 選んでいるテンポの変更の拍（v1.28.0。範囲選択の枠をテンポの段まで広げる・複数選択中に印をタップ）
    this.tempoSel = new Set();
    this.armed = null; // 置こうとしている項目 { width, height, name, color }
    this.drop = null; // 一覧からドラッグ中の置き場所 { beat, track, width, height, valid }
    this.flagDrag = null; // 旗をドラッグ中 { kind: 'music' | 'playback', beat }
    this.hover = null; // マウスで置く位置の目安
    this.moveState = null;
    this.resizeState = null;
    this.snap = 0.25;
    this.dirty = true;
    this.lastUser = 0;
    this.pointers = new Map();
    this.momentum = null;
    this.bgImage = null; // { img, fit: 'cover' | 'contain', alpha }
    this.resize();
    if (fixed) return;
    new ResizeObserver(() => { this.resize(); this.dirty = true; }).observe(canvas);
    this.bindInput();
  }

  setRemix(remix) {
    this.remix = remix;
    this.selection.clear();
    this.tempoSel.clear();
    this.ppb = clamp(this.W / 14, 26, 90);
    this.scrollBeat = remix.playbackStart - (this.W * 0.3) / this.ppb;
    this.dirty = true;
  }

  resize() {
    if (this.fixed) {
      const { W, H, scale } = this.fixed;
      this.W = W; this.H = H; this.dpr = scale;
      this.cv.width = Math.round(W * scale);
      this.cv.height = Math.round(H * scale);
      return;
    }
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.W = Math.max(1, r.width);
    this.H = Math.max(1, r.height);
    this.cv.width = Math.round(this.W * dpr);
    this.cv.height = Math.round(this.H * dpr);
    this.dpr = dpr;
  }

  layout() {
    const tc = this.remix ? this.remix.trackCount : 5;
    const compact = this.H < 260;
    // ゲーム一覧を開いているあいだは、上の旗の欄と目盛りを小さくしてトラックを上に詰める（下のテンポの段はそのまま）
    const tight = compact || this.compactTop;
    const infoH = tight ? 36 : clamp(this.H * 0.16, 46, 74);
    const rulerH = tight ? 18 : 22;
    const tempoH = compact ? 24 : 38;
    const avail = this.H - infoH - rulerH - tempoH - 6;
    // 動画（fitTracks）は、トラックが多くても全部が入るように細くする（18 段までは今までと同じ）
    const rowH = this.fitTracks ? Math.min(64, avail / tc) : clamp(avail / tc, 18, 64);
    const contentH = infoH + rulerH + rowH * tc + tempoH + 6;
    const maxScrollY = Math.max(0, contentH - this.H);
    if (this.stickBottom !== false) this.scrollY = maxScrollY;
    this.scrollY = clamp(this.scrollY || 0, 0, maxScrollY);
    const top = -this.scrollY;
    const tracksTop = top + infoH + rulerH;
    const tracksBottom = tracksTop + rowH * tc;
    // トラックのうち画面に見えている所（多くて上下に動かしているとき、拍子の数字やプレイモードのボタンはこの真ん中に）
    const visTop = Math.max(tracksTop, 0);
    const visBottom = Math.max(visTop, Math.min(tracksBottom, this.H));
    return { infoH, rulerH, tempoH, rowH, top, maxScrollY, tracksTop, tracksBottom, visTop, visBottom, tc };
  }

  // トラックが 11 以上で、上の目盛りが隠れたときにトラックの上に出す、小さな拍の数字の帯か（v1.51.0。押すと再生位置。v1.52.2）
  guideStripAt(y, L) {
    if (!this.remix || L.tc < 11 || this.fixed || this.h.iconsOnly?.() || this.playMode || L.tracksTop >= L.rulerH) return false;
    return y >= L.visTop && y <= L.visTop + 16;
  }

  // 範囲選択の枠の始まりの、今の画面の上の位置（始まりはトラックの上に固定。v1.52.1）
  boxY0(box) { return box.c0 - this.scrollY; }

  // 上下の位置を変える（いちばん下に着いたら、またトラックの数などが変わっても下にくっつく）
  setScrollY(y, L = this.layout()) {
    this.scrollY = clamp(y, 0, L.maxScrollY);
    this.stickBottom = this.scrollY >= L.maxScrollY - 1;
  }

  // 右の端の上下のつまみ（v1.51.0）：マウスなどを使えて、トラックが画面に入りきらないときだけ。
  // ふだんの編集画面だけ（プレゼンテーション・プレイモード・動画では出さない）。上は « » のボタンを避ける
  vbarGeom(L) {
    if (!(L.maxScrollY > 0) || this.fixed || this.h.iconsOnly?.() || this.h.lockY?.() || !FINE_POINTER?.matches) return null;
    const top = 44, bottom = this.H - 4, len = bottom - top;
    if (len < 40) return null;
    const th = Math.max(24, (len * this.H) / (this.H + L.maxScrollY));
    const y = top + (clamp(this.scrollY, 0, L.maxScrollY) / L.maxScrollY) * (len - th);
    return { x: this.W - 10, w: 7, top, bottom, len, th, y, hit: this.W - 16 };
  }

  x(beat) { return (beat - this.scrollBeat) * this.ppb; }
  beatAt(x) { return this.scrollBeat + x / this.ppb; }
  get visibleBeats() { return this.W / this.ppb; }

  centerOn(beat) {
    this.scrollBeat = beat - this.visibleBeats / 2;
    this.lastUser = performance.now();
    this.dirty = true;
  }

  zoomBy(f, anchorX = this.W / 2) {
    const b = this.beatAt(anchorX);
    this.ppb = clamp(this.ppb * f, 6, 600);
    this.scrollBeat = b - anchorX / this.ppb;
    this.dirty = true;
  }

  follow(beat) {
    if (performance.now() - this.lastUser < 1800 || this.pointers.size) return;
    const target = beat - (this.W * 0.3) / this.ppb;
    if (Math.abs(target - this.scrollBeat) > 1e-4) { this.scrollBeat = target; this.dirty = true; }
  }

  // ---------------------------------------------------------------- 入力
  // 1本指: 選択中のブロックの上から → 移動 ／ 選択中の伸ばせるブロックの端 → 長さ変更 ／ それ以外 → スクロール
  // タップ: ブロック → 選択、空き → 置く（置く項目を選んでいるとき）か選択解除、上の目盛り → 再生開始位置、テンポの段 → テンポ

  snapFloor(b) { return this.snap > 0 ? Math.floor(b / this.snap + 1e-6) * this.snap : b; }
  snapRound(b) { return this.snap > 0 ? Math.round(b / this.snap) * this.snap : b; }

  // トラックは RHRE fresh と同じく下から数える（0 が一番下の段）。保存するファイルの数字もそのまま RHRE fresh と同じ向き
  trackAt(y, L) { return L.tc - 1 - Math.floor((y - L.tracksTop) / L.rowH); }
  // トラック track から height 段ぶんのブロックの、画面の上の端
  trackY(track, height, L) { return L.tracksTop + (L.tc - track - height) * L.rowH; }

  // 旗をつかんだか：上半分の赤い旗＝音楽開始、下半分と目盛りの緑の旗＝再生開始
  flagAt(x, y, L) {
    if (!this.remix || y >= L.tracksTop) return null;
    const R = this.remix;
    const mx = this.x(R.tempo.s2b(R.musicStartSec));
    const px = this.x(R.playbackStart);
    const tol = 22;
    const upper = y < L.top + L.infoH * 0.5;
    if (upper && Math.abs(x - mx) <= tol) return 'music';
    if (!upper && Math.abs(x - px) <= tol) return 'playback';
    if (upper && Math.abs(x - px) <= tol && Math.abs(x - mx) > tol) return 'playback';
    return null;
  }

  // 選択中で伸ばせるブロックの端に触れたか
  edgeAt(x, y, L) {
    if (this.selection.size !== 1 || !this.h.canEdit?.()) return null;
    const e = [...this.selection][0];
    if (!this.h.isStretchable?.(e)) return null;
    const top = this.trackY(e.track, e.height, L);
    if (y < top - 4 || y > top + e.height * L.rowH + 4) return null;
    const x0 = this.x(e.beat), x1 = this.x(e.beat + e.width);
    const grip = Math.min(18, Math.max(8, (x1 - x0) / 3));
    if (x >= x1 - grip && x <= x1 + 10) return { ent: e, side: 'R' };
    if (x >= x0 - 10 && x <= x0 + grip) return { ent: e, side: 'L' };
    return null;
  }

  bindInput() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => {
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベントなど */ }
      this.pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      this.momentum = null;
      this.lastUser = performance.now();
      if (this.pointers.size === 1) {
        const L = this.remix ? this.layout() : null;
        // 右の端の上下のつまみ（v1.51.0。パソコンでトラックが画面に入りきらないとき）：マウスでつかんで上下に動かす。
        // つまみの外を押したら、そこへつまみの真ん中を持ってくる
        const vb = L && e.pointerType === 'mouse' && e.button === 0 ? this.vbarGeom(L) : null;
        if (vb && e.offsetX >= vb.hit) {
          let grab = e.offsetY - vb.y;
          if (grab < 0 || grab > vb.th) {
            grab = vb.th / 2;
            this.setScrollY(((e.offsetY - grab - vb.top) / Math.max(1, vb.len - vb.th)) * L.maxScrollY, L);
          }
          const now = performance.now();
          this.drag = { mode: 'vbar', grab, x0: e.offsetX, y0: e.offsetY, s0: this.scrollBeat, t0: now, moved: true, vx: 0, lx: e.offsetX, lt: now };
          this.dirty = true;
          return;
        }
        // マウスの右・中ボタン（RHRE fresh のパソコン版と同じ。Editor.touchDown）：
        //  右クリック（何もない所）＝再生開始の旗を、押している間マウスの位置へ（目盛りに合わせる）
        //  中クリック・Ctrl＋右クリック（何もない所）＝音楽開始の旗（Shift を押している間は目盛りに合わせない）
        //  中クリック・Ctrl＋右クリック（ブロックの上）＝そのゲームを一覧で開く
        //  右クリック（1 つだけ選んでいる字幕・画像のブロック）＝文字の編集・画像を選ぶ
        const mb = e.pointerType === 'mouse' ? e.button : 0;
        if (mb === 1 || mb === 2) {
          this.drag = null;
          if (L) {
            const ctrl = e.ctrlKey || e.metaKey;
            const musicBtn = !(e.shiftKey || e.altKey) && ((mb === 1 && !ctrl) || (mb === 2 && ctrl));
            const playBtn = !musicBtn && mb === 2 && !(e.shiftKey || e.altKey || ctrl);
            const hit = e.offsetY >= L.tracksTop && e.offsetY <= L.tracksBottom ? this.hitTest(e.offsetX, e.offsetY, L) : null;
            if (hit && mb === 2 && this.selection.size === 1) {
              if (this.selection.has(hit)) this.h.onEntityContext?.(hit);
            } else if (hit && musicBtn) {
              this.h.onRevealGame?.(hit);
            } else if (!hit && ((musicBtn && this.h.canEdit?.()) || (playBtn && this.h.canMovePlayback?.()))) {
              const kind = musicBtn ? 'music' : 'playback';
              const now = performance.now();
              this.drag = { mode: 'mflag', kind, x0: e.offsetX, y0: e.offsetY, s0: this.scrollBeat, t0: now, moved: true, vx: 0, lx: e.offsetX, lt: now };
              this.flagDrag = { kind, beat: this.snapRound(this.beatAt(e.offsetX)) };
            }
          }
          this.dirty = true;
          return;
        }
        let mode = 'scroll', edge = null, anchor = null;
        const flag = L ? this.flagAt(e.offsetX, e.offsetY, L) : null;
        // テンポ・音量の印：指は長押しでつかむ、マウスはそのままドラッグ
        const mark = L && !flag && e.offsetY > L.tracksBottom && e.offsetY <= L.tracksBottom + L.tempoH + 6 && this.h.canEdit?.()
          ? this.markerAt(e.offsetX, e.offsetY, L) : null;
        // テンポの段（v1.28.0）：複数選択中はなぞると範囲選択（印の上からでも）。マウスは空いている所からのドラッグで範囲選択
        const inTempoRow = L && !flag && e.offsetY > L.tracksBottom && e.offsetY <= L.tracksBottom + L.tempoH + 6 && this.h.canEdit?.() && !this.armed;
        if (flag && (this.h.canEdit?.() || (flag === 'playback' && this.h.canMovePlayback?.()))) mode = flag;
        // v1.38.0：複数選択中でも、選んでいるテンポの印の上からはつかめる（指は長押し、マウスはそのままドラッグ。タップは選ぶ・外す）
        else if (inTempoRow && ((this.h.isMultiSelect?.() && !(mark?.kind === 'tempo' && this.isTempoSelected(mark.from)))
          || (e.pointerType === 'mouse' && !mark))) mode = 'box';
        else if (mark && e.pointerType === 'mouse') mode = 'marker';
        else if (L && e.offsetY >= L.tracksTop && e.offsetY <= L.tracksBottom && !this.guideStripAt(e.offsetY, L)) {
          edge = this.edgeAt(e.offsetX, e.offsetY, L);
          if (edge) mode = 'resize';
          else {
            const hit = this.hitTest(e.offsetX, e.offsetY, L);
            if (hit && this.selection.has(hit) && this.h.canEdit?.()) { mode = 'move'; anchor = hit; }
            else if (!hit && !this.armed && this.h.canEdit?.() && (e.pointerType === 'mouse' || this.h.isMultiSelect?.())) mode = 'box';
            // マウスで選んでいないブロックからドラッグしたときも範囲選択（RHRE fresh と同じ。動かさずに離せば、そのブロックを選ぶ）
            else if (hit && !this.armed && this.h.canEdit?.() && e.pointerType === 'mouse') mode = 'box';
          }
        }
        const isMouse = e.pointerType === 'mouse';
        this.drag = {
          mode, edge, anchor, x0: e.offsetX, y0: e.offsetY, s0: this.scrollBeat, t0: performance.now(), moved: false, vx: 0, lx: e.offsetX, lt: performance.now(),
          shift: e.shiftKey || e.ctrlKey || e.metaKey, mouse: isMouse,
          // マウスの範囲選択：Shift で足す、Ctrl（Mac は ⌘）で反転（RHRE fresh の SelectionMode）
          invert: isMouse && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey,
          // マウスで Alt を押しながら動かすと、コピーを動かす（もとは残す）
          copy: isMouse && mode === 'move' && e.altKey,
        };
        if (mode === 'box') this.box = { b0: this.beatAt(e.offsetX), c0: e.offsetY + this.scrollY, b1: this.beatAt(e.offsetX), x1: e.offsetX, y1: e.offsetY };
        this.markerDrag = mode === 'marker' ? { ...mark, beat: mark.from, valid: true } : null;
        // 指で空き地を長押し → 範囲選択を始める
        clearTimeout(this.longTimer);
        if (mark && mode === 'scroll') {
          const d = this.drag;
          this.longTimer = setTimeout(() => {
            if (this.drag !== d || d.moved || this.pointers.size !== 1) return;
            d.mode = 'marker';
            d.moved = true;
            this.markerDrag = { ...mark, beat: mark.from, valid: true };
            this.h.onMarkerGrab?.(mark.kind);
            try { navigator.vibrate?.(12); } catch (_) { /* 未対応 */ }
            this.dirty = true;
          }, 420);
        }
        if (mode === 'scroll' && e.pointerType !== 'mouse' && L && !this.armed && this.h.canEdit?.()
          && ((e.offsetY >= L.tracksTop && e.offsetY <= L.tracksBottom && !this.guideStripAt(e.offsetY, L) && !this.hitTest(e.offsetX, e.offsetY, L)) || (inTempoRow && !mark))) {
          const d = this.drag;
          this.longTimer = setTimeout(() => {
            if (this.drag !== d || d.moved || this.pointers.size !== 1) return;
            d.mode = 'box';
            d.moved = true;
            d.x0 = d.lx;
            this.box = { b0: this.beatAt(d.x0), c0: d.y0 + this.scrollY, b1: this.beatAt(d.x0), x1: d.x0, y1: d.y0 };
            this.h.onBoxStart?.();
            try { navigator.vibrate?.(12); } catch (_) { /* 未対応 */ }
            this.dirty = true;
          }, 420);
        }
        this.pinch = null;
        this.boxPan = null;
      } else if (this.pointers.size === 2 && e.pointerType !== 'mouse' && this.drag?.mode === 'box' && this.box) {
        // 範囲選択の途中に、もう 1 本の指で触れた：その指で全体を動かす（左右・上下。枠の始まりはトラックの上に残る。v1.52.2）
        this.boxPan = { id: e.pointerId, x0: e.offsetX, y0: e.offsetY, s0: this.scrollBeat, sy0: this.scrollY };
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const mid = (a.x + b.x) / 2;
        this.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, ppb0: this.ppb, midBeat: this.beatAt(mid) };
        this.drag = null;
        this.moveState = null;
        this.resizeState = null;
        this.markerDrag = null;
      }
      this.dirty = true;
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) {
        // マウスのホバー：置く位置の目安を出す
        if (e.pointerType === 'mouse' && this.armed && this.remix) {
          const L = this.layout();
          const t = this.trackAt(e.offsetY, L);
          this.hover = t >= 0 && t < L.tc ? { beat: this.snapFloor(this.beatAt(e.offsetX)), track: t } : null;
          this.dirty = true;
        }
        return;
      }
      p.x = e.offsetX; p.y = e.offsetY;
      this.lastUser = performance.now();
      if (this.boxPan && e.pointerId === this.boxPan.id) {
        const bp = this.boxPan;
        this.scrollBeat = bp.s0 - (e.offsetX - bp.x0) / this.ppb;
        const L2 = this.layout();
        if (!this.h.lockY?.() && L2.maxScrollY > 0) {
          this.stickBottom = false;
          this.scrollY = clamp(bp.sy0 - (e.offsetY - bp.y0), 0, L2.maxScrollY);
          if (this.scrollY >= L2.maxScrollY - 1) this.stickBottom = true;
        }
        // 枠の終わりは、範囲選択の指のある所のまま
        if (this.box && this.box.x1 != null) this.box.b1 = this.beatAt(this.box.x1);
        this.dirty = true;
        return;
      }
      if (this.pinch && this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.ppb = clamp(this.pinch.ppb0 * (d / this.pinch.d0), 6, 600);
        this.scrollBeat = this.pinch.midBeat - ((a.x + b.x) / 2) / this.ppb;
        this.dirty = true;
        return;
      }
      const d = this.drag;
      if (!d) return;
      const dx = e.offsetX - d.x0, dy = e.offsetY - d.y0;
      if (!d.moved && Math.hypot(dx, dy) > 7) d.moved = true;
      if (!d.moved) return;
      const L = this.layout();
      if (d.mode === 'vbar') {
        const vb = this.vbarGeom(L);
        if (vb) this.setScrollY(((e.offsetY - d.grab - vb.top) / Math.max(1, vb.len - vb.th)) * L.maxScrollY, L);
        this.dirty = true;
        return;
      }
      if (d.mode === 'mflag') {
        // 右・中ボタンで旗を動かしている：マウスの位置へ（音楽開始は Shift を押している間、目盛りに合わせない）
        const b = this.beatAt(e.offsetX);
        this.flagDrag = { kind: d.kind, beat: d.kind === 'music' && e.shiftKey ? b : this.snapRound(b) };
        this.edgeScroll(e.offsetX);
      } else if (d.mode === 'music' || d.mode === 'playback') {
        const R = this.remix;
        if (d.mode === 'music') {
          // 音楽開始も、行き先を目盛りにぴったり合わせる
          const orig = R.tempo.s2b(R.musicStartSec);
          this.flagDrag = { kind: 'music', beat: this.snapRound(orig + this.beatAt(e.offsetX) - this.beatAt(d.x0)) };
        } else {
          this.flagDrag = { kind: 'playback', beat: this.snapRound(this.beatAt(e.offsetX)) };
        }
        this.edgeScroll(e.offsetX);
      } else if (d.mode === 'marker') {
        const md = this.markerDrag;
        if (md) {
          let b = this.snapRound(this.beatAt(e.offsetX));
          // 最初のテンポ（拍0）より前・同じ位置には動かせない
          if (md.kind === 'tempo') b = Math.max(b, this.snap > 0 ? this.snap : 0.0625);
          md.beat = b;
          md.valid = this.h.validateMarkerMove?.(md.kind, md.from, b) ?? true;
        }
        this.edgeScroll(e.offsetX);
      } else if (d.mode === 'box') {
        if (this.box) { this.box.b1 = this.beatAt(e.offsetX); this.box.x1 = e.offsetX; this.box.y1 = e.offsetY; }
        this.edgeScroll(e.offsetX);
      } else if (d.mode === 'move') {
        // つかんだブロックの行き先を、目盛りにぴったり合わせる（1/32 で置いたものを 1/8 で動かしても 1/8 の位置へ）
        const raw = this.beatAt(e.offsetX) - this.beatAt(d.x0);
        const a = d.anchor ? d.anchor.beat : 0;
        const dBeat = this.snapRound(a + raw) - a;
        const dTrack = -Math.round(dy / L.rowH); // 下から数えるので、指を上に動かすとトラックが増える
        // マウスでトラックの下（ゲームの一覧のほう）まで持っていくと消す（RHRE fresh と同じ）
        const del = d.mouse && e.offsetY > this.H;
        if (!this.moveState || this.moveState.dBeat !== dBeat || this.moveState.dTrack !== dTrack || this.moveState.del !== del) {
          this.moveState = { dBeat, dTrack, del, valid: !del && (this.h.validateMove?.(dBeat, dTrack, d.copy) ?? true) };
        }
        this.edgeScroll(e.offsetX);
      } else if (d.mode === 'resize') {
        const ent = d.edge.ent;
        const minW = Math.max(this.snap || 0.0625, 0.0625);
        const pos = this.snapRound(this.beatAt(e.offsetX));
        let beat = ent.beat, width = ent.width;
        if (d.edge.side === 'R') width = Math.max(minW, pos - ent.beat);
        else { const end = ent.beat + ent.width; beat = Math.min(pos, end - minW); width = end - beat; }
        this.resizeState = { ent, beat, width, valid: this.h.validateResize?.(ent, beat, width) ?? true };
        this.edgeScroll(e.offsetX);
      } else {
        this.scrollBeat = d.s0 - dx / this.ppb;
        const L2 = this.layout();
        if (this.h.lockY?.()) this.stickBottom = true;
        else if (L2.maxScrollY > 0) {
          if (d.sy0 == null) d.sy0 = this.scrollY;
          this.stickBottom = false;
          this.scrollY = clamp(d.sy0 - dy, 0, L2.maxScrollY);
          if (this.scrollY >= L2.maxScrollY - 1) this.stickBottom = true;
        }
        const t = performance.now();
        const dt = Math.max(1, t - d.lt);
        d.vx = 0.8 * ((e.offsetX - d.lx) / dt) + 0.2 * d.vx;
        d.vy = 0.8 * ((e.offsetY - (d.ly ?? d.y0)) / dt) + 0.2 * (d.vy || 0);
        d.lx = e.offsetX; d.ly = e.offsetY; d.lt = t;
      }
      this.dirty = true;
    });
    const up = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      this.lastUser = performance.now();
      if (this.boxPan) {
        const bp = this.boxPan;
        this.boxPan = null;
        // 動かしていた指を離した：範囲選択はそのまま続く
        if (e.pointerId === bp.id) { this.dirty = true; return; }
        // 範囲選択の指を離した：選び終えて、残った指はそのまま全体を動かす
        queueMicrotask(() => {
          const r = this.pointers.get(bp.id);
          if (r && !this.drag && !this.pinch) this.drag = { mode: 'scroll', x0: r.x, y0: r.y, s0: this.scrollBeat, t0: 0, moved: true, vx: 0, lx: r.x, lt: performance.now() };
        });
      }
      if (this.pinch) {
        this.pinch = null;
        const rest = [...this.pointers.values()][0];
        this.drag = rest ? { mode: 'scroll', x0: rest.x, y0: rest.y, s0: this.scrollBeat, t0: 0, moved: true, vx: 0, lx: rest.x, lt: performance.now() } : null;
        return;
      }
      const d = this.drag;
      this.drag = null;
      clearTimeout(this.longTimer);
      const ms = this.moveState, rs = this.resizeState, fd = this.flagDrag, box = this.box, md = this.markerDrag;
      this.markerDrag = null;
      this.moveState = null;
      this.resizeState = null;
      this.flagDrag = null;
      this.box = null;
      this.dirty = true;
      if (!d || e.type === 'pointercancel') return;
      if (d.mode === 'box' && box && (d.moved || Math.abs(box.b1 - box.b0) * this.ppb > 6)) {
        const L = this.layout();
        const y0 = this.boxY0(box);
        const lo = Math.min(box.b0, box.b1), hi = Math.max(box.b0, box.b1);
        const t0 = this.trackAt(Math.max(y0, box.y1), L);
        const t1 = this.trackAt(Math.min(y0, box.y1), L);
        const hits = this.remix.entities.filter((en) => en.beat < hi && en.beat + Math.max(en.width, 1e-3) > lo && en.track <= t1 && en.track + en.height - 1 >= t0);
        const yTop = Math.min(y0, box.y1), yBot = Math.max(y0, box.y1);
        const tempoRow = yBot > L.tracksBottom && yTop <= L.tracksBottom + L.tempoH + 6;
        const tempos = tempoRow ? this.remix.tempoTrackers.filter((tk) => tk.beat >= lo - 1e-6 && tk.beat <= hi + 1e-6).map((tk) => tk.beat) : [];
        this.h.onBoxSelect?.(hits, d.shift, { mouse: d.mouse, invert: d.invert, tempos });
        return;
      }
      // マウスで選んでいるブロックを押して、動かさずに離した：選んでいるものはそのまま（RHRE fresh と同じ）
      if (!d.moved && d.mode === 'move' && d.mouse) return;
      if (!d.moved) {
        if (d.mode === 'music') { this.h.onFlagTap?.('music'); return; }
        if (performance.now() - d.t0 < 600) this.tap(e.offsetX, e.offsetY, d.shift);
        return;
      }
      if (fd && fd.kind === 'music') this.h.onSetMusicStart?.(fd.beat);
      else if (fd && fd.kind === 'playback') this.h.onSetPlaybackStart?.(fd.beat);
      else if (d.mode === 'marker' && md && Math.abs(md.beat - md.from) > 1e-6) this.h.onMoveMarker?.(md.kind, md.from, md.beat);
      else if (d.mode === 'move' && ms && ms.del) this.h.onDeleteSelection?.();
      else if (d.mode === 'move' && ms && (ms.dBeat || ms.dTrack)) {
        if (d.copy) this.h.onCopyMove?.(ms.dBeat, ms.dTrack); else this.h.onMove?.(ms.dBeat, ms.dTrack);
      }
      else if (d.mode === 'resize' && rs && (rs.beat !== rs.ent.beat || rs.width !== rs.ent.width)) this.h.onResize?.(rs.ent, rs.beat, rs.width);
      else if (d.mode === 'scroll' && performance.now() - d.lt < 80) {
        // 離したあと、少し滑って止まる（左右。上下もトラックが画面に入りきらないとき。v1.52.2）
        const vy = !this.h.lockY?.() && this.layout().maxScrollY > 0 ? (d.vy || 0) : 0;
        if (Math.hypot(d.vx, vy) > 0.15) this.momentum = { v: d.vx, vy, t: performance.now() };
      }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.dirty = true; } });
    // 中ボタンを押したときの、ブラウザの自動スクロールを出さない
    cv.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    cv.addEventListener('auxclick', (e) => e.preventDefault());
    // ホイール：RHRE fresh と同じく、ブロックを選んでいるときの縦のホイールは音程（上で +1）。Shift か横のホイールは左右に動かす
    // （Shift＋Ctrl で 5 倍）。何も選んでいないときの縦のホイールも左右に動かす。Ctrl（Mac は ⌘）だけのホイールと、
    // トラックパッドのつまむ動きは、RHRE Web の拡大・縮小のまま。音程は 1 回のホイールで 1 つ（続けて回すと 100 ごとに 1 つ）
    let wheelAcc = 0, wheelAt = 0, padUntil = 0;
    // トラックパッド（2 本の指で滑らせる）か（v1.52.2）。Chromium・Safari では、トラックパッドの wheelDeltaY は deltaY のちょうど -3 倍
    // （マウスのホイールは Windows で 100 と -120、Mac で 4.000244… と -12 など、ちょうどにならない）。Shift なしの横の動きもトラックパッド。
    // 続けて届く分（指を離したあとの惰性も）は、少しの間トラックパッドのままにする
    const isPad = (e) => {
      const now = performance.now();
      let pad = false;
      if (e.deltaMode === 0) {
        if (e.deltaX && !e.shiftKey) pad = true;
        else if (e.wheelDeltaY) pad = e.wheelDeltaY === -3 * e.deltaY;
        else if (!('wheelDeltaY' in e)) pad = true; // wheelDelta の無いブラウザ：マウスは行（deltaMode 1）で届く
      }
      if (pad) padUntil = now + 250;
      return pad || now < padUntil;
    };
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.lastUser = performance.now();
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const ctrl = e.ctrlKey || e.metaKey;
      if (!horiz && ctrl && !e.shiftKey) { this.zoomBy(Math.exp(-e.deltaY * 0.01), e.offsetX); return; }
      // Shift＋ホイールと、右の端のつまみの上のホイール（v1.51.0）：トラックが画面に入りきらないときは上下に動く
      // （入りきるときの Shift＋ホイールは、今までどおり左右）
      const LW = this.remix ? this.layout() : null;
      if (LW && LW.maxScrollY > 0 && !this.h.lockY?.()) {
        const vb = this.vbarGeom(LW);
        if ((e.shiftKey && !ctrl) || (vb && e.offsetX >= vb.hit)) {
          const dv = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          this.setScrollY(this.scrollY + dv * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), LW);
          this.dirty = true;
          return;
        }
        // トラックパッドで滑らせたとき：上下はトラックの上下、左右は左右（v1.52.2）
        if (!ctrl && isPad(e)) {
          this.scrollBeat += e.deltaX / this.ppb;
          this.setScrollY(this.scrollY + e.deltaY, LW);
          this.dirty = true;
          return;
        }
      }
      if (!horiz && !e.shiftKey && this.selection.size && this.h.onWheelPitch) {
        const now = performance.now();
        const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
        if (now - wheelAt > 160) {
          wheelAcc = 0;
          if (dy) this.h.onWheelPitch(dy < 0 ? 1 : -1);
        } else {
          wheelAcc += dy;
          while (Math.abs(wheelAcc) >= 100) {
            const up = wheelAcc < 0;
            wheelAcc += up ? 100 : -100;
            this.h.onWheelPitch(up ? 1 : -1);
          }
        }
        wheelAt = now;
        return;
      }
      let amt = horiz ? e.deltaX : e.deltaY;
      if (e.shiftKey && ctrl) amt *= 5;
      this.scrollBeat += amt / this.ppb;
      this.dirty = true;
    }, { passive: false });
  }

  // 下の一覧からドラッグしてきた指の位置 → 置く拍とトラック（トラックの外なら null）
  dropTarget(clientX, clientY, height = 1) {
    if (!this.remix) return null;
    const r = this.cv.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    if (x < 0 || x > r.width || y < 0 || y > r.height) return null;
    const L = this.layout();
    if (y < L.tracksTop || y > L.tracksBottom) return null;
    const track = clamp(this.trackAt(y, L), 0, Math.max(0, L.tc - height));
    return { beat: this.snapFloor(this.beatAt(x)), track, localX: x };
  }

  // ドラッグ中に画面の端へ寄せたら、その方向へ少しずつ進む
  edgeScroll(x) {
    const zone = 28;
    if (x < zone) this.scrollBeat -= ((zone - x) / zone) * 0.25;
    else if (x > this.W - zone) this.scrollBeat += ((x - (this.W - zone)) / zone) * 0.25;
  }

  tap(x, y, additive) {
    if (!this.remix) return;
    const L = this.layout();
    if (y < L.tracksTop || this.guideStripAt(y, L)) {
      // 上の目盛り部分（トラックが多いときの小さな拍の数字の帯も）のタップ → 再生開始位置（デスクトップ版の右クリック）
      this.h.onSetPlaybackStart?.(this.snapRound(this.beatAt(x)));
      return;
    }
    if (y > L.tracksBottom) {
      if (y <= L.tracksBottom + L.tempoH + 6) this.h.onMarkerTap?.(this.beatAt(x), this.snapRound(this.beatAt(x)), 16 / this.ppb, additive);
      return;
    }
    const hit = this.hitTest(x, y, L);
    if (hit) this.h.onSelect?.(hit, additive);
    else if (this.armed) this.h.onPlace?.(this.snapFloor(this.beatAt(x)), this.trackAt(y, L));
    else {
      // 拍子の大きな数字をタップ → その場で数字を入れる
      const ts = this.h.canEdit?.() ? this.timeSigAt(x, y, L) : null;
      if (ts) this.h.onTimeSigTap?.(ts);
      else this.h.onSelect?.(null, additive);
    }
    this.dirty = true;
  }

  isTempoSelected(beat) {
    for (const b of this.tempoSel) if (Math.abs(b - beat) < 1e-6) return true;
    return false;
  }

  // つかめるテンポ・音量の印（上半分はテンポ優先、下半分は音量優先）。最初のテンポは動かせない
  markerAt(x, y, L) {
    const R = this.remix;
    const pick = (list) => {
      let best = null, bd = 16;
      for (const m of list) { const d = Math.abs(this.x(m.beat) - x); if (d <= bd) { bd = d; best = m; } }
      return best;
    };
    const tempo = pick(R.tempoTrackers.filter((t) => !(t.isImmutable || Math.abs(t.beat) < 1e-6)));
    const vol = pick(R.musicVolumes);
    const T = tempo && { kind: 'tempo', from: tempo.beat }, V = vol && { kind: 'vol', from: vol.beat };
    return (y < L.tracksBottom + 3 + L.tempoH * 0.5 ? T || V : V || T) || null;
  }

  // 拍子の数字の大きさと縦の位置
  timeSigGeom(L) {
    const size = Math.min((L.visBottom - L.visTop) * 0.56, 150);
    const mid = (L.visTop + L.visBottom) / 2;
    return { size, top: mid - size * 0.42, bottom: mid + size * 0.46 };
  }

  // 拍子の数字の箱（画面上の位置）。part は 'top'（拍数）か 'bottom'（音符）
  timeSigBox(ts, part, L = this.layout()) {
    const G = this.timeSigGeom(L);
    this.ctx.font = `800 ${G.size}px ${FONT}`;
    const w = Math.max(this.ctx.measureText(String(part === 'top' ? ts.perMeasure : ts.unit)).width, G.size * 0.5);
    return { ts, part, x: this.x(ts.beat) + 2, cy: G[part], w, size: G.size };
  }

  timeSigAt(x, y, L) {
    const list = this.remix.timeSignatures;
    for (let i = list.length - 1; i >= 0; i--) {
      for (const part of ['top', 'bottom']) {
        const b = this.timeSigBox(list[i], part, L);
        if (x >= b.x - 8 && x <= b.x + b.w + 8 && Math.abs(y - b.cy) <= b.size * 0.46) return b;
      }
    }
    return null;
  }

  hitTest(x, y, L) {
    const b = this.beatAt(x);
    const ents = this.remix.entities;
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i];
      const w = Math.max(e.width, 10 / this.ppb);
      if (b >= e.beat && b <= e.beat + w) {
        const top = this.trackY(e.track, e.height, L);
        if (y >= top && y <= top + e.height * L.rowH) return e;
      }
    }
    return null;
  }

  stepMomentum(now) {
    if (!this.momentum) return false;
    const m = this.momentum;
    const dt = now - m.t;
    m.t = now;
    this.scrollBeat -= (m.v * dt) / this.ppb;
    if (m.vy) {
      const L = this.layout();
      this.setScrollY(this.scrollY - m.vy * dt, L);
      if ((m.vy > 0 && this.scrollY <= 0) || (m.vy < 0 && this.scrollY >= L.maxScrollY)) m.vy = 0; // 端に着いた
    }
    const k = Math.pow(0.994, dt);
    m.v *= k;
    m.vy = (m.vy || 0) * k;
    this.lastUser = now;
    if (Math.abs(m.v) < 0.02 && Math.abs(m.vy) < 0.02) this.momentum = null;
    this.dirty = true;
    return true;
  }

  // ---------------------------------------------------------------- 描画

  draw(now = performance.now()) {
    const g = this.ctx;
    const { W, H } = this;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = C.bg;
    g.fillRect(0, 0, W, H);
    this.drawBackgroundImage(g, W, H);
    if (!this.remix) return;
    const R = this.remix;
    const L = this.layout();
    const b0 = this.scrollBeat, b1 = this.beatAt(W);
    // 画面揺れ（RHRE fresh と同じく、トラックまわりをまとめてずらす。左上の今のゲームや曲名の帯は揺らさない）
    if (this.shake) g.translate(this.shake.x, this.shake.y);

    // 拍の線と番号
    let step = 1;
    while (step * this.ppb < 30) step *= 2;
    g.font = `700 ${clamp(L.rulerH - 4, 13, 18)}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    // スナップの細かい線：拡大しているほど細かく。縮小して線が詰まるときは 2倍・4倍…の間隔に間引く
    const snap = this.snap > 0 ? this.snap : 0.25;
    let gs = snap;
    const n3 = Math.round(1 / snap);
    if (Math.abs(n3 * snap - 1) < 1e-9 && n3 % 3 === 0) {
      // 3 連符の目盛り（1/6・1/12。v1.33.0）：間引くときも 3 連符の間隔（1/12 → 1/6 → 1/3）だけにする。それでも詰まれば線を出さない
      gs = 1;
      for (let k = 1; k < n3; k++) if (n3 % k === 0 && (n3 / k) % 3 === 0 && (k / n3) * this.ppb >= 7) { gs = k / n3; break; }
    } else while (gs < 1 && gs * this.ppb < 7) gs *= 2;
    if (gs < 1) this.drawSubLines(g, L, b0, b1, gs, `rgba(${C.gridRGB},0.16)`, `rgba(${C.gridRGB},0.28)`);

    // 編集中のキューがある小節だけは、必ずスナップの間隔で線を出す（うっすら色も付ける）。
    // 明るい線は 1 拍ごと（拍の線）、拍と拍の間のスナップの線は薄く（v1.9.18 までは半拍の線が明るく、拍とずれて見えた）
    const editRanges = snap < 1 ? this.editRanges().filter(([rs, re]) => re >= b0 && rs <= b1) : [];
    const editA = clamp((snap * this.ppb) / 16, 0.08, 0.42);
    for (const [rs, re] of editRanges) {
      g.fillStyle = 'rgba(25,240,255,0.06)';
      g.fillRect(this.x(rs), L.tracksTop, (re - rs) * this.ppb, L.tracksBottom - L.tracksTop);
      const c = `rgba(120,230,255,${editA})`;
      this.drawSubLines(g, L, Math.max(rs, b0), Math.min(re, b1), snap, c, c, (b) => this.isBeatAt(b));
    }
    // 拍と小節の縦線（ブロックの下）
    this.drawBeatLines(g, L, b0, b1);
    for (const [rs, re] of editRanges) this.drawEditBeatLines(g, L, Math.max(rs, b0), Math.min(re, b1), `rgba(120,230,255,${Math.min(0.8, editA + 0.32)})`);
    // 拍の番号
    for (let b = Math.floor(b0); b <= b1; b++) {
      const { beatInMeasure } = R.measureAt(b);
      const isMeasure = Math.abs(beatInMeasure) < 1e-6;
      const x = Math.round(this.x(b)) + 0.5;
      if (b % step === 0) {
        // 小節の 1 拍目の数字ははっきり、それ以外の拍は薄く
        g.globalAlpha = isMeasure ? 1 : 0.38;
        g.fillStyle = C.beatNum;
        g.fillText(String(b), x, L.tracksTop - 4);
        g.globalAlpha = 1;
      }
    }
    g.strokeStyle = C.grid;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let t = 0; t <= L.tc; t++) {
      const y = Math.round(L.tracksTop + t * L.rowH) + 0.5;
      g.moveTo(0, y); g.lineTo(W, y);
    }
    g.stroke();

    // トラックの後ろのゲームのアイコン（RHRE fresh の Game Boundaries。設定でオンのときだけ）
    if (this.gameBoundaries && this.displayDeps && !this.playMode) this.drawGameBoundaries(g, L, b0, b1);

    // 拍子（大きな数字）
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    const tg = this.timeSigGeom(L);
    g.font = `800 ${tg.size}px ${FONT}`;
    g.fillStyle = C.timeSig;
    const te = this.tsEditing;
    for (const ts of R.timeSignatures) {
      const x = this.x(ts.beat) + 2;
      if (x > W || x < -tg.size) continue;
      const editing = te && Math.abs(te.beat - ts.beat) < 1e-6 ? te.part : '';
      if (editing !== 'top') g.fillText(String(ts.perMeasure), x, tg.top);
      if (editing !== 'bottom') g.fillText(String(ts.unit), x, tg.bottom);
    }

    // エンティティ
    const iconsOnly = this.h.iconsOnly?.();
    for (const e of R.entities) {
      if (e.minBeat > b1 || e.maxBeat < b0) continue;
      // 字幕・画面揺れ・プレイアロングなどは、プレゼンテーション（と動画）では出さない（RHRE fresh の hideInPresentationMode）
      if (iconsOnly && HIDE_IN_PRESENTATION.has(e.type)) continue;
      this.drawEntity(g, e, L, now);
    }
    g.globalAlpha = 1;
    // 画像は、ほかのブロックと拍の線の上に描く（RHRE fresh の renderOnTop）。大きさは拡大縮小で変わらず、ブロックの長さの所で切る
    for (const e of R.entities) {
      if (e.type === 'textureEntity' && e.beat <= b1) this.drawTexture(g, e, L);
    }
    // みんなで編集：ほかの人が選んでいるブロック
    if (this.peers?.size && !iconsOnly) this.drawPeers(g, L);
    this.drawEditOverlay(g, L);
    if (this.playMode) this.drawPlayalongInputs(g, L, b0, b1);

    // テンポ変更・音量変更
    const ty = L.tracksBottom + 3;
    const triH = Math.min(18, L.tempoH - 6);
    g.font = `700 ${Math.min(16, L.tempoH - 8)}px ${FONT}`;
    g.textBaseline = 'top';
    const md = this.markerDrag;
    const tsel = this.tempoSel;
    // 選んでいるテンポの変更がいっしょに動く量（v1.38.0）：選んでいる印をつかんでいる間・選んでいるブロックを動かしている間
    const ms = this.moveState;
    const groupShift = md?.kind === 'tempo' && this.isTempoSelected(md.from) ? md.beat - md.from
      : ms && !ms.del && tsel.size && this.drag?.mode === 'move' && !this.drag.copy ? ms.dBeat : 0;
    for (const t of R.tempo.list) {
      const dragging = md?.kind === 'tempo' && Math.abs(t.beat - md.from) < 1e-6;
      const shifted = !dragging && groupShift && t.beat > 1e-6 && tsel.size && this.isTempoSelected(t.beat);
      const x = this.x(dragging ? md.beat : shifted ? t.beat + groupShift : t.beat);
      if (dragging) { this.drawMarkerGuide(g, L, x, md, C.tempoText); g.font = `700 ${Math.min(16, L.tempoH - 8)}px ${FONT}`; g.textBaseline = 'top'; }
      if (x < -120 || x > W + 10) continue;
      if (t.width > 0) {
        g.fillStyle = 'rgba(83,97,255,0.35)';
        g.fillRect(x, ty + 4, t.width * this.ppb, 6);
      }
      const sw = t.swing.ratio !== 0.5 ? `  ${Math.round(t.swing.ratio * 100)}%` : '';
      const label = `♩=${t.bpm.toFixed(1)}${sw}`;
      const picked = tsel.size && (!dragging || groupShift) && this.isTempoSelected(t.beat);
      // 選んでいるテンポの変更：ブロックの選択と同じ水色（印が詰まっていても重ならないように、三角と文字の色だけ）
      if (picked) {
        g.fillStyle = 'rgba(25,240,255,0.22)';
        g.fillRect(x - 1, L.tracksBottom, 2, L.tempoH);
      }
      g.fillStyle = picked ? C.select : C.tempoTri;
      g.beginPath(); g.moveTo(x, ty); g.lineTo(x - triH / 2, ty + triH); g.lineTo(x + triH / 2, ty + triH); g.closePath(); g.fill();
      g.fillStyle = picked ? C.select : C.tempoText;
      g.fillText(label, x + triH / 2 + 2, ty + 3);
    }
    g.font = `700 ${L.tempoH > 30 ? 12 : 10}px ${FONT}`;
    g.textBaseline = 'bottom';
    for (const mv of R.musicVolumes) {
      const dragging = md?.kind === 'vol' && Math.abs(mv.beat - md.from) < 1e-6;
      const x = this.x(dragging ? md.beat : mv.beat);
      if (dragging) { this.drawMarkerGuide(g, L, x, md, C.volText); g.font = `700 ${L.tempoH > 30 ? 12 : 10}px ${FONT}`; g.textBaseline = 'bottom'; }
      if (x < -100 || x > W + 10) continue;
      const yb = L.tracksBottom + L.tempoH + 2;
      g.fillStyle = C.volText;
      if (mv.width > 0) { g.globalAlpha = 0.35; g.fillRect(x, yb - 4, mv.width * this.ppb, 3); g.globalAlpha = 1; }
      // 上向きの三角：てっぺんが置いた拍
      g.beginPath(); g.moveTo(x, yb - 9); g.lineTo(x - 5.5, yb); g.lineTo(x + 5.5, yb); g.closePath(); g.fill();
      g.fillText(`${LABELS.volume} ${mv.volume}%`, x + 7, yb);
    }

    // テンポの段の、0 拍目の手前に「ここをタップで…」を小さく出す。文の終わり（→）が -1 拍目に来るように右寄せ。
    // 縮めたりせず、入りきらない分は画面の左の外へはみ出す。ふだんの編集画面だけ（プレゼンテーション・プレイモード・動画の書き出しでは出さない）
    if (!this.playMode && !this.fixed && !this.h.iconsOnly?.() && LABELS.tempoHint) {
      const x1 = this.x(-1);
      if (x1 > 0 && x1 - 400 < W) {
        g.save();
        const fs = clamp(L.tempoH * 0.32, 9, 12);
        g.font = `700 ${fs}px ${FONT}`;
        g.translate(x1, L.tracksBottom + L.tempoH / 2 + 1);
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.fillStyle = C.beatNum;
        g.globalAlpha = 0.55;
        g.fillText(LABELS.tempoHint, 0, 0);
        g.restore();
      }
    }

    // 音楽開始（赤）と再生開始（緑）の旗（動画の書き出しでは出さない）
    const fd = this.flagDrag;
    if (!this.noFlags) {
    const musicBeat = fd?.kind === 'music' ? fd.beat : R.tempo.s2b(R.musicStartSec);
    const musicSec = fd?.kind === 'music' ? R.tempo.b2s(fd.beat) : R.musicStartSec;
    this.drawFlag(g, L, musicBeat, C.music, L.top + 4, LABELS.music, [fmtTime(musicSec)], R.musicPresent || fd?.kind === 'music');
    const pbBeat = fd?.kind === 'playback' ? fd.beat : R.playbackStart;
    const pbSec = R.tempo.b2s(pbBeat);
    this.drawFlag(g, L, pbBeat, C.playback, L.top + L.infoH * 0.5, LABELS.playback, [`Beat ${pbBeat.toFixed(3)}`, fmtTime(pbSec)], true);
    }

    // Play-Yan（RHRE fresh と同じく、メトロノームを入れているときだけ。設定の「メトロノームのプレイやん」で消せる）
    if (this.metronome && this.showPlayYan !== false) this.drawPlayYan(g, L, now);

    // みんなで編集：ほかの人の再生バー（再生している間だけ。自分の再生バーより下に描く）
    if (this.peers?.size && !this.h.iconsOnly?.() && !this.playMode && !this.fixed) this.drawPeerPlayheads(g, L);

    // 再生位置
    if (this.playhead != null) {
      const x = Math.round(this.x(this.playhead)) + 0.5;
      // 動画の書き出し：RHRE fresh の再生中と同じく、線の上にテンポ・拍・時間を出す（線は黄色のまま、文字も同じ色で黒いふち）
      let lines = null, fs = 0, lh = 0, yTop = L.top + L.infoH;
      if (this.playheadInfo) {
        fs = clamp(L.infoH * 0.2, 11, 15);
        lh = fs + 2;
        lines = [`♩=${R.tempo.tempoAt(this.playhead).toFixed(1)}`, `Beat ${this.playhead.toFixed(3)}`, fmtTime(R.tempo.b2s(this.playhead))];
        yTop = L.top + L.infoH - lines.length * lh - 2;
      }
      g.strokeStyle = C.playhead;
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, yTop); g.lineTo(x, L.tracksBottom); g.stroke();
      if (lines) {
        g.save();
        g.font = `700 ${fs}px ${FONT}`;
        g.textAlign = 'left';
        g.textBaseline = 'top';
        g.lineJoin = 'round';
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(0,0,0,0.9)';
        g.fillStyle = C.playhead;
        lines.forEach((t, i) => { g.strokeText(t, x + 4, yTop + i * lh); g.fillText(t, x + 4, yTop + i * lh); });
        g.restore();
      }
    }

    if (this.shake) g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // トラックが 11 以上のとき（ふだんの編集画面だけ）：左に何段目か、上の目盛りが隠れたら上に拍の数字（どちらも小さく）
    if (L.tc >= 11 && !this.fixed && !this.h.iconsOnly?.() && !this.playMode) this.drawTrackGuides(g, L, b0, b1, step);
    const vb = this.vbarGeom(L);
    if (vb) this.drawVBar(g, vb);

    // 今のゲーム（RHRE fresh の GameDisplayStage）：プレゼンテーションの再生中・一時停止中だけ、左上の「終了」の右に
    // 「ゲームの表示」ブロックがあれば、その間はブロックのとおり（js/gamedisplay.js）
    const gd = this.gameDisplay;
    if (gd && this.playhead != null && this.displayDeps) {
      const d = displayAt(this.planFor(R), this.playhead, this.displayDeps.look);
      if (d) this.drawGameName(g, d, gd);
    }

    // 曲名・アーティスト名の帯
    this.drawSongBars(g, now, L);
  }

  // ---------------------------------------------------------------- 再生中の効果（RHRE fresh の Editor と同じ）

  // 再生中に毎コマ呼ぶ：画面揺れと、曲名・アーティスト名の帯の出入り。now はミリ秒（動画の書き出しでは動画の時計）
  updateEffects(beat, now) {
    const R = this.remix;
    if (!R) return;
    // 画面揺れ：再生位置にある Shake Screen の強さ（2^(音程/12)）を掛け合わせ、その範囲でばらばらにずらす
    let shake = 0;
    for (const e of R.entities) {
      if (e.type === 'shakeEntity' && beat >= e.beat && beat < e.beat + e.width) shake = (shake || 1) * 2 ** (e.semitone / 12);
    }
    if (shake) {
      // RHRE fresh は 0.125 段（＝横も同じ画素数）まで。ここでは 1 段の高さで同じ割合にする
      const amp = 0.125 * this.layout().rowH;
      const r = () => (Math.random() < 0.5 ? -1 : 1) * Math.random() * shake * amp;
      this.shake = { x: r(), y: r() };
    } else this.shake = null;
    // 曲名・アーティスト名：ブロックに入ったら左右からすべり込み、出たら戻る（RHRE fresh の SubtitleEntity の onStart / onEnd）
    const bars = (this.songBars ||= { songTitle: hiddenBar(), songArtist: hiddenBar() });
    const prev = this.songActive || new Set();
    const now2 = new Set();
    for (const e of R.songTexts || []) if (beat >= e.beat && beat < e.beat + e.width) now2.add(e);
    for (const e of prev) if (!now2.has(e)) { const b = bars[e.o?.subtitleType]; if (b) { b.out = false; b.at = now; } }
    for (const e of now2) if (!prev.has(e)) bars[e.o.subtitleType] = { str: String(e.subtitle ?? ''), at: now, out: true };
    this.songActive = now2;
  }

  // 止めたとき：揺れを止め、曲名の帯をすぐ隠す（RHRE fresh の resetAllSongSubtitles）
  resetEffects() {
    this.shake = null;
    this.songBars = { songTitle: hiddenBar(), songArtist: hiddenBar() };
    this.songActive = new Set();
    this.dirty = true;
  }

  // 曲名（左から）とアーティスト名（右から、帯は上下左右反対）。RHRE fresh の Editor.renderBar と同じ作りを、
  // 1280×720 の画面（トラックの所の高さ 466）を今の大きさに縮めて描く
  drawSongBars(g, now, L) {
    const bars = this.songBars;
    if (!bars || !SONG_BAR.complete || !SONG_BAR.naturalWidth) return;
    const { W, H } = this;
    const s = Math.min(W / 1280, H / 466);
    const texW = 640 * 1.15 * s, texH = 32 * 1.15 * s;
    const pad = 8 * s, fs = 24 * s;
    let moving = false;
    const draw = (b, bottom, y) => {
      const t = (now - b.at) / 1000 / SONG_BAR_SEC;
      if (t < 1) moving = true;
      const raw = circleEase(clamp(t, 0, 1));
      const xp = b.out ? raw : 1 - raw;
      if (xp <= 0) return;
      const x = !bottom ? texW * xp - texW : W - xp * texW;
      g.save();
      if (!bottom) g.drawImage(SONG_BAR, x, y, texW, texH);
      else { g.translate(x + texW, y + texH); g.scale(-1, -1); g.drawImage(SONG_BAR, 0, 0, texW, texH); }
      g.restore();
      if (!b.str) return;
      const textW = (640 - 32) * 1.15 * s - pad * 2;
      g.save();
      g.font = `700 ${fs}px ${FONT}`;
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 3 * s;
      g.strokeStyle = '#000000';
      g.fillStyle = '#ffffff';
      // 入りきらない文字は横に縮める（RHRE fresh の drawCompressed）
      const tw = g.measureText(b.str).width;
      const sx = tw > textW ? textW / tw : 1;
      const left = !bottom ? x + pad : x + texH + pad;
      g.translate(!bottom ? left + textW : left, y + texH / 2);
      g.scale(sx, 1);
      g.textAlign = !bottom ? 'right' : 'left';
      g.strokeText(b.str, 0, 0);
      g.fillText(b.str, 0, 0);
      g.restore();
    };
    // RHRE fresh では、曲名の帯は一番下のトラックの 12.4 下、アーティスト名はその 1.1 本分下（720 の画面で）。
    // 下に場所が無い（ふだんの編集画面）ときは、画面の下の端から 4.3 の所にアーティスト名が来るように持ち上げる
    const titleTop = Math.min(L.tracksBottom + 12.4 * s, H - 4.3 * s - texH * 2.1);
    draw(bars.songTitle, false, titleTop);
    draw(bars.songArtist, true, titleTop + texH * 1.1);
    if (moving) this.dirty = true;
  }

  // 画像（v1.31.0 から。RHRE fresh の TextureEntity.renderWithGlass は横をブロックの幅に合わせるので、拡大縮小で大きさが変わった）：
  // 高さはトラックの段ぜんぶの「大きさ」%（拡大縮小しても変わらない）、横は縦横比のまま。
  // 左下をブロックの左下に合わせて上へ（トラックの段より上にはみ出すときは、下にずらして段の中に収める）。ブロックの長さの所で切る。
  // 選んでいるときは、ブロックの上に選択の色を掛けた絵を薄く（25%）
  textureRect(e, L) {
    const img = this.h.textureImage?.(e);
    const nw = img?.naturalWidth || img?.width, nh = img?.naturalHeight || img?.height;
    if (!img || !nw || !nh) return null;
    const h = ((L.tracksBottom - L.tracksTop) * texSizeOf(e)) / 100;
    const bottom = this.trackY(e.track, e.height, L) + e.height * L.rowH;
    return { img, nh, x: this.x(e.beat), y: Math.max(L.tracksTop, bottom - h), w: (h * nw) / nh, h, bw: e.width * this.ppb };
  }
  drawTexture(g, e, L) {
    const r = this.textureRect(e, L);
    if (!r || r.x > this.W || r.x + Math.min(r.w, r.bw) < 0) return;
    const sel = this.selection.has(e);
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, Math.min(r.w, r.bw), r.h);
    g.clip();
    g.imageSmoothingEnabled = r.h / r.nh < 2; // ドット絵のような小さい画像は、ぼやけないように
    if (sel) g.globalAlpha = 0.25;
    g.drawImage(sel ? tintedImage(r.img) : r.img, r.x, r.y, r.w, r.h);
    g.restore();
  }

  // みんなで編集：ほかの人が選んでいるブロックに、その人の色の点線の枠。いちばん左のブロックの上に名前
  drawPeers(g, L) {
    const byUid = new Map(this.remix.entities.map((e) => [e.uid, e]));
    g.save();
    for (const p of this.peers.values()) {
      if (!p.uids?.size) continue;
      let first = null;
      g.strokeStyle = p.color;
      g.lineWidth = 3;
      g.setLineDash([7, 4]);
      for (const uid of p.uids) {
        const e = byUid.get(uid);
        if (!e) continue;
        const x = this.x(e.beat), w = Math.max(3, e.width * this.ppb);
        if (x > this.W || x + w < 0) continue;
        const y = this.trackY(e.track, e.height, L) + 1, h = e.height * L.rowH - 2;
        g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        if (!first || x < first.x - 0.5 || (Math.abs(x - first.x) <= 0.5 && y < first.y)) first = { x, y };
      }
      g.setLineDash([]);
      if (first && p.nick) {
        const fs = 11;
        g.font = `700 ${fs}px ${FONT}`;
        const tw = g.measureText(p.nick).width;
        const tx = Math.max(2, first.x), ty = Math.max(L.tracksTop, first.y - fs - 4);
        g.fillStyle = p.color;
        g.fillRect(tx, ty, tw + 8, fs + 4);
        g.fillStyle = '#111';
        g.textAlign = 'left';
        g.textBaseline = 'top';
        g.fillText(p.nick, tx + 4, ty + 2);
      }
    }
    g.restore();
  }

  // みんなで編集：ほかの人の再生バー。その人の色の線と、線の上の端に小さく名前（app.js が p.playBeat に今の拍を入れる）
  drawPeerPlayheads(g, L) {
    const yTop = L.top + L.infoH;
    const fs = 10;
    g.save();
    g.font = `700 ${fs}px ${FONT}`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    for (const p of this.peers.values()) {
      if (p.playBeat == null) continue;
      const x = Math.round(this.x(p.playBeat)) + 0.5;
      if (x < -1 || x > this.W + 1) continue;
      g.strokeStyle = p.color;
      g.lineWidth = 2;
      g.globalAlpha = 0.9;
      g.beginPath(); g.moveTo(x, yTop); g.lineTo(x, L.tracksBottom); g.stroke();
      g.globalAlpha = 1;
      if (p.nick) {
        const tw = g.measureText(p.nick).width;
        g.fillStyle = p.color;
        g.fillRect(x, yTop, tw + 6, fs + 4);
        g.fillStyle = '#111';
        g.fillText(p.nick, x + 3, yTop + 2);
      }
    }
    g.restore();
  }

  // End Remix（RHRE fresh の EndRemixEntity）：トラックの線の色で、左に幅の 1/8 の細い線、右の端から幅の半分の太い線
  drawEndRemix(g, e, L) {
    const x = this.x(e.beat), w = e.width * this.ppb;
    const top = this.trackY(e.track, e.height, L), h = e.height * L.rowH;
    g.fillStyle = this.selection.has(e) ? C.select : C.grid;
    g.fillRect(x, top, Math.max(1, w * 0.125), h);
    const tw = Math.max(2, w * 0.5);
    g.fillRect(x + w - tw, top, tw, h);
  }

  // 左上の今のゲーム：アイコンとゲームの名前（白に黒いふち）。動画の書き出し（video.js）と同じ見た目。
  // 入りきらない名前は横に縮める（RHRE fresh の drawCompressed と同じ考え）
  // 表示の予定（区間とゲームの表示ブロック）。リミックスを作り直したら作り直す
  planFor(R) {
    if (!this._plan || this._planR !== R || this._planRev !== R.rev) {
      this._plan = displayPlan(R, this.displayDeps.info);
      this._planR = R;
      this._planRev = R.rev;
      this._segs = null;
    }
    return this._plan;
  }

  // 何段目か（下から 1・2・3…）と、上の目盛りが画面の外に出たときの小さな拍の数字（v1.51.0）
  drawTrackGuides(g, L, b0, b1, step) {
    const R = this.remix;
    g.save();
    const ruler = L.tracksTop < L.rulerH; // 上の目盛り（拍の数字）が隠れている
    const stripH = 14;
    if (ruler) {
      g.globalAlpha = 0.78;
      g.fillStyle = C.bg;
      g.fillRect(0, L.visTop, this.W, stripH);
      g.globalAlpha = 1;
      g.font = `700 10px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.fillStyle = C.beatNum;
      for (let b = Math.floor(b0); b <= b1; b++) {
        if (b % step !== 0) continue;
        g.globalAlpha = Math.abs(R.measureAt(b).beatInMeasure) < 1e-6 ? 1 : 0.5;
        g.fillText(String(b), Math.round(this.x(b)) + 0.5, L.visTop + 2);
      }
      g.globalAlpha = 1;
    }
    g.font = `700 ${clamp(L.rowH * 0.5, 9, 11)}px ${FONT}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = C.bg;
    g.fillStyle = C.beatNum;
    const lo = clamp(this.trackAt(L.visBottom - 1, L), 0, L.tc - 1), hi = clamp(this.trackAt(L.visTop + 1, L), 0, L.tc - 1);
    for (let t = lo; t <= hi; t++) {
      const y = this.trackY(t, 1, L) + L.rowH / 2;
      if (ruler && y < L.visTop + stripH) continue; // 拍の数字の帯に重なる段は出さない
      g.strokeText(String(t + 1), 3, y);
      g.fillText(String(t + 1), 3, y);
    }
    g.restore();
  }

  drawVBar(g, vb) {
    g.save();
    const r = vb.w / 2;
    const rr = (y, h) => { g.beginPath(); if (g.roundRect) g.roundRect(vb.x, y, vb.w, h, r); else g.rect(vb.x, y, vb.w, h); g.fill(); };
    g.fillStyle = `rgba(${C.gridRGB},0.16)`;
    rr(vb.top, vb.len);
    g.fillStyle = `rgba(${C.gridRGB},${this.drag?.mode === 'vbar' ? 0.95 : 0.7})`;
    rr(vb.y, vb.th);
    g.restore();
  }

  // トラックの後ろのアイコン（RHRE fresh の renderGameBoundaryBg と同じ）：ゲームが続く所ごとに、
  // トラック全部の高さの正方形のアイコンを 25% の濃さで左から並べる（最後の 1 つは区間の終わりで切る）
  drawGameBoundaries(g, L, b0, b1) {
    const dd = this.displayDeps;
    const plan = this.planFor(this.remix);
    if (!this._segs) this._segs = boundarySegments(plan, dd.look);
    const side = L.rowH * L.tc;
    const sq = side / this.ppb; // 正方形の幅（拍）
    if (!(sq > 0)) return;
    g.save();
    g.globalAlpha = 0.25;
    g.imageSmoothingEnabled = false;
    for (const s of this._segs) {
      if (s.start > b1 || s.end < b0) continue;
      const img = s.texHash ? dd.image(s.texHash) : getIcon(s.icon, () => { this.dirty = true; });
      if (!img || !img.naturalWidth || img.complete === false) continue;
      g.save();
      g.beginPath();
      g.rect(this.x(s.start), L.tracksTop, (s.end - s.start) * this.ppb, side);
      g.clip();
      const last = Math.min(s.end, b1);
      for (let k = Math.max(0, Math.floor((Math.max(b0, s.start) - s.origin) / sq)); s.origin + k * sq < last; k++) {
        fitImage(g, img, this.x(s.origin + k * sq), L.tracksTop, side);
      }
      g.restore();
    }
    g.restore();
  }

  // 左上の今のゲーム。d は js/gamedisplay.js の displayAt の答え（ゲーム、または自分で決めた名前と画像。alpha はフェードの途中）
  drawGameName(g, d, gd) {
    const size = 28;
    g.save();
    g.globalAlpha = d.alpha ?? 1;
    const img = d.kind === 'custom' ? (d.texHash ? this.displayDeps.image(d.texHash) : null) : getIcon(d.game.icon, () => { this.dirty = true; });
    if (img && img.complete !== false && img.naturalWidth > 0) {
      g.imageSmoothingEnabled = false;
      fitImage(g, img, gd.x, gd.cy - size / 2, size);
    }
    const name = d.kind === 'custom' ? (d.name || (d.texHash ? '' : '？？？')) : (gd.info(d.game.id)?.name || d.game.name);
    if (name) {
      const tx = gd.x + size * 1.25;
      const maxW = Math.max(60, gd.maxW - size * 1.25);
      g.font = `700 17px ${FONT}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 3.5;
      g.strokeStyle = 'rgba(0,0,0,0.9)';
      g.fillStyle = '#ffffff';
      const w = g.measureText(name).width;
      g.translate(tx, gd.cy);
      if (w > maxW) g.scale(maxW / w, 1);
      g.strokeText(name, 0, 0);
      g.fillText(name, 0, 0);
    }
    g.restore();
  }

  // RHRE fresh の renderPlayYan の移植。トラックの一番上の線の上に立つ（絵の左端が拍の位置）。
  // 再生中・一時停止中は拍ごとに跳ねる（スイングのときはホッピング）。止まっているときは再生開始位置で足踏みする
  drawPlayYan(g, L, now) {
    const R = this.remix;
    const s = this.W / 1280;
    const ready = (img) => img.complete && img.naturalWidth > 0;
    g.save();
    g.imageSmoothingEnabled = false;
    if (this.playhead != null) {
      const beat = this.playhead;
      let ts = null;
      for (const t of R.timeSignatures) { if (t.beat <= beat + 1e-9) ts = t; else break; }
      const interval = ts ? 4 / (ts.unit || 4) : 1;
      const tsBeat = ts ? ts.beat : 0;
      const beatPercent = (beat - tsBeat) % interval;
      const pbPercent = (R.playbackStart - tsBeat) % interval;
      const floorPb = Math.floor(pbPercent);
      const arg = pbPercent > 0 && beat < floorPb + 1 ? (beat - R.playbackStart) / (1 - pbPercent) : beatPercent;
      const jump = Math.abs(Math.sin((Math.PI / interval) * arg));
      let swing = 0.5;
      for (const t of R.tempo.list) { if (t.beat <= beat + 1e-9) swing = t.swing?.ratio ?? 0.5; else break; }
      const img = Math.abs(swing - 0.5) < 1e-6 ? PLAYYAN.jumping : PLAYYAN.pogo;
      if (ready(img)) g.drawImage(img, 0, 0, 34, 42, this.x(beat), L.tracksTop - jump * L.rowH - 42 * s, 34 * s, 42 * s);
    } else {
      const step = Math.floor(((now % 250) / 250) * 4);
      if (ready(PLAYYAN.walking)) g.drawImage(PLAYYAN.walking, step * 32, 0, 32, 38, this.x(R.playbackStart), L.tracksTop - 38 * s, 34 * s, 38 * s);
      this.dirty = true; // 足踏みのために描き続ける
    }
    g.restore();
  }

  // RHRE fresh の renderBeatLines の移植（太さ・濃さ・位置は同じ。ブロックの下に描く）。太さは RHRE fresh の画面（横 1280）での 2px を、この画面の幅に合わせる
  //  1. 整数の拍ごとに細い線。小節の途中の拍は不透明度 38%（RHRE fresh は 25%。本人の希望で少し濃く）、小節の頭（とマイナスの拍）は 100%
  //  2. 1/4 拍ずつ見て、拍子の拍（6/8 なら 0.5 拍ごと）が変わる所に線。小節の頭は 3 倍の太さで 100%、途中は 28%（RHRE fresh は 20%）
  drawBeatLines(g, L, b0, b1) {
    const R = this.remix;
    const rgb = C.gridRGB;
    const thin = Math.max(1, (2 * this.W) / 1280);
    // 一番上と一番下の横線（round(y)+0.5 に太さ 1.5 で描いている）からはみ出さない
    const top = Math.round(L.tracksTop);
    const h = Math.round(L.tracksBottom) + 1 - top;
    const tsList = R.timeSignatures;
    const tsAt = (beat) => {
      let cur = null;
      for (const t of tsList) { if (t.beat <= beat + 1e-9) cur = t; else break; }
      return cur;
    };
    // RHRE fresh の getMeasurePart：小節の中で何番目の拍（拍子の下の数で数える）か。マイナスの拍は -1
    const partOf = (beat) => {
      if (beat < 0) return -1;
      const t = tsAt(beat);
      if (!t) return -1;
      return Math.floor((((beat - t.beat) / (4 / t.unit)) % t.perMeasure) + 1e-9);
    };
    // 小節が変わったか見分けるための番号（拍子ごと × 小節）
    const measureKey = (beat) => {
      if (beat < 0) return -1;
      const t = tsAt(beat);
      if (!t) return -1;
      const len = (4 / t.unit) * t.perMeasure;
      return tsList.indexOf(t) * 1e6 + Math.floor((beat - t.beat) / len + 1e-9);
    };
    const line = (beat, alpha, w) => {
      g.fillStyle = `rgba(${rgb},${alpha})`;
      g.fillRect(this.x(beat) - w / 2, top, w, h);
    };
    for (let i = Math.floor(b0) - 1; i <= Math.ceil(b1) + 1; i++) line(i, partOf(i) > 0 ? 0.38 : 1, thin);
    const step = 0.25;
    let lastPart = -1, lastMeasure = -1;
    // 画面の左端より 2 拍前から数え始める（最初の 1 本が画面に出ないように）
    for (let i = Math.floor(b0) - 2; i <= Math.ceil(b1) + 1 + 1e-9; i += step) {
      const p = partOf(i), m = measureKey(i);
      if (p === lastPart && m === lastMeasure) continue;
      lastPart = p;
      lastMeasure = m;
      if (p > 0) line(i, 0.28, thin);
      else line(i, 1, p === 0 ? thin * 3 : thin);
    }
  }

  // プレイモード：ボタンのキューの位置に、トラックの高さの真ん中で大きな白い丸（A・B・十字・Tap など）
  drawPlayalongInputs(g, L, b0, b1) {
    const ents = this.remix.entities
      .filter((e) => e.type === 'playalongEntity' && e.beat + e.width >= b0 - 2 && e.beat <= b1 + 2)
      .sort((a, b) => a.beat - b.beat || a.track - b.track);
    if (!ents.length) return;
    const H = L.visBottom - L.visTop;
    const cy = (L.visTop + L.visBottom) / 2;
    const r0 = clamp(Math.min(H * 0.2, this.ppb * 0.42), 10, 72);
    const release = (m) => m === 'RELEASE' || m === 'RELEASE_AND_HOLD';
    // いつもは全部トラックの真ん中に（重なってもいい）。
    // 同じ拍に違うボタン（A と十字の左を同時に、など）があるときだけ、その拍のボタンを縦に並べる（上の段に置いたものほど上）
    const pos = new Map();
    const byBeat = new Map();
    for (const e of ents) {
      const key = Math.round(e.beat * 1e6);
      if (!byBeat.has(key)) byBeat.set(key, []);
      byBeat.get(key).push(e);
    }
    for (const group of byBeat.values()) {
      const inputs = [...new Set(group.map((e) => e.o.input))];
      if (inputs.length < 2) { for (const e of group) pos.set(e, { y: cy, r: r0 }); continue; }
      // 上の段（下から数えて大きいトラック）に置いたものほど上に
      const top = (inp) => Math.max(...group.filter((e) => e.o.input === inp).map((e) => e.track));
      inputs.sort((a, b) => top(b) - top(a));
      const n = inputs.length;
      const spacing = Math.min(r0 * 2.5, H / n);
      const r = Math.min(r0, spacing / 2.5);
      for (const e of group) pos.set(e, { y: cy + (inputs.indexOf(e.o.input) - (n - 1) / 2) * spacing, r });
    }
    for (const e of ents) {
      const { y: cy, r } = pos.get(e);
      const x0 = this.x(e.beat), x1 = this.x(e.beat + e.width);
      const instant = e.o.method === 'PRESS' || e.o.method === 'RELEASE';
      // 長押し中は青、終わって上手くいったら緑、失敗したら赤
      const tint = e.paHold ? PA_COLOR.hold : e.judge ? (e.judge === 'MISS' ? PA_COLOR.miss : PA_COLOR.ok) : null;
      g.save();
      // 押しっぱなしなどは、終わりまで帯でつなぐ（端は丸く）
      if (!instant) {
        const band = (hr, color) => {
          g.fillStyle = color;
          g.fillRect(x0, cy - hr, Math.max(0, x1 - x0), hr * 2);
          g.beginPath(); g.arc(x1, cy, hr, -Math.PI / 2, Math.PI / 2); g.fill();
        };
        band(r * 0.32, '#1a1a1a');
        band(r * 0.2, tint || '#ffffff');
        // 「離して、終わりで押す」だけは、終わりにも押す丸を出す（長押しの尻尾には出さない）
        if (e.o.method === 'RELEASE_AND_HOLD') drawBigInput(g, e.o.input, x1, cy, r * 0.62, false, tint);
      }
      g.fillStyle = 'rgba(26, 26, 26, 0.9)';
      g.fillRect(x0 - r * 1.18, cy - r * 1.18, r * 2.36, r * 2.36);
      // はじく：RHRE fresh と同じ、ペンではじく手の絵（結果の色に染める）
      const flickImg = e.o.input === 'TOUCH_FLICK' ? tintedFlick(tint, () => { this.dirty = true; }) : null;
      if (flickImg) g.drawImage(flickImg, x0 - r * 1.18, cy - r * 1.18, r * 2.36, r * 2.36);
      else drawBigInput(g, e.o.input, x0, cy, r, release(e.o.method), tint);
      g.restore();
    }
  }

  // 背景の画像：縦横比はそのまま。「画面いっぱい」ははみ出す所を切る、「全体」は全部見せる。
  // 毎回大きな画像を縮めると重いので、今の画面の大きさに縮めたものを取っておく
  drawBackgroundImage(g, W, H) {
    const bg = this.bgImage;
    if (!bg?.img) return;
    const key = `${W}x${H}@${this.dpr}/${bg.fit}`;
    if (!bg.cache || bg.cacheKey !== key) {
      const iw = bg.img.naturalWidth || bg.img.width, ih = bg.img.naturalHeight || bg.img.height;
      if (!iw || !ih) return;
      const s = bg.fit === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
      const dw = iw * s, dh = ih * s;
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(W * this.dpr));
      c.height = Math.max(1, Math.round(H * this.dpr));
      const cg = c.getContext('2d');
      cg.imageSmoothingQuality = 'high';
      cg.drawImage(bg.img, ((W - dw) / 2) * this.dpr, ((H - dh) / 2) * this.dpr, dw * this.dpr, dh * this.dpr);
      bg.cache = c;
      bg.cacheKey = key;
    }
    g.globalAlpha = bg.alpha ?? 0.6;
    g.drawImage(bg.cache, 0, 0, W, H);
    g.globalAlpha = 1;
  }

  // テンポ・音量の印をドラッグ中：トラックを縦に貫く点線と、拍の数字（置けない位置は赤）
  drawMarkerGuide(g, L, x, md, color) {
    const c = md.valid ? color : '#ff4d4d';
    g.save();
    g.strokeStyle = c;
    g.lineWidth = 1.5;
    g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(Math.round(x) + 0.5, L.tracksTop); g.lineTo(Math.round(x) + 0.5, L.tracksBottom + L.tempoH); g.stroke();
    g.setLineDash([]);
    g.font = `700 12px ${FONT}`;
    g.textBaseline = 'top';
    g.textAlign = 'left';
    const label = `${LABELS.beat || 'Beat'} ${+md.beat.toFixed(3)}`;
    const w = g.measureText(label).width + 8;
    g.fillStyle = 'rgba(0,0,0,0.7)';
    g.fillRect(x + 3, L.tracksTop + 2, w, 16);
    g.fillStyle = c;
    g.fillText(label, x + 7, L.tracksTop + 4);
    g.restore();
  }

  // 拍の間の線（拍ちょうどの位置は拍の線に任せる）。半拍の線は少し濃く
  // その拍で効いている拍子（最初の拍子より前なら null）
  tsAt(beat) {
    let cur = null;
    for (const t of this.remix.timeSignatures) { if (t.beat <= beat + 1e-9) cur = t; else break; }
    return cur;
  }

  // 拍の線を引く所か：整数の拍（上の数字の所）か、拍子の下の数で数えた拍の頭（6/8 なら 0.5 拍ごと）
  isBeatAt(b) {
    if (Math.abs(b - Math.round(b)) < 1e-6) return true;
    const t = this.tsAt(b);
    if (!t) return false;
    const u = (b - t.beat) / (4 / t.unit);
    return Math.abs(u - Math.round(u)) < 1e-6;
  }

  // 編集中の小節の中の拍の線（明るい色）。小節の頭は drawBeatLines の太い線のままにする
  drawEditBeatLines(g, L, from, to, color) {
    const thin = Math.max(1, (2 * this.W) / 1280);
    const top = Math.round(L.tracksTop);
    const h = Math.round(L.tracksBottom) + 1 - top;
    g.fillStyle = color;
    const step = 1 / 16;
    for (let k = Math.ceil(from / step - 1e-6); k * step <= to + 1e-6; k++) {
      const b = k * step;
      if (!this.isBeatAt(b)) continue;
      const t = this.tsAt(b);
      if (b >= 0 && t) {
        const len = (4 / t.unit) * t.perMeasure;
        const inMeasure = (b - t.beat) / len;
        if (Math.abs(inMeasure - Math.round(inMeasure)) < 1e-6) continue; // 小節の頭
      }
      g.fillRect(this.x(b) - thin / 2, top, thin, h);
    }
  }

  // skip：その位置に線を引かない（拍の線を別に引くとき）
  drawSubLines(g, L, from, to, step, color, halfColor, skip) {
    const start = Math.ceil(from / step - 1e-6);
    const end = Math.floor(to / step + 1e-6);
    if (end - start > 4000) return;
    const paths = [[color, []], [halfColor, []]];
    for (let k = start; k <= end; k++) {
      const b = k * step;
      if (Math.abs(b - Math.round(b)) < 1e-6) continue;
      if (skip?.(b)) continue;
      const half = Math.abs(b * 2 - Math.round(b * 2)) < 1e-6;
      paths[half ? 1 : 0][1].push(Math.round(this.x(b)) + 0.5);
    }
    g.lineWidth = 1;
    for (const [c, xs] of paths) {
      if (!xs.length) continue;
      g.strokeStyle = c;
      g.beginPath();
      for (const x of xs) { g.moveTo(x, L.tracksTop); g.lineTo(x, L.tracksBottom); }
      g.stroke();
    }
  }

  // 編集中のキューがある小節の範囲（選択中・移動先・長さ変更中・マウスで置く位置）。重なりはまとめる
  editRanges() {
    const R = this.remix;
    if (!R) return [];
    const spans = [];
    const add = (b, w) => spans.push([b, b + Math.max(w, 1e-6)]);
    const ms = this.moveState;
    for (const e of this.selection) {
      add(e.beat, e.width);
      if (ms) add(e.beat + ms.dBeat, e.width);
    }
    if (this.resizeState) add(this.resizeState.beat, this.resizeState.width);
    if (this.hover && this.armed) add(this.hover.beat, this.armed.width);
    if (this.drop) add(this.drop.beat, this.drop.width);
    const out = [];
    for (const [s, e] of spans) {
      // 小節の始まりから終わりまで（途中で拍子が変わる小節は、拍子が変わる所で切る）
      out.push([R.measureAt(s).start, R.measureAt(e - 1e-6).end]);
    }
    out.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const r of out) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1] + 1e-6) last[1] = Math.max(last[1], r[1]);
      else merged.push([...r]);
    }
    return merged;
  }

  // 移動・長さ変更中の行き先、伸ばせるブロックのつまみ、マウスで置く位置の目安
  drawEditOverlay(g, L) {
    const ghost = (beat, track, width, height, valid) => {
      const x = this.x(beat), y = this.trackY(track, height, L) + 1;
      const w = Math.max(3, width * this.ppb), h = height * L.rowH - 2;
      g.fillStyle = valid ? 'rgba(25,240,255,0.22)' : 'rgba(255,60,60,0.28)';
      g.fillRect(x, y, w, h);
      g.setLineDash([6, 4]);
      g.strokeStyle = valid ? C.select : '#ff4d4d';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.setLineDash([]);
    };
    if (this.moveState) {
      const { dBeat, dTrack, valid } = this.moveState;
      for (const e of this.selection) ghost(e.beat + dBeat, e.track + dTrack, e.width, e.height, valid);
    }
    if (this.resizeState) {
      const { ent, beat, width, valid } = this.resizeState;
      ghost(beat, ent.track, width, ent.height, valid);
    }
    if (this.box) {
      const b = this.box;
      const x0 = this.x(b.b0), x1 = this.x(b.b1);
      const by0 = this.boxY0(b);
      g.fillStyle = 'rgba(25,240,255,0.12)';
      g.strokeStyle = C.select;
      g.lineWidth = 1.5;
      g.setLineDash([5, 4]);
      g.fillRect(Math.min(x0, x1), Math.min(by0, b.y1), Math.abs(x1 - x0), Math.abs(b.y1 - by0));
      g.strokeRect(Math.min(x0, x1) + 0.5, Math.min(by0, b.y1) + 0.5, Math.abs(x1 - x0), Math.abs(b.y1 - by0));
      g.setLineDash([]);
    }
    if (this.drop) {
      const d = this.drop;
      ghost(d.beat, d.track, d.width, d.height, d.valid);
    }
    if (this.hover && this.armed) {
      const a = this.armed;
      const t = a.bottom ? 0 : Math.max(0, Math.min(this.hover.track, L.tc - a.height));
      ghost(this.hover.beat, t, a.width, a.height, true);
    }
    // つまみ（1つだけ選んでいて、伸ばせるとき）
    if (this.selection.size === 1 && !this.moveState && !this.resizeState && this.h.canEdit?.()) {
      const e = [...this.selection][0];
      if (this.h.isStretchable?.(e)) {
        const y = this.trackY(e.track, e.height, L);
        const h = e.height * L.rowH;
        for (const bx of [e.beat, e.beat + e.width]) {
          const x = this.x(bx);
          g.fillStyle = '#ffffff';
          g.strokeStyle = '#0a5560';
          g.lineWidth = 1.5;
          const gw = 7, gh = Math.max(14, h * 0.55);
          g.beginPath();
          g.roundRect ? g.roundRect(x - gw / 2, y + (h - gh) / 2, gw, gh, 3) : g.rect(x - gw / 2, y + (h - gh) / 2, gw, gh);
          g.fill();
          g.stroke();
        }
      }
    }
  }

  drawFlag(g, L, beat, color, y, label, right, strong) {
    const x = Math.round(this.x(beat)) + 0.5;
    if (x < -260 || x > this.W + 260) return;
    g.save();
    g.globalAlpha = strong ? 1 : 0.55;
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, L.tracksBottom); g.stroke();
    g.fillStyle = color;
    const fs = clamp(L.infoH * 0.24, 11, 17);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + fs * 1.1, y); g.lineTo(x, y + fs * 1.1); g.closePath(); g.fill();
    g.font = `700 ${fs}px ${FONT}`;
    g.textBaseline = 'top';
    g.textAlign = 'right';
    g.fillText(label, x - 5, y);
    g.textAlign = 'left';
    right.forEach((t, i) => g.fillText(t, x + fs * 1.2 + 2, y + i * (fs + 1)));
    g.restore();
  }

  drawEntity(g, e, L, now) {
    if (e.type === 'endEntity') { this.drawEndRemix(g, e, L); return; }
    // 画像が読めていて、絵がブロックの長さいっぱいにあるときは、選んでいなければブロックは描かず、絵だけ（あとで drawTexture）。
    // 絵がブロックより短い（拡大したとき・長いブロック）ときは、絵の無い所でブロックの終わりが分かるようにブロックも描く
    if (e.type === 'textureEntity' && !this.selection.has(e)) {
      const r = this.textureRect(e, L);
      if (r && r.w >= r.bw - 0.5) return;
    }
    const x = this.x(e.beat);
    const w = Math.max(3, e.width * this.ppb);
    const y = this.trackY(e.track, e.height, L) + 1;
    const h = e.height * L.rowH - 2;
    const isSpecial = e.o && !['cue', 'pattern', 'keepTheBeat', 'equidistant', 'randomCue', 'multiCue', 'pitchDependent'].includes(e.type);
    const base = e.o ? (C.entity[e.type] || (isSpecial ? C.entity.special : C.entity.pattern)) : C.entity.missing;
    // プレイモード中はブロックを薄くして、押す丸を目立たせる
    const alpha = this.playMode ? 0.38 : 1;
    // 枠の外に音がある（等間隔など）ときは、全体を薄い帯でつないで見せる。
    // ブロックの外にはみ出た所は半透明にして、ブロック本体（あとで上に描く）と見分けやすくする
    const outside = e.leaves.length && (e.minBeat < e.beat - 1e-6 || e.maxBeat > e.beat + e.width + 1e-6);
    if (outside) {
      const t0 = Math.min(e.track, ...e.leaves.map((l) => l.track));
      const t1 = Math.max(e.track + e.height - 1, ...e.leaves.map((l) => l.track));
      const bx = this.x(e.minBeat), bw = (e.maxBeat - e.minBeat) * this.ppb;
      const by = this.trackY(t1, 1, L) + 2, bh = (t1 - t0 + 1) * L.rowH - 4;
      // 背景はブロックと同じ色、枠はブロックの外枠と同じ色で上下左右すべてに
      g.globalAlpha = alpha * 0.45;
      g.fillStyle = base;
      g.fillRect(bx, by, bw, bh);
      g.strokeStyle = shade(base.startsWith('#') ? base : '#9b9b9b', 0.55);
      g.lineWidth = 2;
      g.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    }
    g.globalAlpha = alpha;
    g.fillStyle = base;
    g.fillRect(x, y, w, h);

    // 中の cue の位置（デスクトップ版と同じく薄い枠）
    if (e.leaves.length > 1 || (e.leaves[0] && e.type !== 'cue')) {
      g.lineWidth = 1;
      for (const lf of e.leaves) {
        const lx = this.x(lf.beat), lw = Math.max(2, lf.width * this.ppb);
        const ly = this.trackY(lf.track, 1, L) + 3;
        // 枠の外の音も帯（ブロックと同じ色）の上なので、中と同じ控えめな線で区切る
        g.strokeStyle = 'rgba(0,0,0,0.28)';
        g.strokeRect(Math.round(lx) + 0.5, Math.round(ly) + 0.5, Math.round(lw) - 1, Math.round(L.rowH - 6));
        g.globalAlpha = alpha;
      }
    }

    // 鳴った音そのものの位置を光らせる（等間隔の離れた部分も）
    if (e.leafFlash?.length) {
      e.leafFlash = e.leafFlash.filter((f) => now - f.at < 260);
      for (const f of e.leafFlash) {
        const a = 1 - (now - f.at) / 260;
        g.fillStyle = `rgba(255,255,255,${0.6 * a})`;
        g.fillRect(this.x(f.beat), this.trackY(f.track, 1, L) + 2, Math.max(3, f.width * this.ppb), L.rowH - 4);
      }
      if (e.leafFlash.length) this.dirty = true;
    }

    // 発音した瞬間に光らせる
    if (e.flashAt) {
      const a = 1 - (now - e.flashAt) / 220;
      if (a > 0) {
        g.fillStyle = `rgba(255,255,255,${0.55 * a})`;
        g.fillRect(x, y, w, h);
        this.dirty = true;
      } else e.flashAt = 0;
    }

    const sel = this.selection.has(e);
    g.strokeStyle = sel ? C.select : shade(base.startsWith('#') ? base : '#9b9b9b', 0.55);
    g.lineWidth = sel ? 3 : 2;
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);

    // 段がとても細いとき（動画でトラックが多いとき）は、アイコンと名前を描かない
    if (w < 14 || L.rowH < 12) return;
    g.save();
    g.beginPath(); g.rect(x + 2, y + 2, w - 4, h - 4); g.clip();
    const iconSize = Math.min(L.rowH - 8, 30);
    let tx = x + 4;
    // プレイアロング：RHRE fresh と同じアイコン（playable_entities.png）
    if (e.type === 'playalongEntity' && w > iconSize + 2 && PLAYALONG_ICON.complete && PLAYALONG_ICON.naturalWidth) {
      g.imageSmoothingEnabled = false;
      g.drawImage(PLAYALONG_ICON, x + 4, y + (Math.min(h, L.rowH) - iconSize) / 2, iconSize, iconSize);
      tx += iconSize + 3;
    }
    const icon = e.game && e.type !== 'playalongEntity' ? getIcon(e.game.icon, () => { this.dirty = true; }) : null;
    if (icon && w > iconSize + 6) {
      g.imageSmoothingEnabled = false;
      g.drawImage(icon, x + 4, y + (Math.min(h, L.rowH) - iconSize) / 2, iconSize, iconSize);
      tx += iconSize + 3;
    }
    // プレゼンテーション中は文字を出さない（アイコンだけ）。動画のオプションで「ブロックの名前」を入れたときだけ出す
    if (this.h.iconsOnly?.() && !this.showLabels) { g.restore(); return; }
    const fs = clamp(L.rowH * 0.36, 10, 14);
    g.font = `700 ${fs}px ${FONT}`;
    g.fillStyle = '#121212';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    const maxW = x + w - 4 - tx;
    if (maxW > 8) {
      // 字幕は RHRE fresh と同じく、名前の下に "文字"（改行は ↵）。画像を選んでいないときは <画像なし>
      const label = e.type === 'subtitleEntity' ? `${e.name}\n"${String(e.subtitle ?? '').replace(/\r\n|\r|\n/g, '↵')}"`
        : e.type === 'textureEntity' && !e.extra?.texHash ? `${e.name}\n${LABELS.noTexture}`
          : e.type === 'playalongEntity' ? (this.h.playalongLabel?.(e) ?? `Playalong ${e.name}`)
            : e.type === DISPLAY_TYPE ? (this.h.displayLabel?.(e) ?? e.name) : e.name;
      const lines = wrap(g, label, maxW, Math.max(1, Math.floor((h - 4) / (fs + 2))));
      lines.forEach((ln, i) => g.fillText(ln, tx, y + 3 + i * (fs + 2)));
    }
    if (e.semitone || e.volume !== 100) {
      // 画面揺れは、音程ではなく揺れの強さ（RHRE fresh の getTextForSemitone：2^(音程/12) を % で）
      const tag = e.type === 'shakeEntity' ? `${Math.round(2 ** (e.semitone / 12) * 100)}%`
        : [e.semitone ? (e.semitone > 0 ? `+${e.semitone}` : `${e.semitone}`) : '', e.volume !== 100 ? `${e.volume}%` : ''].filter(Boolean).join(' ');
      g.font = `700 ${Math.max(9, fs - 2)}px ${FONT}`;
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      g.fillStyle = '#3a3a3a';
      g.fillText(tag, x + w - 4, y + h - 2);
    }
    g.restore();
  }
}

// プレイモードの丸の色：長押し中・成功・失敗（RHRE fresh と同じ）
const PA_COLOR = { hold: '#3391ff', ok: '#33ff33', miss: '#ff2626' };

// Play-Yan の絵（RHRE fresh のもの）
const PLAYYAN = (() => {
  const load = (n) => { const i = new Image(); i.src = `assets/playyan/${n}_pixel.png`; return i; };
  return { jumping: load('jumping'), pogo: load('pogo'), walking: load('walking') };
})();

// はじくキューの絵（RHRE fresh の tap_flick.png）。色を付けたものは作っておく
const FLICK_IMG = new Image();
FLICK_IMG.src = 'assets/playalong/tap_flick.png';
const flickTints = new Map();
function tintedFlick(color, onLoad) {
  if (!FLICK_IMG.complete || !FLICK_IMG.naturalWidth) { FLICK_IMG.addEventListener('load', onLoad, { once: true }); return null; }
  const key = color || '';
  if (!flickTints.has(key)) {
    const c = document.createElement('canvas');
    c.width = FLICK_IMG.naturalWidth; c.height = FLICK_IMG.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(FLICK_IMG, 0, 0);
    if (color) {
      // RHRE fresh と同じく、白い所が結果の色、線は暗い色になるように掛け合わせる
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = color;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(FLICK_IMG, 0, 0);
    }
    flickTints.set(key, c);
  }
  return flickTints.get(key);
}

// プレイモードの大きな丸。hollow＝離すとき（黒い丸に白い文字）。tint があれば、その色の丸に白い文字
function drawBigInput(g, input, cx, cy, r, hollow, tint) {
  const ink = tint || hollow ? '#ffffff' : '#111111';
  const fill = tint || (hollow ? '#1a1a1a' : '#ffffff');
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill();
  g.lineWidth = Math.max(2, r * 0.09); g.strokeStyle = tint ? '#000000' : hollow ? '#ffffff' : '#000000'; g.stroke();
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const cross = (size, dir) => {
    const a = size * 0.34, b = size / 2;
    g.fillRect(cx - a / 2, cy - b, a, size); g.fillRect(cx - b, cy - a / 2, size, a);
    if (dir != null) {
      g.save(); g.translate(cx, cy); g.rotate(dir);
      g.fillStyle = fill;
      g.beginPath(); g.moveTo(b * 0.92, 0); g.lineTo(b * 0.42, -a * 0.36); g.lineTo(b * 0.42, a * 0.36); g.closePath(); g.fill();
      g.restore();
    }
  };
  if (input === 'BUTTON_A' || input === 'BUTTON_B') {
    g.font = `800 ${Math.round(r * 1.15)}px ${FONT}`;
    g.fillText(input === 'BUTTON_A' ? 'A' : 'B', cx, cy + r * 0.05);
  } else if (input === 'BUTTON_A_OR_DPAD') {
    g.font = `800 ${Math.round(r * 0.72)}px ${FONT}`;
    g.fillText('A/+', cx, cy + r * 0.04);
  } else if (input && input.startsWith('BUTTON_DPAD')) {
    cross(r * 1.25, ARROW[input]);
  } else {
    const label = { TOUCH_TAP: 'Tap', TOUCH_FLICK: 'Flick', TOUCH_RELEASE: 'Release', TOUCH_QUICK_TAP: 'Quick\nTap', TOUCH_SLIDE: 'Slide' }[input] || 'Tap';
    const lines = label.split('\n');
    const fs = Math.round(r * (lines.length > 1 ? 0.4 : 0.48));
    g.font = `800 ${fs}px ${FONT}`;
    lines.forEach((ln, i) => g.fillText(ln, cx, cy + (i - (lines.length - 1) / 2) * fs * 1.05));
  }
}

// プレイアロングの記号（A＝赤い丸、B＝黄色い丸、十字＝灰色の十字と矢印、タッチ＝指の丸）。描いた幅を返す
const ARROW = { BUTTON_DPAD_UP: -Math.PI / 2, BUTTON_DPAD_DOWN: Math.PI / 2, BUTTON_DPAD_LEFT: Math.PI, BUTTON_DPAD_RIGHT: 0 };
export function drawInputGlyph(g, input, x, y, s) {
  const circle = (cx, cy, r, fill, letter, ink) => {
    g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = ink; g.font = `800 ${Math.round(r * 1.25)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(letter, cx, cy + r * 0.06);
  };
  const cross = (cx, cy, size, dir) => {
    const a = size * 0.34, b = size / 2;
    g.fillStyle = '#5a5f66';
    g.fillRect(cx - a / 2, cy - b, a, size); g.fillRect(cx - b, cy - a / 2, size, a);
    if (dir != null) {
      g.save(); g.translate(cx, cy); g.rotate(dir);
      g.fillStyle = '#fff';
      g.beginPath(); g.moveTo(b * 0.95, 0); g.lineTo(b * 0.45, -a * 0.42); g.lineTo(b * 0.45, a * 0.42); g.closePath(); g.fill();
      g.restore();
    }
  };
  g.save();
  const r = s / 2;
  let wDrawn = s;
  if (input === 'BUTTON_A') circle(x + r, y + r, r * 0.92, '#e8504a', 'A', '#fff');
  else if (input === 'BUTTON_B') circle(x + r, y + r, r * 0.92, '#f2c230', 'B', '#2a2200');
  else if (input === 'BUTTON_A_OR_DPAD') {
    circle(x + r * 0.7, y + r, r * 0.66, '#e8504a', 'A', '#fff');
    cross(x + s + r * 0.15, y + r, s * 0.78, null);
    wDrawn = s * 1.6;
  } else if (input && input.startsWith('BUTTON_DPAD')) cross(x + r, y + r, s * 0.92, ARROW[input]);
  else {
    // タッチ：白い丸に点（フリック・スライドは矢印つき）
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + r, y + r, r * 0.86, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a8f6a'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#3a8f6a'; g.beginPath(); g.arc(x + r, y + r, r * 0.28, 0, Math.PI * 2); g.fill();
    if (input === 'TOUCH_FLICK' || input === 'TOUCH_SLIDE') {
      g.strokeStyle = '#3a8f6a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + r * 0.5, y + r * 1.55); g.lineTo(x + r * 1.6, y + r * 0.45); g.stroke();
    }
    if (input === 'TOUCH_RELEASE' || input === 'TOUCH_QUICK_TAP') {
      g.strokeStyle = '#3a8f6a'; g.lineWidth = 2;
      g.beginPath(); g.arc(x + r, y + r, r * 0.55, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    }
  }
  g.restore();
  return wDrawn;
}

function wrap(g, text, maxW, maxLines) {
  const out = [];
  let line = '';
  for (const ch of text) {
    if (ch === '\n') {
      out.push(line);
      line = '';
      if (out.length === maxLines) return out.map((l, i) => (i === maxLines - 1 ? `${l}…` : l));
      continue;
    }
    if (g.measureText(line + ch).width > maxW && line) {
      out.push(line);
      line = ch === ' ' ? '' : ch;
      if (out.length === maxLines) return out.map((l, i) => (i === maxLines - 1 ? l.replace(/.$/, '…') : l));
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}
