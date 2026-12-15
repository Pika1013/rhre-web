// タップで拍を合わせる（v1.29.0）。本人「自動検出でもテンポが合わない時、音楽を流しながらテンポに合わせてタップすることで
// 一拍ごとにテンポを配置する機能をつけよう。…後から途中から修正もできるようにしてくれると助かる。…簡単なレイアウトで。スマホとかにも最適化して」。
// 画面いっぱいのウィンドウ：上に ✕・名前・今の位置と拍・決定。真ん中に曲の波形（灰色）と音の立ち上がり（ピンクの棒）と拍の線（緑）。
// 真ん中の白い線が今の位置（再生中は曲が右から左へ流れる）。下に 再生・拡大縮小・元に戻す・選んだ拍を 0.01 秒ずらす・消す・クリック音・タップ。
// 拍は「曲のファイルの中の秒」（app.js の songSec と同じ）の並び。曲を流してタップすると、タップした所（最初のタップの少し前〜
// 最後のタップの少し後）の拍がタップに置き換わる。決定すると onApply(拍の並び) を呼ぶ（テンポの変更に直すのは app.js）。
// タップした時刻の測り方は、プレイアロングの判定（app.js の paTime）と同じ：AudioContext の時刻から出力の遅れと、
// 設定の「タイミング調整」（指はタッチ、キー・マウスはボタン）を引く。
import { t } from './i18n.js?v=92';
import { _internal as TI } from './tempo.js?v=5';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PF = 200; // 波形の細かさ（1 秒あたり）
const MIN_GAP = 0.12; // 前のタップからこれより短いタップは、二度押しとして数えない（500 BPM より速い）
const NUDGE = 0.01; // ◀ ▶ でずらす秒
const SPAN_MIN = 1.5, SPAN_MAX = 40; // 画面の幅に入る秒
const TAP_KEYS = new Set(['KeyJ', 'KeyF', 'KeyK', 'KeyD']);
const FFT_N = 512; // tempo.js の N（立ち上がりの 1 つの枠の長さ）

let cur = null;
export const tapBeatsState = () => cur; // 試すとき用

const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1];
};
// time 以上の最初の拍の番号
function lowerBound(arr, time) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < time) lo = m + 1; else hi = m; }
  return lo;
}
// time のあたりの拍の間隔（前後 3 つずつのふつうの値）
function localInterval(arr, time) {
  const i = lowerBound(arr, time);
  const d = [];
  for (let k = Math.max(1, i - 3); k <= Math.min(arr.length - 1, i + 3); k++) d.push(arr[k] - arr[k - 1]);
  const m = median(d);
  return m > 0.05 ? m : 0.5;
}
// タップを拍の並びに入れる：最初のタップの少し前〜最後のタップの少し後（拍の 0.7 個ぶん）にあった拍は外して、タップに置き換える
function mergeTaps(base, taps) {
  const a = taps[0], b = taps[taps.length - 1];
  let I;
  if (taps.length >= 2) {
    const d = [];
    for (let i = 1; i < taps.length; i++) d.push(taps[i] - taps[i - 1]);
    I = median(d);
  } else I = localInterval(base, a);
  const m = 0.7 * I;
  const out = base.filter((x) => x <= a - m || x >= b + m);
  for (const x of taps) out.push(x);
  return out.sort((x, y) => x - y);
}
// 拍の並びの最初の拍が、リミックスの何拍目になるか。開いたときの並び（orig、最初は firstBeat 拍目）と時刻で比べる
// （前に拍を足したら 1 つ前の拍、最初の拍を消したら次の拍。少しずらしただけなら同じ拍）
export function alignLabel(orig, firstBeat, beats) {
  if (!beats.length || !orig.length) return firstBeat;
  const I0 = orig.length > 1 ? orig[1] - orig[0] : 0.5;
  return firstBeat + Math.round((beats[0] - orig[0]) / I0);
}
const fmtClock = (s, dec = 2) => {
  const v = Math.max(0, s);
  const m = Math.floor(v / 60);
  const r = v - m * 60;
  return `${m}:${r.toFixed(dec).padStart(dec ? 3 + dec : 2, '0')}`;
};

export function openTapBeats({ engine, buf, beats, firstBeat = 0, startPos = 0, offsets, visualLag = () => 0, onApply }) {
  if (cur) cur.close();
  const modal = $('tbModal');
  const stage = $('tbStage');
  const cv = $('tbCanvas');
  const g = cv.getContext('2d');
  const dur = buf.duration;
  const ac = new AbortController();
  const on = (el, ev, fn, opt = {}) => el.addEventListener(ev, fn, { ...opt, signal: ac.signal });
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const st = {
    beats: beats.slice(), orig: beats.slice(), hist: [],
    pos: clamp(startPos, 0, dur), view: 0, span: window.innerWidth < 700 ? 5 : 8,
    play: null, session: null, peaks: null, onset: null,
    dirty: true, raf: 0, closed: false, drag: null, pointers: new Map(), pinch: null,
    hintTimer: 0, temp: '', nudgeIdx: -1, nudgeAt: 0, tapped: false, W: 0, H: 0,
    close: () => close(),
  };
  cur = st;

  // ---------------------------------------------------------------- 表示の下ごしらえ
  // 波形：1/200 秒ごとの大きさ（左右の大きい方）。大きい所（99%）を 1 にそろえる
  function computePeaks() {
    const n = Math.ceil(dur * PF) + 1;
    const out = new Float32Array(n);
    const per = buf.sampleRate / PF;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const a = Math.floor(i * per), b = Math.min(d.length, Math.floor((i + 1) * per));
        let m = out[i];
        for (let j = a; j < b; j += 3) { const v = d[j] < 0 ? -d[j] : d[j]; if (v > m) m = v; }
        out[i] = m;
      }
    }
    const top = [...out].sort((x, y) => x - y)[Math.floor(n * 0.99)] || 1;
    for (let i = 0; i < n; i++) out[i] = Math.min(1, out[i] / top);
    return out;
  }
  // 音の立ち上がり（テンポの自動検出と同じ計算）。0〜1 にそろえる
  function computeOnset() {
    const { x, fs, pad } = TI.monoDown(buf);
    const { env } = TI.onsetEnvelope(x, fs);
    const n = env.length;
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = Math.max(0, env[i]);
    const top = [...v].sort((a, b) => a - b)[Math.floor(n * 0.995)] || 1;
    for (let i = 0; i < n; i++) v[i] = Math.min(1, v[i] / top);
    // 枠の真ん中の時刻。立ち上がりの山は音の頭より 0.01 秒ほど前に出るので、その分だけ後ろへ（試しの曲で測った）
    return { v, fps: fs / TI.H, t0: FFT_N / 2 / fs - pad + 0.01 };
  }

  // ---------------------------------------------------------------- 再生
  const lat = (ctx) => (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  // 今聞こえている所（曲の中の秒）。visual：画面の遅れ（設定の映像の遅れ）も引く
  function playPos(visual) {
    const p = st.play;
    const ctx = engine.context;
    return p.startPos + (ctx.currentTime - p.ctxStart) - lat(ctx) - (visual ? visualLag() : 0);
  }
  function click(ctx, dest, when) {
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 1760;
    v.gain.setValueAtTime(0.0001, when);
    v.gain.exponentialRampToValueAtTime(0.22, when + 0.002);
    v.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
    o.connect(v);
    v.connect(dest);
    o.start(when);
    o.stop(when + 0.05);
  }
  // クリック音：拍の音を少し先まで予定に入れる（今回タップを始めたら、もう鳴らさない）
  function schedule() {
    const p = st.play;
    if (!p) return;
    const ctx = engine.context;
    const now = p.startPos + (ctx.currentTime - p.ctxStart);
    const until = now + 0.2;
    if ($('tbClick').checked && !st.session) {
      for (let i = lowerBound(st.beats, Math.max(p.nextClick, now - 0.005)); i < st.beats.length && st.beats[i] < until; i++) {
        click(ctx, p.out, p.ctxStart + (st.beats[i] - p.startPos));
      }
    }
    p.nextClick = until;
  }
  function play() {
    if (st.play || st.closed) return;
    engine.unlock();
    const ctx = engine.context;
    if (ctx.state === 'suspended') ctx.resume?.();
    if (st.pos >= dur - 0.05) st.pos = 0;
    const out = ctx.createGain();
    out.connect(engine.master || ctx.destination);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(out);
    const ctxStart = ctx.currentTime + 0.05;
    src.start(ctxStart, st.pos);
    st.play = { src, out, ctxStart, startPos: st.pos, nextClick: st.pos - 0.01, ticker: 0 };
    src.onended = () => { if (st.play?.src === src) stop(); };
    schedule();
    st.play.ticker = setInterval(schedule, 25);
    updateUi();
  }
  function stop() {
    const p = st.play;
    if (!p) return;
    st.pos = clamp(playPos(true), 0, dur);
    st.play = null;
    clearInterval(p.ticker);
    try { p.src.stop(); } catch (_) { /* 済み */ }
    setTimeout(() => { try { p.out.disconnect(); } catch (_) { /* 済み */ } }, 200);
    if (st.session) {
      st.session = null;
      hint(t('タップした所の拍を置き換えました。違っていたら「元に戻す」で戻せます。'), 6000);
    }
    st.dirty = true;
    updateUi();
  }

  // ---------------------------------------------------------------- タップ・拍の直し
  function tap(e) {
    const b = $('tbTap');
    b.classList.add('hit');
    setTimeout(() => b.classList.remove('hit'), 80);
    if (!st.play) { hint(t('▶ で曲を流してから、拍に合わせてタップしてください'), 2500); return; }
    const touch = e?.pointerType === 'touch';
    const off = (Number(touch ? offsets?.touch?.() : offsets?.button?.()) || 0) / 1000;
    const p = playPos(false) - off;
    if (p < 0 || p > dur) return;
    if (!st.session) {
      st.session = { base: st.beats.slice(), taps: [] };
      st.hist.push(st.session.base);
    }
    const taps = st.session.taps;
    if (taps.length && p - taps[taps.length - 1] < MIN_GAP) return;
    taps.push(p);
    st.beats = mergeTaps(st.session.base, taps);
    st.tapped = true;
    st.dirty = true;
    updateUi();
  }
  // 真ん中の線のすぐ近くの拍（止まっているときだけ）
  function selIndex() {
    if (st.play || !st.beats.length) return -1;
    const pps = st.W / st.span;
    const i = lowerBound(st.beats, st.pos);
    let best = -1, bd = Infinity;
    for (const k of [i - 1, i]) {
      if (k < 0 || k >= st.beats.length) continue;
      const d = Math.abs(st.beats[k] - st.pos);
      if (d < bd) { bd = d; best = k; }
    }
    return best >= 0 && (bd < 0.015 || bd * pps <= 8) ? best : -1;
  }
  function step(dir) {
    if (st.play || !st.beats.length) return;
    const i = dir > 0 ? lowerBound(st.beats, st.pos + 1e-4) : lowerBound(st.beats, st.pos - 1e-4) - 1;
    if (i < 0 || i >= st.beats.length) return;
    st.pos = st.beats[i];
    st.dirty = true;
    updateUi();
  }
  function nudge(d) {
    const i = selIndex();
    if (i < 0) return;
    const now = performance.now();
    // 同じ拍を続けてずらしたときは、元に戻すは 1 回ぶん
    if (!(st.nudgeIdx === i && now - st.nudgeAt < 2000)) st.hist.push(st.beats.slice());
    st.nudgeIdx = i;
    st.nudgeAt = now;
    const a = st.beats;
    const lo = i > 0 ? a[i - 1] + 0.03 : 0;
    const hi = i < a.length - 1 ? a[i + 1] - 0.03 : dur;
    const v = clamp(Math.round((a[i] + d) * 1000) / 1000, lo, hi);
    st.beats = a.slice();
    st.beats[i] = v;
    st.pos = v;
    st.dirty = true;
    updateUi();
  }
  function del() {
    const i = selIndex();
    if (i < 0) return;
    st.hist.push(st.beats.slice());
    st.beats = st.beats.filter((_, k) => k !== i);
    st.nudgeIdx = -1;
    hint(t('拍を消しました'), 2000);
    st.tapped = true;
    st.dirty = true;
    updateUi();
  }
  function undo() {
    if (st.play || !st.hist.length) return;
    st.beats = st.hist.pop();
    st.nudgeIdx = -1;
    st.dirty = true;
    updateUi();
  }
  const changed = () => st.beats.length !== st.orig.length || st.beats.some((x, i) => Math.abs(x - st.orig[i]) > 1e-6);
  function apply() {
    if (st.play) stop();
    if (!changed()) { close(); return; }
    if (st.beats.length < 2) { hint(t('拍が 2 つ以上ないと決められません'), 3000); return; }
    if (onApply?.(st.beats.slice()) === false) return;
    close();
  }
  function askClose() {
    if (!changed()) { close(); return; }
    if (st.play) stop();
    $('tbAsk').hidden = false;
  }

  // ---------------------------------------------------------------- 表示
  // 下の方に出す文。hint は少しの間だけ出す文で、そのあとは今の様子に合った文に戻る
  const intro = () => (coarse
    ? t('▶ で曲を流して、拍に合わせて「タップ」を押してください。タップした所の拍が置き換わります。')
    : t('▶ で曲を流して、拍に合わせて「タップ」を押してください（J・F キーでも押せます）。タップした所の拍が置き換わります。'));
  function baseHint() {
    if (st.play) return st.session ? '' : intro();
    if (!st.tapped) return intro();
    return t('線をタップすると、その拍を選んで ◀ ▶ で動かせます。左右にドラッグで曲を動かせます。');
  }
  function hint(text, ms = 3000) {
    clearTimeout(st.hintTimer);
    st.temp = text;
    st.hintTimer = setTimeout(() => { st.temp = ''; st.dirty = true; }, ms);
    st.dirty = true;
  }
  function updateUi() {
    const playing = !!st.play;
    const h = st.temp || baseHint();
    if ($('tbHint').textContent !== h) $('tbHint').textContent = h;
    if (!st.seeking) $('tbSeek').value = String(Math.round((clamp(st.view, 0, dur) / dur) * 1000));
    $('tbPlay').textContent = playing ? t('■ 止める') : t('▶ 再生');
    $('tbPlay').classList.toggle('on', playing);
    const sel = selIndex();
    $('tbUndo').disabled = playing || !st.hist.length;
    for (const id of ['tbLeft', 'tbRight', 'tbDel']) $(id).disabled = sel < 0;
    const a = st.beats;
    const time = fmtClock(playing ? Math.max(0, st.view) : st.pos);
    if (sel >= 0) {
      const iv = sel < a.length - 1 ? a[sel + 1] - a[sel] : sel > 0 ? a[sel] - a[sel - 1] : 0;
      const b = alignLabel(st.orig, firstBeat, a) + sel;
      $('tbInfo').textContent = t('{time}・{b} 拍目・{bpm} BPM', { time, b, bpm: iv > 0 ? (60 / iv).toFixed(1) : '--' });
    } else {
      $('tbInfo').textContent = t('{time}・拍 {n} 個', { time, n: a.length });
    }
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    st.W = Math.max(1, Math.round(r.width));
    st.H = Math.max(1, Math.round(r.height));
    cv.width = Math.round(st.W * dpr);
    cv.height = Math.round(st.H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.dirty = true;
  }
  function draw() {
    const { W, H } = st;
    const pps = W / st.span;
    const c = st.view;
    const xOf = (s) => W / 2 + (s - c) * pps;
    const tAt = (x) => c + (x - W / 2) / pps;
    const RUL = 20;
    const top = RUL + 2, bot = H - 2, mid = (top + bot) / 2, hh = (bot - top) / 2;
    g.fillStyle = '#1b1b21';
    g.fillRect(0, 0, W, H);
    // 曲の外は暗く
    g.fillStyle = '#0e0e12';
    if (xOf(0) > 0) g.fillRect(0, 0, Math.min(W, xOf(0)), H);
    if (xOf(dur) < W) g.fillRect(Math.max(0, xOf(dur)), 0, W, H);
    // 今回タップしている所
    const ses = st.session;
    if (ses && ses.taps.length) {
      const x0 = xOf(ses.taps[0]) - 3, x1 = xOf(ses.taps[ses.taps.length - 1]) + 3;
      g.fillStyle = 'rgba(255, 111, 165, 0.12)';
      g.fillRect(x0, top, x1 - x0, bot - top);
    }
    // 波形（灰色）
    if (st.peaks) {
      const P = st.peaks;
      g.fillStyle = 'rgba(205, 205, 220, 0.30)';
      for (let x = 0; x < W; x++) {
        const a = tAt(x), b = tAt(x + 1);
        if (b < 0 || a > dur) continue;
        const i0 = Math.max(0, Math.floor(a * PF)), i1 = Math.min(P.length - 1, Math.ceil(b * PF));
        let m = 0;
        for (let i = i0; i <= i1; i++) if (P[i] > m) m = P[i];
        const h = Math.max(0.5, m * hh * 0.92);
        g.fillRect(x, mid - h, 1, h * 2);
      }
    }
    // 音の立ち上がり（ピンクの棒、下から）
    if (st.onset) {
      const { v, fps, t0 } = st.onset;
      g.fillStyle = 'rgba(236, 72, 140, 0.85)';
      for (let x = 0; x < W; x++) {
        const a = tAt(x), b = tAt(x + 1);
        if (b < 0 || a > dur) continue;
        const i0 = Math.max(0, Math.floor((a - t0) * fps)), i1 = Math.min(v.length - 1, Math.ceil((b - t0) * fps));
        let m = 0;
        for (let i = i0; i <= i1; i++) if (v[i] > m) m = v[i];
        if (m < 0.04) continue;
        const h = m * (bot - top) * 0.55;
        g.fillRect(x, bot - h, 1, h);
      }
    }
    // 目盛り（秒）
    g.fillStyle = '#121216';
    g.fillRect(0, 0, W, RUL);
    const stepS = pps >= 60 ? 1 : pps >= 24 ? 2 : pps >= 10 ? 5 : 10;
    g.font = `600 11px ${getComputedStyle(document.body).fontFamily}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    for (let s = Math.max(0, Math.floor(tAt(0) / stepS) * stepS); s <= Math.min(dur, tAt(W)); s += stepS) {
      const x = Math.round(xOf(s)) + 0.5;
      g.fillStyle = '#5a5a66';
      g.fillRect(x - 0.5, RUL - 6, 1, 6);
      g.fillStyle = '#9a9aa8';
      g.fillText(fmtClock(s, 0), x + 3, RUL / 2);
    }
    // 拍の線と、拍と拍の間の BPM（まわりのふつうの BPM より 7% 以上ちがう所は赤）
    const a = st.beats;
    const sel = selIndex();
    const taps = ses ? ses.taps : null;
    const i0 = Math.max(0, lowerBound(a, tAt(0)) - 1), i1 = Math.min(a.length - 1, lowerBound(a, tAt(W)) + 1);
    g.textAlign = 'center';
    g.font = `700 11px ${getComputedStyle(document.body).fontFamily}`;
    for (let i = i0; i <= i1; i++) {
      if (i < a.length - 1) {
        const gap = (a[i + 1] - a[i]) * pps;
        if (gap > 34) {
          const iv = a[i + 1] - a[i];
          const near = [];
          for (let k = Math.max(1, i - 3); k <= Math.min(a.length - 1, i + 4); k++) if (k !== i + 1) near.push(a[k] - a[k - 1]);
          const md = median(near);
          const odd = md > 0 && Math.abs(iv / md - 1) > 0.07;
          g.fillStyle = odd ? '#ff6b6b' : '#8fd3b0';
          g.fillText((60 / iv).toFixed(gap > 50 ? 1 : 0), xOf(a[i]) + gap / 2, top + 10);
        }
      }
    }
    for (let i = i0; i <= i1; i++) {
      const x = Math.round(xOf(a[i]));
      const isTap = taps && a[i] >= taps[0] - 1e-9 && a[i] <= taps[taps.length - 1] + 1e-9;
      if (i === sel) { g.fillStyle = '#ffd23f'; g.fillRect(x - 1.5, top, 3, bot - top); continue; }
      g.fillStyle = isTap ? '#ff7ab0' : '#46d68c';
      g.fillRect(x - 0.75, top + 16, 1.5, bot - top - 16);
    }
    // 今の位置（真ん中の白い線。拍を選んでいるときは黄色の太い線）
    const cx = Math.round(W / 2);
    g.fillStyle = sel >= 0 ? '#ffd23f' : '#ffffff';
    g.fillRect(cx - (sel >= 0 ? 1.5 : 1), RUL, sel >= 0 ? 3 : 2, H - RUL);
    g.beginPath();
    g.moveTo(cx - 6, RUL);
    g.lineTo(cx + 6, RUL);
    g.lineTo(cx, RUL + 8);
    g.closePath();
    g.fill();
  }
  function frame() {
    if (st.closed) return;
    st.raf = requestAnimationFrame(frame);
    if (st.play) {
      st.view = clamp(playPos(true), -2, dur + 2);
      st.dirty = true;
    } else if (st.view !== st.pos) {
      st.view = st.pos;
      st.dirty = true;
    }
    if (!st.dirty) return;
    st.dirty = false;
    draw();
    updateUi();
  }

  // ---------------------------------------------------------------- 操作
  // 止まっているとき：横にドラッグで動かす、タップでその所へ（近くに拍があればその拍を選ぶ）、2 本指・Ctrl＋ホイールで拡大・縮小
  on(cv, 'pointerdown', (e) => {
    if (st.play) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 未対応 */ }
    st.pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (st.pointers.size === 2) {
      const [p1, p2] = [...st.pointers.values()];
      st.pinch = { d0: Math.abs(p1.x - p2.x) || 1, span0: st.span };
      st.drag = null;
    } else if (st.pointers.size === 1) {
      st.drag = { x0: e.offsetX, pos0: st.pos, moved: false };
    }
  });
  on(cv, 'pointermove', (e) => {
    const p = st.pointers.get(e.pointerId);
    if (!p) return;
    p.x = e.offsetX; p.y = e.offsetY;
    if (st.pinch && st.pointers.size >= 2) {
      const [p1, p2] = [...st.pointers.values()];
      st.span = clamp(st.pinch.span0 * (st.pinch.d0 / (Math.abs(p1.x - p2.x) || 1)), SPAN_MIN, SPAN_MAX);
      st.dirty = true;
      return;
    }
    const d = st.drag;
    if (!d) return;
    const dx = e.offsetX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) d.moved = true;
    if (!d.moved) return;
    st.pos = clamp(d.pos0 - dx / (st.W / st.span), 0, dur);
    st.dirty = true;
  });
  const up = (e) => {
    if (!st.pointers.has(e.pointerId)) return;
    st.pointers.delete(e.pointerId);
    if (st.pinch) { if (st.pointers.size < 2) st.pinch = null; st.drag = null; return; }
    const d = st.drag;
    st.drag = null;
    if (!d || d.moved || e.type === 'pointercancel' || st.play) return;
    const pps = st.W / st.span;
    const time = st.view + (e.offsetX - st.W / 2) / pps;
    const a = st.beats;
    const i = lowerBound(a, time);
    let best = -1, bd = Infinity;
    for (const k of [i - 1, i]) if (k >= 0 && k < a.length && Math.abs(a[k] - time) < bd) { bd = Math.abs(a[k] - time); best = k; }
    st.pos = best >= 0 && bd * pps <= 14 ? a[best] : clamp(time, 0, dur);
    st.dirty = true;
  };
  on(cv, 'pointerup', up);
  on(cv, 'pointercancel', up);
  on(cv, 'wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      st.span = clamp(st.span * Math.exp(e.deltaY * 0.01), SPAN_MIN, SPAN_MAX);
    } else if (!st.play) {
      const amt = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      st.pos = clamp(st.pos + amt / (st.W / st.span), 0, dur);
    }
    st.dirty = true;
  }, { passive: false });
  // 曲の中の位置のつまみ（再生中に動かしたら、そこから流し直す）
  on($('tbSeek'), 'input', () => {
    if (!st.seeking) { st.seeking = true; st.seekResume = !!st.play; if (st.play) stop(); }
    st.pos = (Number($('tbSeek').value) / 1000) * dur;
    st.dirty = true;
  });
  on($('tbSeek'), 'change', () => {
    st.seeking = false;
    if (st.seekResume) { st.seekResume = false; play(); }
  });
  on($('tbTap'), 'pointerdown', (e) => { e.preventDefault(); tap(e); });
  on($('tbTap'), 'click', (e) => { if (e.detail === 0) tap(null); }); // キーボードで押したとき
  on($('tbPlay'), 'click', () => (st.play ? stop() : play()));
  on($('tbZoomIn'), 'click', () => { st.span = clamp(st.span / 1.5, SPAN_MIN, SPAN_MAX); st.dirty = true; });
  on($('tbZoomOut'), 'click', () => { st.span = clamp(st.span * 1.5, SPAN_MIN, SPAN_MAX); st.dirty = true; });
  on($('tbUndo'), 'click', undo);
  on($('tbLeft'), 'click', () => nudge(-NUDGE));
  on($('tbRight'), 'click', () => nudge(NUDGE));
  on($('tbDel'), 'click', del);
  on($('tbOk'), 'click', apply);
  on($('tbX'), 'click', askClose);
  on($('tbAskYes'), 'click', () => close());
  on($('tbAskNo'), 'click', () => { $('tbAsk').hidden = true; });
  // キー：スペース＝再生・止める、J・F・K・D＝タップ、←→＝前・次の拍、Shift＋←→＝選んだ拍を 0.01 秒ずらす、
  // Delete＝選んだ拍を消す、Ctrl（⌘）＋Z＝元に戻す、Esc＝閉じる。アプリのほかのキーの操作には渡さない
  on(window, 'keydown', (e) => {
    if (st.closed) return;
    e.stopPropagation();
    if (!$('tbAsk').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); $('tbAsk').hidden = true; }
      return;
    }
    const k = e.code;
    const mod = e.ctrlKey || e.metaKey;
    let used = true;
    if (k === 'Space') { if (!e.repeat) (st.play ? stop() : play()); }
    else if (TAP_KEYS.has(k) && !mod) { if (!e.repeat) tap(null); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { const dir = k === 'ArrowRight' ? 1 : -1; if (e.shiftKey) nudge(dir * NUDGE); else step(dir); }
    else if (k === 'Delete' || k === 'Backspace') del();
    else if (mod && k === 'KeyZ') undo();
    else if (k === 'Escape') askClose();
    else used = false;
    if (used) e.preventDefault();
  }, { capture: true });
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  function close() {
    if (st.closed) return;
    if (st.play) { const p = st.play; st.play = null; clearInterval(p.ticker); try { p.src.stop(); } catch (_) { /* 済み */ } }
    st.closed = true;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.hintTimer);
    ac.abort();
    ro.disconnect();
    modal.hidden = true;
    $('tbAsk').hidden = true;
    engine.stopKeepAlive?.();
    if (cur === st) cur = null;
  }

  // ---------------------------------------------------------------- 開く
  $('tbAsk').hidden = true;
  modal.hidden = false;
  resize();
  st.view = st.pos;
  updateUi();
  st.raf = requestAnimationFrame(frame);
  // 波形はすぐ、立ち上がりは少しあとで（長い曲では少し時間がかかる）
  setTimeout(() => {
    if (st.closed) return;
    st.peaks = computePeaks();
    st.dirty = true;
    setTimeout(() => {
      if (st.closed) return;
      try { st.onset = computeOnset(); } catch (_) { /* 波形だけで続ける */ }
      st.dirty = true;
    }, 30);
  }, 0);
  return st;
}
