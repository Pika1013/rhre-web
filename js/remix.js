// .rhref（remix.json）の解釈。テンポ・パターン展開・音の鳴らし方は RHRE fresh 本体と同じ規則に合わせてある。

import { readZip } from './zip.js?v=6';
import { SFXDatabase } from './db.js?v=13';
import { DISPLAY_TYPE, DISPLAY_GAME_ID } from './gamedisplay.js?v=1';

// ---------------------------------------------------------------- テンポ（徐々の変化とスウィング込み）

function swingOf(t) {
  const ratio = Number(t.swingRatio ?? 0);
  const division = Number(t.swingDivision ?? 0);
  if (!(ratio >= 1 && ratio <= 99) || !(division > 0)) return { ratio: 0.5, division: 1 };
  return { ratio: ratio / 100, division };
}
function swingToLinear(x, sw) {
  if (sw.ratio === 0.5) return x;
  const base = Math.floor(x / sw.division);
  const a = x - base * sw.division;
  const r = sw.ratio;
  return base * sw.division + (a <= 0.5 ? 2 * r * a : 2 * (a - 0.5) * (1 - r) + r);
}
function linearToSwing(x, sw) {
  if (sw.ratio === 0.5) return x;
  const base = Math.floor(x / sw.division);
  const a = x - base * sw.division;
  const r = sw.ratio;
  return base * sw.division + (a <= r ? (0.5 / r) * a : 0.5 + (0.5 / (1 - r)) * (a - r));
}
const lerp = (a, b, t) => a + (b - a) * t;

export class TempoMap {
  constructor(trackers, defaultTempo) {
    this.def = Number(defaultTempo) || 120;
    const byBeat = new Map();
    for (const t of trackers || []) byBeat.set(Number(t.beat), t);
    const list = [...byBeat.values()]
      .map((t) => ({ beat: Number(t.beat), bpm: Number(t.bpm) || this.def, width: Math.max(0, Number(t.width) || 0), swing: swingOf(t) }))
      .sort((a, b) => a.beat - b.beat);
    let prev = null;
    for (const t of list) {
      t.prevBpm = prev ? prev.bpm : this.def;
      t.seconds = prev ? ((t.beat - prev.endBeat) * 60) / prev.bpm + prev.endSeconds : (t.beat * 60) / this.def;
      t.endBeat = t.beat + t.width;
      t.widthSeconds = t.width > 0 ? ((2 * t.width) / (t.prevBpm + t.bpm)) * 60 : 0;
      t.endSeconds = t.seconds + t.widthSeconds;
      prev = t;
    }
    this.list = list;
  }

  floor(key, v) {
    const l = this.list;
    let lo = 0, hi = l.length - 1, ans = -1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (l[m][key] <= v) { ans = m; lo = m + 1; } else hi = m - 1;
    }
    return ans >= 0 ? l[ans] : null;
  }

  static tcTempoAt(tc, beat) {
    return tc.width > 0 && beat >= tc.beat && beat <= tc.endBeat ? lerp(tc.prevBpm, tc.bpm, (beat - tc.beat) / tc.width) : tc.bpm;
  }

  tempoAt(beat) {
    const tc = this.floor('beat', beat);
    return tc ? TempoMap.tcTempoAt(tc, beat) : this.def;
  }

  b2s(beat) {
    const tc = this.floor('beat', beat);
    if (!tc) return (beat * 60) / this.def;
    if (beat >= tc.endBeat) return tc.endSeconds + (swingToLinear(beat - tc.endBeat, tc.swing) * 60) / tc.bpm;
    const secDur = ((2 * (beat - tc.beat)) / (tc.prevBpm + TempoMap.tcTempoAt(tc, beat))) * 60;
    return tc.seconds + swingToLinear(secDur, tc.swing);
  }

  s2b(sec) {
    const tc = this.floor('seconds', sec);
    if (!tc) return (sec * this.def) / 60;
    if (sec >= tc.endSeconds) return tc.endBeat + linearToSwing(((sec - tc.endSeconds) * tc.bpm) / 60, tc.swing);
    const tAt = lerp(tc.prevBpm, tc.bpm, (sec - tc.seconds) / tc.widthSeconds);
    return tc.beat + linearToSwing((((sec - tc.seconds) / 60) * (tc.prevBpm + tAt)) / 2, tc.swing);
  }
}

// ---------------------------------------------------------------- データモデル

const MULTI_TYPES = new Set(['pattern', 'keepTheBeat', 'equidistant', 'randomCue', 'multiCue', 'pitchDependent']);
export const isMulti = (o) => MULTI_TYPES.has(o.type);
export const cleanName = (s) => String(s ?? '').replace(/\[[^\]]*\]/g, '').trim();

class Model {
  constructor(db) {
    this.db = db;
    this.durCache = new Map();
    this.repitchCache = new Map();
    this.heightCache = new Map();
  }

  options(o) {
    // randomCue / pitchDependent の候補
    if (o.type === 'pitchDependent') return (o.intervals || []).map((iv) => ({ id: iv.id, beat: 0, range: iv.range }));
    return o.cues || [];
  }

  duration(o) {
    if (this.durCache.has(o.id)) return this.durCache.get(o.id);
    this.durCache.set(o.id, 0.5); // 循環参照よけ
    let d;
    switch (o.type) {
      case 'cue': d = o.duration > 0 ? Number(o.duration) : 0.5; break;
      case 'playalongEntity': d = Number(o.duration) || 0.5; break;
      case 'pattern':
      case 'multiCue': d = Math.max(0, ...(o.cues || []).map((c) => Number(c.beat || 0) + this.ptrDur(c))); break;
      case 'keepTheBeat': d = Number(o.defaultDuration) > 0 ? Number(o.defaultDuration) : this.seqLen(o); break;
      case 'equidistant': d = Number(o.distance) > 0 ? Number(o.distance) : 1; break;
      case 'randomCue':
      case 'pitchDependent': d = Math.max(0, ...this.options(o).map((c) => this.ptrDur(c))); break;
      default: d = 0.125;
    }
    this.durCache.set(o.id, d);
    return d;
  }

  ptrDur(c) {
    if (Number(c.duration) > 0) return Number(c.duration);
    const o = this.db.get(c.id);
    return o ? this.duration(o) : 0.5;
  }

  seqLen(o) {
    return Math.max(0, ...(o.cues || []).map((c) => Number(c.beat || 0) + this.ptrDur(c)));
  }

  canRepitch(o) {
    if (!o) return false;
    if (this.repitchCache.has(o.id)) return this.repitchCache.get(o.id);
    this.repitchCache.set(o.id, false);
    let r = false;
    if (o.type === 'cue') r = !!o.repitchable;
    else if (isMulti(o)) r = this.options(o).some((c) => this.canRepitch(this.db.get(c.id)));
    this.repitchCache.set(o.id, r);
    return r;
  }

  clearCaches() {
    this.durCache.clear();
    this.repitchCache.clear();
    this.heightCache.clear();
  }

  hasSound(o) {
    return !!o && (o.type === 'cue' || isMulti(o));
  }

  // 端をドラッグして長さを変えられるか（RHRE の IStretchable）
  stretchable(o) {
    if (!o) return false;
    switch (o.type) {
      case 'cue': return !!o.stretchable;
      case 'keepTheBeat': return true;
      case 'pattern': case 'equidistant': case 'randomCue': case 'multiCue': return !!o.stretchable;
      case 'pitchDependent': return this.options(o).some((c) => { const x = this.db.get(c.id); return x?.type === 'cue' && !!x.stretchable; });
      case 'subtitleEntity': case 'textureEntity': case 'shakeEntity': case 'musicDistortEntity': case 'pitchBenderEntity': case DISPLAY_TYPE: return true;
      case 'playalongEntity': return !!o.stretchable;
      default: return false;
    }
  }

  // 新しく置くときの高さ（トラック数）。
  // 中にパターンがあれば、その段も数える（RHRE fresh の PatternEntity と同じ。v1.27.4。
  // 前は中の段を数えず、組み立て（Wii）の 8 bounces などで、中の音がブロックの上にはみ出していた）。
  // ランダムなども、中身が何段もあるときはその高さにする（RHRE fresh では 1 段のままはみ出す。漫才のランダムのフレーズ）
  height(o, trackCount) {
    if (o.type === 'endEntity') return trackCount;
    if (o.type === 'cue' || o.type === 'multiCue' || !isMulti(o)) return 1;
    if (this.heightCache.has(o.id)) return this.heightCache.get(o.id);
    this.heightCache.set(o.id, 1); // 循環参照よけ
    let h = 1;
    for (const c of this.options(o)) {
      const co = this.db.get(c.id);
      h = Math.max(h, Number(c.track || 0) + (co ? this.height(co, trackCount) : 1));
    }
    this.heightCache.set(o.id, h);
    return h;
  }

  defaultWidth(o) {
    if (o.type === 'multiCue' && Number(o.width) > 0) return Number(o.width);
    if (o.type === 'subtitleEntity' || o.type === 'textureEntity' || o.type === 'shakeEntity' || o.type === 'musicDistortEntity' || o.type === 'pitchBenderEntity') return 1;
    if (o.type === DISPLAY_TYPE) return 4; // ゲームの表示：はじめは 1 小節ぶん
    return this.duration(o);
  }

  // パターンを1段だけ分けたときの中身（RHRE のハサミと同じ。子がパターンならパターンのまま）
  children(o, x, y, w, semi, volPct, trackCount) {
    const out = [];
    const cues = o.cues || [];
    const push = (c, cx, cy, cw) => {
      const co = this.db.get(c.id);
      if (!co) return;
      out.push({
        datamodel: co.id, beat: cx, track: cy, width: cw, height: this.height(co, trackCount),
        semitone: Number(c.semitone || 0) + semi, // 音程の制限なし（RHRE fresh の Ignore pitch restrictions と同じ）
        volume: Math.round(volPct * (c.volume != null ? Number(c.volume) : 100) / 100),
      });
    };
    switch (o.type) {
      case 'pattern': {
        const base = this.duration(o);
        const scale = o.stretchable && base > 0 ? w / base : 1;
        for (const c of cues) push(c, x + Number(c.beat || 0) * scale, y + Number(c.track || 0), this.ptrDur(c) * scale);
        break;
      }
      case 'multiCue': for (const c of cues) push(c, x + Number(c.beat || 0), y + Number(c.track || 0), w); break;
      case 'keepTheBeat': {
        const seq = Math.max(this.duration(o), this.seqLen(o));
        if (!cues.length || !(seq > 0)) break;
        for (let i = 0; i < 100000; i++) {
          const c = cues[i % cues.length];
          const b = Number(c.beat || 0) + Math.floor(i / cues.length) * seq;
          if (b >= w) break;
          push(c, x + b, y + Number(c.track || 0), this.ptrDur(c));
        }
        break;
      }
      case 'equidistant': {
        let rel = 0;
        cues.forEach((c, i) => { const t = Number(c.track || 0); if (t === 0 && i > 0) rel += w; push(c, x + rel, y + t, w); });
        break;
      }
    }
    return out;
  }

  canSplit(o) {
    return !!o && (o.type === 'pattern' || o.type === 'keepTheBeat' || o.type === 'equidistant' || (o.type === 'multiCue' && o.canSplit !== false));
  }

  // RHRE の MultipartEntity と同じ規則で、実際に鳴る cue（葉）まで展開する
  expand(o, x, y, w, semi, vol, rng, out, extra = {}) {
    if (!o) return;
    const t = o.type;
    if (t === 'cue') {
      out.push({ cue: o, beat: x, width: w, track: y, semi, vol, stopAtEnd: !!extra.stopAtEnd });
      return;
    }
    if (!isMulti(o)) return; // 特殊エンティティは音を出さない
    // 音程の制限なし：パターンの中の音すべてにかける。
    // ただし「音程別」は、音程に合った音を選んでいるので、選んだ音が音程を変えられない音なら重ねてかけない（音が 2 回ずれないように）
    const child = (c, cx, cy, cw) => {
      const co = this.db.get(c.id);
      if (!co) return;
      const cs = Number(c.semitone || 0) + (t !== 'pitchDependent' || this.canRepitch(co) ? semi : 0);
      const cv = vol * (c.volume != null ? Number(c.volume) : 100) / 100;
      this.expand(co, cx, cy, cw, cs, cv, rng, out);
    };
    const cues = o.cues || [];
    switch (t) {
      case 'pattern': {
        const base = this.duration(o);
        const scale = o.stretchable && base > 0 ? w / base : 1;
        for (const c of cues) child(c, x + Number(c.beat || 0) * scale, y + Number(c.track || 0), this.ptrDur(c) * scale);
        break;
      }
      case 'multiCue': {
        for (const c of cues) child(c, x + Number(c.beat || 0), y + Number(c.track || 0), w);
        break;
      }
      case 'keepTheBeat': {
        if (!cues.length) break;
        const seq = Math.max(this.duration(o), this.seqLen(o));
        if (!(seq > 0)) break;
        for (let i = 0; i < 100000; i++) {
          const c = cues[i % cues.length];
          const b = Number(c.beat || 0) + Math.floor(i / cues.length) * seq;
          if (b >= w) break;
          child(c, x + b, y + Number(c.track || 0), this.ptrDur(c));
        }
        break;
      }
      case 'equidistant': {
        let rel = 0;
        cues.forEach((c, i) => {
          const track = Number(c.track || 0);
          if (track === 0 && i > 0) rel += w;
          child(c, x + rel, y + track, w);
        });
        break;
      }
      case 'randomCue': {
        if (!cues.length) break;
        const c = cues[Math.min(cues.length - 1, Math.floor(rng() * cues.length))];
        child(c, x, y, w);
        break;
      }
      case 'pitchDependent': {
        const opts = this.options(o);
        if (!opts.length) break;
        // 音を選ぶのは、いちばん近い整数の音程で（微分音のとき。選んだ音には小数のまま音程をかける）
        const rs = Math.round(semi);
        const inRange = (r) => !(r.lo === -Infinity && r.hi === Infinity) && r.hi >= r.lo && rs >= r.lo && rs <= r.hi;
        const c = opts.find((op) => inRange(op.range)) || opts[0];
        child(c, x, y, w);
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- 1つの cue を実際の発音イベントに（CueEntity.play と同じ計算）

const FILLBOTS = /^fillbots(.+)?\/water$/;

// ピッチベンド（RHRE fresh の CueEntity.PitchBendingSemitone と whilePlaying）：pitchBending の音（ロッカーの bend）は、
// 鳴っている間、今の拍にかかっている最初のピッチベンドの音程（無ければ 0）へ、0.05 秒かけてまっすぐ移る。
// 返すのは [{ t: リミックスの秒, s: 足す音程 }]（この間はまっすぐつなぐ）。ずっと 0 なら null
const BEND_SEC = 0.05;
function bendCurve(benders, T, b0, b1) {
  if (!benders?.length || !(b1 > b0)) return null;
  const edges = [b0];
  for (const b of benders) for (const x of [b.beat, b.beat + b.width]) if (x > b0 && x < b1) edges.push(x);
  edges.sort((a, b) => a - b);
  const target = (beat) => benders.find((b) => beat >= b.beat && beat <= b.beat + b.width)?.semitone || 0;
  const s0 = T.b2s(b0), s1 = T.b2s(b1);
  let from = 0, to = 0, at = s0;
  const val = (t) => from + (to - from) * Math.min(1, Math.max(0, (t - at) / BEND_SEC));
  const pts = [{ t: s0, s: 0 }];
  for (let i = 0; i < edges.length; i++) {
    const nb = i + 1 < edges.length ? edges[i + 1] : b1;
    if (nb - edges[i] < 1e-9) continue;
    const tg = target((edges[i] + nb) / 2);
    if (tg === to) continue;
    const t = T.b2s(edges[i]);
    const v = val(t);
    if (t > pts[pts.length - 1].t) pts.push({ t, s: v });
    from = v; to = tg; at = t;
    const tn = Math.min(t + BEND_SEC, T.b2s(nb));
    pts.push({ t: tn, s: val(tn) });
  }
  if (s1 > pts[pts.length - 1].t) pts.push({ t: s1, s: val(s1) });
  return pts.some((p) => p.s !== 0) ? pts : null;
}
// ピッチベンドの音程（t の所）
export function bendAt(pts, t) {
  if (!pts?.length) return 0;
  if (t <= pts[0].t) return pts[0].s;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].t) { const a = pts[i - 1], b = pts[i]; return b.t > a.t ? a.s + (b.s - a.s) * (t - a.t) / (b.t - a.t) : b.s; }
  }
  return pts[pts.length - 1].s;
}

function leafToEvents(lf, T, db, rng, ent, out, benders) {
  const cue = lf.cue;
  const rules = cue.baseBpmRules || 'always';
  // 基準のテンポ（baseBpm）の音は、RHRE fresh のパソコン版（タイムストレッチがふだん入っている）と同じにする
  // （CueEntity の rulesAllowBaseBpm・usesAudioDerivatives、BaseBpmRules の表の「with TS」の列）：
  //  always・onlyTimeStretch はテンポに合わせる。useTimeStretching が false でなければ、置いた所のテンポに合わせて
  //  高さを変えずに長さだけ変えた音を作って鳴らす（タイムストレッチ。audio.js の stretchedBuffer）。false なら速さごと変える。
  //  noTimeStretch は何もしない
  const rulesAllow = Number(cue.baseBpm) > 0 && (rules === 'always' || rules === 'onlyTimeStretch');
  const stretch = rulesAllow && cue.useTimeStretching !== false;
  const tempoRate = (c) => (Number(c.baseBpm) > 0 ? T.tempoAt(lf.beat) / Number(c.baseBpm) : 1);
  const baseRate = rulesAllow && !stretch ? tempoRate(cue) : 1;
  const lo = Number(cue.randomPitchLowCents || 0), hi = Number(cue.randomPitchHighCents || 0);
  const cents = hi > lo ? lo + Math.floor(rng() * (hi - lo + 1)) : lo;
  const pitch = Math.pow(2, lf.semi / 12);
  const startSec = T.b2s(lf.beat);
  const endSec = T.b2s(lf.beat + lf.width);
  const isFill = FILLBOTS.test(cue.id);
  const stops = !!(cue.loops || isFill || lf.stopAtEnd || cue.stopAtEnd);
  const ev = {
    url: db.soundUrl(cue),
    start: startSec - Number(cue.earliness || 0),
    end: endSec,
    stops,
    rate: Math.pow(2, (lf.semi + cents / 100) / 12) * baseRate,
    rateEnd: null,
    vol: lf.vol,
    loop: cue.loops ? { start: Number(cue.loopStart || 0), end: Number(cue.loopEnd) > 0 ? Number(cue.loopEnd) : 0 } : null,
    speedPitch: !!(cue.repitchable || lf.semi !== 0 || Number(cue.baseBpm) > 0),
    ent,
    leaf: { beat: lf.beat, width: lf.width, track: lf.track },
  };
  // RHRE fresh の Derivative(テンポ, 音程)：テンポは置いた所のテンポ ÷ 基準のテンポ、音程はブロックの音程
  if (stretch) ev.stretch = { tempo: tempoRate(cue), semi: lf.semi };
  if (isFill && lf.width > 0) {
    const w = lf.width;
    const f = (b) => (0.6 / w) * b + (w <= 3 ? -0.2 * w + 1.2 : -0.025 * w + 0.675);
    ev.rate = f(0) * baseRate;
    ev.rateEnd = f(w) * baseRate;
  }
  const bend = cue.pitchBending ? bendCurve(benders, T, lf.beat, lf.beat + lf.width) : null;
  if (bend) { ev.bend = bend; ev.speedPitch = true; }
  out.push(ev);
  const intro = cue.introSound && db.get(cue.introSound);
  if (intro?.type === 'cue') {
    out.push({ url: db.soundUrl(intro), start: startSec - Number(intro.earliness || 0), end: endSec, stops, rate: pitch * tempoRate(intro), rateEnd: null, vol: lf.vol, loop: null, ent: null, ...(bend ? { bend } : {}) });
  }
  const ending = cue.endingSound && db.get(cue.endingSound);
  if (ending?.type === 'cue') {
    const at = endSec - Number(ending.earliness || 0);
    out.push({ url: db.soundUrl(ending), start: at, end: at + 60, stops: false, rate: pitch * 2 ** (bendAt(bend, at) / 12) * (rulesAllow ? tempoRate(ending) : 1), rateEnd: null, vol: lf.vol, loop: null, ent: null });
  }
}

// ---------------------------------------------------------------- リミックス全体

export const DEFAULT_DB_COMMIT = '8450778';
export const DEFAULT_DB_VERSION = 154;
// 前に RHRE Web が使っていたデータベース。これで作ったリミックスは、開くときに今のデータベースにする（v1.46.0）。
// 今のデータベースに無いブロック（Dog Ninja (3DS) の言語ごとの「here we go」など）を使っているときだけ、前のまま開く
const OLD_DB = { '03cb1c7': 149 };

export function emptyRemixJSON() {
  return {
    version: 'v4.0.1',
    databaseVersion: DEFAULT_DB_VERSION,
    databaseVersionCommit: DEFAULT_DB_COMMIT,
    wasDevBranch: false,
    playbackStart: 0,
    musicStartSec: 0,
    defaultTempo: 120,
    trackCount: 5,
    isAutosave: false,
    midiInstruments: 0,
    musicData: { present: false },
    textures: [],
    entities: [],
    trackers: {
      tempos: { trackers: [{ beat: 0, seconds: 0, bpm: 120, width: 0, swingRatio: 50, swingDivision: 1, isImmutable: true }] },
      musicVolumes: { trackers: [] },
    },
    timeSignatures: [{ beat: 0, divisions: 4, beatUnit: 4, measure: 1 }],
  };
}

export async function openRemixFile(arrayBuffer) {
  const zip = await readZip(arrayBuffer);
  let json = await zip.readText('remix.json');
  if (json == null) {
    if (zip.has('data.json')) throw new Error('RHRE2 の古い形式には未対応です');
    throw new Error('remix.json が見つかりません（RHRE fresh / RHRE3 の .rhref を選んでください）');
  }
  const remix = JSON.parse(json);
  let music = null;
  if (remix.musicData?.present && zip.has('music.bin')) {
    const filename = remix.musicData.filename || 'music';
    music = { bytes: await zip.read('music.bin'), filename, extension: remix.musicData.extension || filename.split('.').pop() || '' };
  }
  // テクスチャ（png）など、編集しないファイルは保存時にそのまま書き戻す
  const extraFiles = [];
  for (const name of zip.names) {
    if (name === 'remix.json' || name === 'music.bin' || name.endsWith('/')) continue;
    extraFiles.push({ name, data: await zip.read(name) });
  }
  return { remix, music, extraFiles };
}

const KNOWN_KEYS = new Set(['type', 'beat', 'track', 'width', 'height', 'datamodel', 'semitone', 'rhreWebSemitone', 'volume', 'stopAtEnd', 'isCustom', 'subtitle', '_uid']);
// 微分音（v1.53.0）：音程は 0.01 きざみの小数も持てる。.rhref の semitone は RHRE fresh が整数で読むので、いちばん近い整数にし、
// 小数のときだけ RHRE Web 用の rhreWebSemitone に本当の値を書く（読むときは、semitone がその値に近い整数のままのときだけ使う。
// ほかのアプリで音程を変えたときは、semitone のほうを使う）
export const roundSemi = (v) => Math.round(v * 100) / 100;
// ブロックごとの番号（みんなで編集で、どのブロックかを見分ける。.rhref には保存しない）
export const newUid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('');
// みんなで編集で送り合う、ブロック以外の値（再生開始の緑の旗は、それぞれの好きな所にするので入れない）
const ROOM_GLOBALS = ['tempoTrackers', 'musicVolumes', 'timeSignatures', 'musicStartSec', 'defaultTempo', 'trackCount'];
// 字幕の種類：subtitle（字幕）・songTitle（曲名）・songArtist（アーティスト名）。RHRE fresh の Subtitle.SubtitleType
export const subtitleKind = (ent) => (ent.o?.subtitleType === 'songTitle' || ent.o?.subtitleType === 'songArtist' ? ent.o.subtitleType : 'subtitle');
const SOUNDLESS_SPECIAL = new Set(['endEntity', 'subtitleEntity', 'shakeEntity', 'textureEntity', 'tapeMeasure', 'playalongEntity', 'musicDistortEntity', 'pitchBenderEntity', DISPLAY_TYPE]);
// ゲームの表示（RHRE Web だけ）は、RHRE fresh が読まない rhreWebGameDisplays に分けて保存する（RHRE fresh で開いても MISSING ENTITY にならない）
const isDisplayJSON = (e) => typeof e?.datamodel === 'string' && e.datamodel.startsWith(`${DISPLAY_GAME_ID}_`);

function semiFromJSON(e) {
  const s = Number(e.semitone || 0);
  const x = Number(e.rhreWebSemitone);
  if (e.rhreWebSemitone != null && Number.isFinite(x) && Math.round(x) === Math.round(s)) return roundSemi(x);
  return Number.isFinite(s) ? roundSemi(s) : 0;
}

export class Remix {
  constructor(raw, db) {
    this.db = db;
    this.model = new Model(db);
    this.load(raw);
  }

  load(raw) {
    this.raw = raw;
    this.trackCount = Math.max(1, Number(raw.trackCount) || 5);
    this.playbackStart = Number(raw.playbackStart || 0);
    this.musicStartSec = Number(raw.musicStartSec || 0);
    this.defaultTempo = Number(raw.defaultTempo) || 120;
    this.tempoTrackers = (raw.trackers?.tempos?.trackers || []).map((t) => ({
      beat: Number(t.beat), bpm: Number(t.bpm) || this.defaultTempo, width: Math.max(0, Number(t.width) || 0),
      swingRatio: t.swingRatio ?? 50, swingDivision: t.swingDivision ?? 1, isImmutable: !!t.isImmutable,
      // 自動検出で置いたテンポの変更（曲の中の時刻 songSec に付いている。音楽開始を動かすと一緒に動く）
      ...(t.rhreWebAuto && Number.isFinite(Number(t.rhreWebSongSec)) ? { auto: true, songSec: Number(t.rhreWebSongSec) } : {}),
    }));
    this.musicVolumes = (raw.trackers?.musicVolumes?.trackers || [])
      .map((t) => ({ beat: Number(t.beat), width: Math.max(0, Number(t.width) || 0), volume: Number(t.volume ?? 100) }))
      .sort((a, b) => a.beat - b.beat);
    this.timeSignatures = (raw.timeSignatures || [])
      .map((t) => ({ beat: Number(t.beat), perMeasure: Math.max(1, Number(t.divisions) || 4), unit: Number(t.beatUnit) || 4 }))
      .sort((a, b) => a.beat - b.beat);
    if (!this.timeSignatures.length || this.timeSignatures[0].beat > 0) this.timeSignatures.unshift({ beat: 0, perMeasure: 4, unit: 4 });
    this.otherEntities = (raw.entities || []).filter((e) => !e.datamodel);
    const displays = Array.isArray(raw.rhreWebGameDisplays) ? raw.rhreWebGameDisplays.filter(isDisplayJSON) : [];
    this.entities = [...(raw.entities || []).filter((e) => e.datamodel), ...displays].map((e) => this.entFromJSON(e));
    this.rebuild();
  }

  entFromJSON(e) {
    const extra = {};
    for (const k of Object.keys(e)) if (!KNOWN_KEYS.has(k)) extra[k] = e[k];
    return {
      uid: typeof e._uid === 'string' && e._uid ? e._uid : newUid(),
      id: e.datamodel,
      beat: Number(e.beat || 0),
      track: Number(e.track || 0) | 0,
      width: Number(e.width || 0),
      height: Math.max(1, Number(e.height || 1) | 0),
      semitone: semiFromJSON(e),
      volume: e.volume != null ? Number(e.volume) : 100,
      stopAtEnd: !!e.stopAtEnd,
      isCustom: !!e.isCustom,
      subtitle: e.subtitle,
      extra,
      flashAt: 0,
    };
  }

  entToJSON(ent) {
    const out = { type: 'model', ...ent.extra, beat: ent.beat, track: ent.track, width: ent.width, height: ent.height, datamodel: ent.id };
    const putSemi = () => { const r = Math.round(ent.semitone); out.semitone = r; if (ent.semitone !== r) out.rhreWebSemitone = ent.semitone; };
    if (!ent.o || !SOUNDLESS_SPECIAL.has(ent.o.type)) { putSemi(); out.volume = ent.volume; }
    // 画面揺れ（揺れの強さ）とピッチベンドは音程だけ持つ（RHRE fresh の ShakeEntity・PitchBenderEntity は IRepitchable）
    else if (ent.o.type === 'shakeEntity' || ent.o.type === 'pitchBenderEntity') putSemi();
    if (ent.stopAtEnd) out.stopAtEnd = true;
    if (ent.isCustom) out.isCustom = true;
    if (ent.subtitle != null) out.subtitle = ent.subtitle;
    return out;
  }

  // 表示・再生用の値を、編集できる値（id, beat, track, width…）から作り直す
  refreshEnt(ent) {
    const o = this.db.get(ent.id);
    ent.o = o || null;
    ent.type = o ? o.type : 'missing';
    ent.name = o ? cleanName(o.name) : ent.id;
    ent.game = o?.game || null;
    // 前のバージョン（v1.27.3 まで）で置いたブロックは、中のパターンの段を数えていない高さのことがある。
    // 中の音がはみ出さないように、足りない分だけ高くする（トラックが足りなければ rebuild で増やす）
    if (o && o.type !== 'endEntity') ent.height = Math.max(ent.height, this.model.height(o, this.trackCount));
    ent.leaves = [];
    if (o) this.model.expand(o, ent.beat, ent.track, ent.width, ent.semitone, ent.volume / 100, () => 0, ent.leaves, { stopAtEnd: ent.stopAtEnd });
    ent.minBeat = Math.min(ent.beat, ...ent.leaves.map((l) => l.beat));
    ent.maxBeat = Math.max(ent.beat + ent.width, ...ent.leaves.map((l) => l.beat + l.width));
  }

  rebuild() {
    this.rev = (this.rev || 0) + 1; // 作り直した回数（今のゲームの表示の作り直しに使う）
    this.model.clearCaches();
    this.tempo = new TempoMap(this.tempoTrackers, this.defaultTempo);
    this.missing = new Set();
    this.subtitles = []; // ふつうの字幕（画面の下に出す）
    this.songTexts = []; // 曲名・アーティスト名（RHRE fresh と同じく、左右から帯で出す）
    let endBeat = null;
    let lastBeat = 0;
    for (const ent of this.entities) {
      this.refreshEnt(ent);
      if (!ent.o) this.missing.add(ent.id);
      if (ent.type === 'endEntity') endBeat = endBeat == null ? ent.beat : Math.min(endBeat, ent.beat);
      if (ent.type === 'subtitleEntity') (subtitleKind(ent) === 'subtitle' ? this.subtitles : this.songTexts).push(ent);
      lastBeat = Math.max(lastBeat, ent.maxBeat);
    }
    this.entities.sort((a, b) => a.beat - b.beat || a.track - b.track);
    // 高くしたブロックがトラックからはみ出すときは、トラックを増やす（終わりのブロックの高さも合わせる）
    const need = this.tracksNeeded();
    if (need > this.trackCount) {
      this.trackCount = need;
      for (const e of this.entities) if (e.type === 'endEntity') { e.height = need; e.track = 0; }
    }
    this.endBeat = endBeat ?? lastBeat;
    this.hasEndEntity = endBeat != null;
    this.durationSec = this.tempo.b2s(this.endBeat);
  }

  // ---------------------------------------------------------------- 編集

  createEntity(o, beat, track) {
    const height = this.model.height(o, this.trackCount);
    const ent = this.entFromJSON({ datamodel: o.id, beat, track: Math.max(0, Math.min(track, this.trackCount - height)), width: this.model.defaultWidth(o), height });
    if (o.type === 'endEntity') ent.track = 0;
    this.refreshEnt(ent);
    return ent;
  }

  isStretchable(ent) { return this.model.stretchable(ent.o); }
  // 音の出るブロックなら、どれでも音程を変えられる（RHRE fresh の Ignore pitch restrictions を入れたのと同じ）
  // 画面揺れも音程を変えられる（揺れの強さ。RHRE fresh と同じく 2^(音程/12) 倍）
  // ピッチベンドも音程を変えられる（bend の音をその分だけ上げ下げする）
  canRepitch(ent) { return this.model.hasSound(ent.o) || ent.o?.type === 'shakeEntity' || ent.o?.type === 'pitchBenderEntity'; }
  hasVolume(ent) { return this.model.hasSound(ent.o); }
  // ピッチベンドで音程が変わる音（ロッカーの bend）を含むブロックか
  usesPitchBending(ent) {
    const seen = new Set();
    const visit = (o) => {
      if (!o || seen.has(o.id)) return false;
      seen.add(o.id);
      if (o.type === 'cue') return !!o.pitchBending;
      return this.model.options(o).some((c) => visit(this.db.get(c.id)));
    };
    return visit(ent.o);
  }

  // 別のエンティティと重なるか（RHRE では重ねて置けない）
  collides(beat, track, width, height, ignore) {
    const EPS = 1e-6;
    const w = Math.max(width, 1e-4);
    if (track < 0 || track + height > this.trackCount) return true;
    for (const e of this.entities) {
      if (ignore && ignore.has(e)) continue;
      const ew = Math.max(e.width, 1e-4);
      if (beat < e.beat + ew - EPS && e.beat < beat + w - EPS && track < e.track + e.height && e.track < track + height) return true;
    }
    return false;
  }

  tempoMarkerNear(beat, tolBeats) {
    let best = null;
    for (const t of this.tempoTrackers) {
      const d = Math.abs(t.beat - beat);
      if (d <= tolBeats && (!best || d < Math.abs(best.beat - beat))) best = t;
    }
    return best;
  }

  setTempo(beat, bpm, opts = {}) {
    let t = this.tempoTrackers.find((x) => Math.abs(x.beat - beat) < 1e-6);
    if (t) t.bpm = bpm;
    else { t = { beat, bpm, width: 0, swingRatio: 50, swingDivision: 1, isImmutable: false }; this.tempoTrackers.push(t); }
    if (opts.width != null) t.width = Math.max(0, opts.width);
    if (opts.swingRatio != null) t.swingRatio = opts.swingRatio;
    if (opts.swingDivision != null) t.swingDivision = opts.swingDivision;
    this.tempoTrackers.sort((a, b) => a.beat - b.beat);
    if (t.isImmutable || Math.abs(beat) < 1e-6) this.defaultTempo = bpm;
  }

  near(list, beat, tol) {
    let best = null;
    for (const t of list) { const d = Math.abs(t.beat - beat); if (d <= tol && (!best || d < Math.abs(best.beat - beat))) best = t; }
    return best;
  }

  setTimeSignature(beat, perMeasure, unit) {
    const t = this.timeSignatures.find((x) => Math.abs(x.beat - beat) < 1e-6);
    if (t) { t.perMeasure = perMeasure; t.unit = unit; } else this.timeSignatures.push({ beat, perMeasure, unit });
    this.timeSignatures.sort((a, b) => a.beat - b.beat);
  }

  removeTimeSignature(beat) {
    if (Math.abs(beat) < 1e-6) return;
    this.timeSignatures = this.timeSignatures.filter((x) => Math.abs(x.beat - beat) >= 1e-6);
  }

  setMusicVolume(beat, volume, width) {
    const t = this.musicVolumes.find((x) => Math.abs(x.beat - beat) < 1e-6);
    if (t) { t.volume = volume; t.width = width; } else this.musicVolumes.push({ beat, volume, width });
    this.musicVolumes.sort((a, b) => a.beat - b.beat);
  }

  // テンポ・音量の印を別の拍へ動かす（最初のテンポは動かせない・同じ位置に2つは置けない）
  moveMarker(kind, from, to) {
    const list = kind === 'tempo' ? this.tempoTrackers : this.musicVolumes;
    const m = list.find((x) => Math.abs(x.beat - from) < 1e-6);
    if (!m) return false;
    if (kind === 'tempo' && (m.isImmutable || Math.abs(m.beat) < 1e-6 || to <= 1e-6)) return false;
    if (list.some((x) => x !== m && Math.abs(x.beat - to) < 1e-6)) return false;
    m.beat = to;
    // 自分で動かしたテンポは、もう音楽開始と一緒には動かさない
    if (kind === 'tempo') { delete m.auto; delete m.songSec; }
    list.sort((a, b) => a.beat - b.beat);
    return true;
  }

  // 自動検出で置いたテンポの変更（auto）を、今の音楽開始に合わせて置き直す（曲の中の同じ時刻に来るように）。
  // 手で置いたテンポは動かさない。leadIn は mp3 の頭のずれ（音楽が鳴り始めるまでの遅れ）
  relocateAutoTempos(leadIn = 0) {
    const autos = this.tempoTrackers.filter((t) => t.auto && t.songSec != null).sort((a, b) => a.songSec - b.songSec);
    if (!autos.length) return;
    const placed = this.tempoTrackers.filter((t) => !autos.includes(t));
    for (const a of autos) {
      const T = new TempoMap(placed, this.defaultTempo);
      const beat = Math.round(T.s2b(a.songSec + this.musicStartSec + leadIn) * 1e6) / 1e6;
      // 0 拍目より前や、ほかの印とちょうど重なる所には動かさない（そのままの所に残す）
      if (beat > 1e-6 && !placed.some((p) => Math.abs(p.beat - beat) < 1e-6)) a.beat = beat;
      placed.push(a);
    }
    this.tempoTrackers = placed.sort((x, y) => x.beat - y.beat);
  }

  removeMusicVolume(beat) {
    this.musicVolumes = this.musicVolumes.filter((x) => Math.abs(x.beat - beat) >= 1e-6);
  }

  // トラック数（RHRE fresh は 5〜10。RHRE Web は v1.51.0 から 5〜100）。減らすときは、はみ出すブロックがあればできない
  setTrackCount(n) {
    // はみ出すブロックがあるときは、何も変えずに false（前は終わりのブロックの高さだけ先に変わっていた）
    if (this.entities.some((e) => e.type !== 'endEntity' && e.track + e.height > n)) return false;
    for (const e of this.entities) if (e.type === 'endEntity') { e.height = n; e.track = 0; }
    this.trackCount = n;
    return true;
  }
  // ブロックが入るのに要るトラックの数
  tracksNeeded() {
    let need = 1;
    for (const e of this.entities) if (e.type !== 'endEntity') need = Math.max(need, e.track + e.height);
    return need;
  }

  removeTempo(beat) {
    this.tempoTrackers = this.tempoTrackers.filter((x) => !(Math.abs(x.beat - beat) < 1e-6 && !x.isImmutable));
  }

  // 元に戻す用の写し
  snapshot() {
    return JSON.stringify({
      entities: this.entities.map((e) => ({ ...this.entToJSON(e), _uid: e.uid })),
      tempoTrackers: this.tempoTrackers,
      musicVolumes: this.musicVolumes,
      timeSignatures: this.timeSignatures,
      playbackStart: this.playbackStart,
      musicStartSec: this.musicStartSec,
      defaultTempo: this.defaultTempo,
      trackCount: this.trackCount,
    });
  }

  // みんなで編集：ブロック以外の値をまとめて出す・入れる（入れたあとは rebuild が要る）
  roomGlobals() {
    const g = {};
    for (const k of ROOM_GLOBALS) g[k] = this[k];
    return JSON.parse(JSON.stringify(g));
  }

  setRoomGlobals(g) {
    for (const k of ROOM_GLOBALS) if (g[k] !== undefined) this[k] = JSON.parse(JSON.stringify(g[k]));
    // トラックの数：はみ出すブロックがあれば足りる数まで増やし、終わりのブロックの高さも合わせる
    // （v1.26.2。前は「トラックの数」の画面の変更が部屋に届かず、人によって数が違うことがあった）
    this.trackCount = Math.max(1, Number(this.trackCount) || 5, this.tracksNeeded());
    for (const e of this.entities) if (e.type === 'endEntity') { e.height = this.trackCount; e.track = 0; }
  }

  restore(str) {
    const s = JSON.parse(str);
    this.entities = s.entities.map((e) => this.entFromJSON(e));
    this.tempoTrackers = s.tempoTrackers;
    this.musicVolumes = s.musicVolumes;
    if (s.timeSignatures) this.timeSignatures = s.timeSignatures;
    this.playbackStart = s.playbackStart;
    this.musicStartSec = s.musicStartSec;
    this.defaultTempo = s.defaultTempo;
    this.trackCount = s.trackCount;
    this.rebuild();
  }

  // ---------------------------------------------------------------- 保存（RHRE fresh の Remix.toJson と同じ形）

  toJSON(music) {
    const T = this.tempo;
    const out = { ...this.raw };
    out.version = this.raw.version || 'v4.0.1';
    out.databaseVersion = this.raw.databaseVersion ?? DEFAULT_DB_VERSION;
    out.databaseVersionCommit = this.raw.databaseVersionCommit || this.db.commit;
    out.wasDevBranch = !!this.raw.wasDevBranch;
    out.playbackStart = this.playbackStart;
    out.musicStartSec = this.musicStartSec;
    out.defaultTempo = this.defaultTempo;
    out.trackCount = this.trackCount;
    out.isAutosave = false;
    out.midiInstruments = this.raw.midiInstruments ?? 0;
    out.musicData = music ? { present: true, filename: music.filename, extension: music.extension } : { present: false };
    out.textures = this.raw.textures || [];
    const all = this.entities.map((e) => this.entToJSON(e));
    out.entities = [...all.filter((e) => !isDisplayJSON(e)), ...this.otherEntities];
    const displays = all.filter(isDisplayJSON);
    if (displays.length) out.rhreWebGameDisplays = displays; else delete out.rhreWebGameDisplays;
    out.trackers = {
      ...(this.raw.trackers || {}),
      tempos: {
        trackers: [...this.tempoTrackers].sort((a, b) => a.beat - b.beat).map((t) => ({
          beat: t.beat, seconds: T.b2s(t.beat), bpm: t.bpm, width: t.width,
          swingRatio: t.swingRatio, swingDivision: t.swingDivision, isImmutable: !!t.isImmutable,
          // RHRE Web だけが使う印（RHRE fresh は知らない項目なので読み飛ばす）
          ...(t.auto && t.songSec != null ? { rhreWebAuto: true, rhreWebSongSec: t.songSec } : {}),
        })),
      },
      musicVolumes: { trackers: this.musicVolumes.map((m) => ({ beat: m.beat, width: m.width, volume: m.volume })) },
    };
    out.timeSignatures = this.timeSignatures.map((t) => ({ beat: t.beat, divisions: t.perMeasure, beatUnit: t.unit, measure: this.measureAt(t.beat).measure }));
    return out;
  }

  // ---------------------------------------------------------------- 再生用

  // 使う可能性のあるすべての音（ランダム候補・イントロ・エンディングも含む）
  allSoundCues() {
    const out = new Map();
    for (const e of this.entities) for (const u of this.soundUrlsOf(e.o)) out.set(u, true);
    return out;
  }

  // 再生（または書き出し）ごとに作り直す。randomCue は毎回選び直す（RHRE と同じ）
  buildSoundEvents(rng = Math.random) {
    return this.buildSoundEventsOf(this.entities, rng);
  }
  // 決めたブロックだけの音（再生中に、みんなで編集でほかの人が変えたブロックの分だけ作り直すときにも使う）
  buildSoundEventsOf(ents, rng = Math.random) {
    const events = [];
    // ピッチベンド（ロッカー）：リミックス全体の、置いた順の並び（RHRE fresh は remix.entities の中で最初に見つかったものを使う）
    const benders = this.entities.filter((e) => e.type === 'pitchBenderEntity');
    for (const ent of ents) {
      if (!ent.o) continue;
      const leaves = [];
      this.model.expand(ent.o, ent.beat, ent.track, ent.width, ent.semitone, ent.volume / 100, rng, leaves, { stopAtEnd: ent.stopAtEnd });
      for (const lf of leaves) leafToEvents(lf, this.tempo, this.db, rng, ent, events, benders);
    }
    events.sort((a, b) => a.start - b.start);
    return events;
  }

  // ピッカーの試聴用：1つのデータモデルを一定テンポで鳴らすイベント
  previewEvents(o, bpm) {
    const tempo = new TempoMap([{ beat: 0, bpm }], bpm);
    const w = this.model.defaultWidth(o);
    const leaves = [];
    this.model.expand(o, 0, 0, w, 0, 1, Math.random, leaves);
    const events = [];
    for (const lf of leaves) leafToEvents(lf, tempo, this.db, Math.random, null, events);
    const shift = Math.min(0, ...events.map((e) => e.start));
    for (const e of events) { e.start -= shift; e.end -= shift; }
    return events.sort((a, b) => a.start - b.start);
  }

  // 保存したパターンの試聴（v1.20.0）：ブロックの JSON の並び（拍はパターンの中の位置）を、決まったテンポで鳴らす音にする
  previewEventsOfJSON(list, bpm) {
    const tempo = new TempoMap([{ beat: 0, bpm }], bpm);
    const leaves = [];
    for (const j of list) {
      const e = this.entFromJSON(j);
      const o = this.db.get(e.id);
      if (!o) continue;
      this.model.expand(o, e.beat, e.track, e.width, e.semitone, e.volume / 100, Math.random, leaves, { stopAtEnd: e.stopAtEnd });
    }
    const events = [];
    for (const lf of leaves) leafToEvents(lf, tempo, this.db, Math.random, null, events);
    const shift = Math.min(0, ...events.map((e) => e.start));
    for (const e of events) { e.start -= shift; e.end -= shift; }
    return events.sort((a, b) => a.start - b.start);
  }

  soundUrlsOf(o) {
    const urls = new Set();
    const visit = (x, seen = new Set()) => {
      if (!x || seen.has(x.id)) return;
      seen.add(x.id);
      if (x.type === 'cue') {
        urls.add(this.db.soundUrl(x));
        for (const s of [x.introSound, x.endingSound]) { const so = s && this.db.get(s); if (so?.type === 'cue') urls.add(this.db.soundUrl(so)); }
      } else if (isMulti(x)) for (const c of this.model.options(x)) visit(this.db.get(c.id), seen);
    };
    visit(o);
    return [...urls];
  }

  musicVolumeAutomation() {
    // RHRE の MusicVolumes.volumeAt と同じ形の折れ線（秒, 音量0〜）
    const pts = [];
    let prev = 100;
    for (const mv of this.musicVolumes) {
      const t0 = this.tempo.b2s(mv.beat);
      pts.push({ t: t0, v: prev / 100, ramp: false });
      if (mv.width > 0) pts.push({ t: this.tempo.b2s(mv.beat + mv.width), v: mv.volume / 100, ramp: true });
      else pts.push({ t: t0, v: mv.volume / 100, ramp: false });
      prev = mv.volume;
    }
    return pts;
  }

  musicVolumeAt(beat) {
    // RHRE: 直前（厳密に前）の音量変更点で決まる。幅があれば直線で変わる
    let cur = null, prevVol = 100;
    for (const mv of this.musicVolumes) {
      if (mv.beat < beat) { if (cur) prevVol = cur.volume; cur = mv; } else break;
    }
    if (!cur) return 1;
    if (cur.width > 0 && beat <= cur.beat + cur.width) return lerp(prevVol / 100, cur.volume / 100, (beat - cur.beat) / cur.width);
    return cur.volume / 100;
  }

  measureAt(beat) {
    // 拍 → 小節番号（1始まり）と小節内の拍。1 小節の長さは RHRE fresh と同じく「4÷下の数 × 上の数」拍（6/8 なら 3 拍）
    let measure = 1;
    const ts = this.timeSignatures;
    const lenOf = (t) => (4 / (t.unit || 4)) * t.perMeasure;
    for (let i = 0; i < ts.length; i++) {
      const cur = ts[i];
      const next = ts[i + 1];
      const len = lenOf(cur);
      if (next && beat >= next.beat) {
        measure += Math.ceil((next.beat - cur.beat) / len - 1e-9);
        continue;
      }
      const rel = beat - cur.beat;
      const m = Math.floor(rel / len + 1e-9);
      // 小節の始まりと終わり（途中で拍子が変わる小節は、そこで切れる）
      const start = cur.beat + m * len;
      const end = next ? Math.min(start + len, next.beat) : start + len;
      return { measure: measure + m, beatInMeasure: rel - m * len, perMeasure: cur.perMeasure, length: len, start, end };
    }
    return { measure: 1, beatInMeasure: beat, perMeasure: 4, length: 4, start: Math.floor(beat / 4) * 4, end: Math.floor(beat / 4) * 4 + 4 };
  }
}

// 開く: .rhref のバイト列から。ensureAll でデータベースの必要な分も読み込む
export async function loadRemix(arrayBuffer, { onStatus } = {}) {
  const { remix, music, extraFiles } = await openRemixFile(arrayBuffer);
  const r = await loadRemixJSON(remix, { onStatus });
  return { ...r, music, extraFiles };
}

export async function loadRemixJSON(json, { onStatus } = {}) {
  const ids = (json.entities || []).map((e) => e.datamodel).filter(Boolean);
  onStatus?.('データベースを読み込み中…', 0);
  const progress = (done, total, g) => onStatus?.(`ミニゲームの定義を読み込み中 ${done}/${total}（${g}）`, total ? done / total : 1);
  const commit = String(json.databaseVersionCommit || DEFAULT_DB_COMMIT).trim();
  if (OLD_DB[commit]) {
    const db = new SFXDatabase(DEFAULT_DB_COMMIT);
    const missing = await db.ensureAll(ids, progress);
    // カスタム効果音（custom_）が無いのはデータベースのせいではないので、数えない
    if (!missing.some((id) => !id.startsWith('custom_'))) {
      json.databaseVersionCommit = DEFAULT_DB_COMMIT;
      json.databaseVersion = DEFAULT_DB_VERSION;
      return { remix: new Remix(json, db), missing };
    }
  }
  const db = new SFXDatabase(commit);
  const missing = await db.ensureAll(ids, progress);
  return { remix: new Remix(json, db), missing };
}
