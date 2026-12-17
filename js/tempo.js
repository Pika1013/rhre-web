// 曲のテンポと拍の位置を自動で見つける（v1.37.0 で作り直し）。
//  1. 音の立ち上がりの強さ（オンセット）を、約 6 ミリ秒ごとに出す（対数の周波数の帯ごとの増え方）
//  2. 立ち上がりのくり返しの間隔から、場所ごとのテンポを見つける
//  3. そのテンポに沿って拍を 1 つずつ探す（動的計画法）
//  4. 拍の並びを「テンポが一定の所」に分け、それぞれの所で、拍の線が曲の立ち上がりにいちばん重なる
//     テンポと位置を細かく探す（打ち込みの曲は拍がぴったり等間隔なので、曲全体でそろえると 0.01 BPM の細かさで合う）。
//     同じテンポの所（拍探しが裏拍に移っただけ）・拍がはっきりしない前奏や間奏は、となりの線を延ばしてつなぐ
//  5. 小節の頭（音色・和音の変わり目）を探し、音楽の開始位置を、曲の拍がリミックスの拍に乗るように決める
// 試し方：本人の Mac の Heaven Studio のレベル・.rhref（正しいテンポつき）で、拍の線が最後まで曲に合うかを数える（v1.37.0 で 50% → 74%）
// ブラウザの部品は使わないので、Node でも試せる（AudioBuffer と同じ形 { sampleRate, length, numberOfChannels, getChannelData } を受け取る）

const FS = 22050; // ここまで下げてから調べる
const N = 1024; // FFT の長さ
const H = 128; // 区切りの間隔（約 172 コマ／秒）
const BPM_MIN = 50, BPM_MAX = 240;
const PAD_SEC = 0.5; // 頭に足す無音（曲が 0 秒ちょうどから鳴っても、最初の立ち上がりが取れるように）

// ---------------------------------------------------------------- 下ごしらえ

// モノラルにして、ちょうど 22050Hz にする（端末の音の細かさ 44100・48000Hz などで結果が変わらないように）。
// 整数分の 1 に下げる所は平均で、半端な所は直線でつなぐ。大きさは最大が 1 になるようにそろえる
function monoDown(buf) {
  const sr = buf.sampleRate;
  const d = Math.max(1, Math.floor(sr / FS + 1e-9));
  const fs1 = sr / d;
  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
  const n1 = Math.floor(buf.length / d);
  const y = new Float32Array(n1);
  const k = 1 / (d * chans.length);
  for (let i = 0; i < n1; i++) {
    let s = 0;
    const o = i * d;
    for (const ch of chans) for (let j = 0; j < d; j++) s += ch[o + j];
    y[i] = s * k;
  }
  const same = Math.abs(fs1 / FS - 1) < 1e-6;
  const n = same ? n1 : Math.floor((n1 * FS) / fs1);
  const pad = Math.round(PAD_SEC * FS);
  const out = new Float32Array(n + pad + N);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    let v;
    if (same) v = y[i];
    else {
      const x = (i * fs1) / FS, j = Math.floor(x), w = x - j;
      v = j + 1 < n1 ? y[j] * (1 - w) + y[j + 1] * w : y[Math.min(j, n1 - 1)];
    }
    out[pad + i] = v;
    if (v > peak) peak = v; else if (-v > peak) peak = -v;
  }
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i] /= peak;
  return { x: out, fs: FS, pad: pad / FS };
}

// 実数の FFT を 2 つ同時に（1 つ目を実部、2 つ目を虚部に入れて 1 回の複素 FFT で）。大きさだけ返す
function makeFft2(n) {
  const levels = Math.log2(n);
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < levels; b++) r |= ((i >> b) & 1) << (levels - 1 - b);
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = Math.sin((2 * Math.PI * i) / n); }
  const re = new Float64Array(n), im = new Float64Array(n);
  return (inA, inB, magA, magB) => {
    for (let i = 0; i < n; i++) { re[rev[i]] = inA[i]; im[rev[i]] = inB[i]; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const c = cos[k], s = sin[k];
          const tr = re[b] * c + im[b] * s;
          const ti = -re[b] * s + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    for (let k = 0; k <= n / 2; k++) {
      const j = (n - k) % n;
      const ar = re[k] + re[j], ai = im[k] - im[j]; // 2·A[k]
      const br = im[k] + im[j], bi = re[j] - re[k]; // 2·B[k]
      magA[k] = 0.5 * Math.sqrt(ar * ar + ai * ai);
      magB[k] = 0.5 * Math.sqrt(br * br + bi * bi);
    }
  };
}

// 立ち上がりの強さ。周波数を対数で 1 オクターブ 6 つの帯に分け、帯ごとに対数で縮めて、2 コマ前（約 12 ミリ秒）より増えた分を足す
// （となりの帯の大きい方とくらべるので、ビブラートのような音の高さのゆれは拾いにくい）。
// all：全部の帯、low：低い音（160Hz まで、バスドラム）。あわせて、12 の帯の大きさ（小節の頭を探すのに使う）も返す
const NB = 12;
const LOW_HZ = 160;
function onsetEnvelope(x, fs) {
  const frames = Math.max(0, Math.floor((x.length - N) / H) + 1);
  const win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  // 帯（30Hz〜11kHz、1 オクターブ 6 つ）。中に FFT の点が無い帯は詰める
  const bandOf = new Int32Array(N / 2 + 1).fill(-1);
  const lowBand = [];
  let nb = 0, lastKey = null;
  for (let k = 1; k <= N / 2; k++) {
    const f = (k * fs) / N;
    if (f < 30 || f > 11000) continue;
    const key = Math.floor(6 * Math.log2(f / 30));
    if (key !== lastKey) { lastKey = key; nb++; lowBand.push(f <= LOW_HZ); }
    bandOf[k] = nb - 1;
  }
  // 小節の頭用の 12 の帯（40Hz〜半分の速さ）
  const edges = [];
  for (let b = 0; b <= NB; b++) edges.push(Math.max(1, Math.round(((40 * Math.pow((Math.min(fs / 2, 11025)) / 40, b / NB)) * N) / fs)));
  const fft2 = makeFft2(N);
  const bufA = new Float64Array(N), bufB = new Float64Array(N);
  const magA = new Float64Array(N / 2 + 1), magB = new Float64Array(N / 2 + 1);
  const L = [new Float64Array(nb), new Float64Array(nb), new Float64Array(nb)]; // 今・1 つ前・2 つ前
  const all = new Float32Array(frames), low = new Float32Array(frames);
  const bands = new Float32Array(frames * NB);
  // 音の高さ（12 の音名）ごとの大きさ（和音が変わる所＝小節の頭を探すのに使う）。65Hz〜2kHz
  const chroma = new Float32Array(frames * 12);
  const pcOf = new Int32Array(N / 2 + 1).fill(-1);
  for (let k = 1; k <= N / 2; k++) { const f = (k * fs) / N; if (f >= 65 && f <= 2000) pcOf[k] = ((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12; }
  const e = new Float64Array(nb);
  const one = (f, mag) => {
    e.fill(0);
    for (let k = 1; k <= N / 2; k++) if (bandOf[k] >= 0) e[bandOf[k]] += mag[k];
    const cur = L[f % 3];
    for (let b = 0; b < nb; b++) cur[b] = Math.log1p(e[b]);
    if (f >= 2) {
      const pr = L[(f - 2) % 3];
      let s = 0, sl = 0;
      for (let b = 0; b < nb; b++) {
        const ref = Math.max(pr[b], b > 0 ? pr[b - 1] : 0, b + 1 < nb ? pr[b + 1] : 0);
        const d = cur[b] - ref;
        if (d > 0) s += d;
        if (lowBand[b]) { const dl = cur[b] - pr[b]; if (dl > 0) sl += dl; }
      }
      all[f] = s; low[f] = sl;
    }
    for (let b = 0; b < NB; b++) {
      let s = 0;
      const a = edges[b], z = Math.max(edges[b] + 1, edges[b + 1]);
      for (let k = a; k < z && k <= N / 2; k++) s += mag[k];
      bands[f * NB + b] = Math.log1p((10 * s) / (z - a));
    }
    for (let k = 1; k <= N / 2; k++) if (pcOf[k] >= 0) chroma[f * 12 + pcOf[k]] += mag[k];
  };
  for (let f = 0; f < frames; f += 2) {
    const oA = f * H, oB = (f + 1) * H, hasB = f + 1 < frames;
    for (let i = 0; i < N; i++) { bufA[i] = x[oA + i] * win[i]; bufB[i] = hasB ? x[oB + i] * win[i] : 0; }
    fft2(bufA, bufB, magA, magB);
    one(f, magA);
    if (hasB) one(f + 1, magB);
  }
  const fps = fs / H;
  return { all: normalize(all, fps), low: normalize(low, fps), bands, chroma };
}
// 0.2 秒の移動平均を引いて、0 より下は 0 に。ばらつきを 1 にそろえる
function normalize(env, fps) {
  const n = env.length;
  const r = Math.max(1, Math.round(0.1 * fps));
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + env[i];
  const out = new Float32Array(n);
  let sum = 0, sq = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - r), b = Math.min(n, i + r + 1);
    const v = Math.max(0, env[i] - (pre[b] - pre[a]) / (b - a));
    out[i] = v; sum += v; sq += v * v;
  }
  const mean = sum / Math.max(1, n), sd = Math.sqrt(Math.max(1e-12, sq / Math.max(1, n) - mean * mean));
  for (let i = 0; i < n; i++) out[i] /= sd;
  return out;
}
// 小さくぼかす（ガウス、標準偏差 s コマ）
function blur(o, s) {
  const R = Math.ceil(3 * s);
  const w = [];
  for (let k = -R; k <= R; k++) w.push(Math.exp(-0.5 * (k / s) ** 2));
  const out = new Float32Array(o.length);
  for (let i = 0; i < o.length; i++) {
    let v = 0;
    for (let k = -R; k <= R; k++) { const j = i + k; if (j >= 0 && j < o.length) v += o[j] * w[k + R]; }
    out[i] = v;
  }
  return out;
}
// 2 コマずつまとめる（大きい方）
function pool2(o) {
  const out = new Float32Array(o.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = Math.max(o[2 * i], o[2 * i + 1]);
  return out;
}

// ---------------------------------------------------------------- テンポの候補（場所ごと）

function autocorr(o, a, b, Lmax) {
  const r = new Float64Array(Lmax + 2);
  for (let L = 0; L <= Lmax + 1; L++) {
    let s = 0;
    const end = b - L;
    for (let t = a; t < end; t++) s += o[t] * o[t + L];
    r[L] = end > a ? s / (end - a) : 0;
  }
  return r;
}
const at = (r, L) => {
  if (L < 0 || L >= r.length - 1) return 0;
  const i = Math.floor(L), f = L - i;
  return r[i] * (1 - f) + r[i + 1] * f;
};
// テンポ B の点数：その間隔と 2・3・4 倍の間隔でくり返しているほど高い
function tempoScore(r, fps, B) {
  const L = (60 * fps) / B;
  return at(r, L) + 0.5 * at(r, 2 * L) + 0.33 * at(r, 3 * L) + 0.25 * at(r, 4 * L);
}
// 拍の数え方（倍・半分）を決めるときの好み。リズム天国のリミックスのテンポ（多くは 100〜200）の真ん中あたり
const prior = (B) => Math.exp(-0.5 * (Math.log2(B / 140) / 1.5) ** 2);

const GRID = [];
for (let B = BPM_MIN; B <= BPM_MAX + 1e-9; B += 0.25) GRID.push(B);

function tempogram(o, fps) {
  const W = Math.round(8 * fps), hop = Math.round(1 * fps);
  const Lmax = Math.ceil(((60 * fps) / BPM_MIN) * 4) + 2;
  const wins = [];
  for (let a = 0; a + Math.min(W, o.length) <= o.length; a += hop) {
    const b = Math.min(o.length, a + W);
    let energy = 0;
    for (let t = a; t < b; t++) energy += o[t];
    const r = autocorr(o, a, b, Math.min(Lmax, b - a - 2));
    const r0 = r[0] || 1;
    const scores = GRID.map((B) => tempoScore(r, fps, B) / r0);
    wins.push({ center: (a + b) / 2, energy: energy / (b - a), scores });
    if (b === o.length) break;
  }
  return wins;
}

function pickGlobal(wins) {
  const maxE = Math.max(1e-9, ...wins.map((w) => w.energy));
  const sum = new Float64Array(GRID.length);
  for (const w of wins) {
    if (w.energy < maxE * 0.1) continue;
    w.scores.forEach((s, i) => { sum[i] += s; });
  }
  let best = 0;
  for (let i = 1; i < GRID.length; i++) if (sum[i] * prior(GRID[i]) > sum[best] * prior(GRID[best])) best = i;
  return GRID[best];
}

// 場所ごとのテンポ：8 秒ごとの点数から、なめらかにつながる道筋を選ぶ（ビタビ）
function localTempos(wins, global) {
  const step = 2;
  const idx = [];
  for (let i = 0; i < GRID.length; i += step) idx.push(i);
  const S = idx.length;
  const lg = idx.map((i) => Math.log2(GRID[i]));
  const JUMP = 2.0;
  const em = (w) => idx.map((i, k) => Math.log(Math.max(1e-3, w.scores[i])) + Math.log(prior(GRID[i])) * 0.5 - 0.3 * Math.abs(lg[k] - Math.log2(global)));
  let score = em(wins[0]);
  const back = [];
  for (let t = 1; t < wins.length; t++) {
    const e = em(wins[t]);
    const next = new Float64Array(S), arg = new Int32Array(S);
    for (let k = 0; k < S; k++) {
      let best = -Infinity, bi = 0;
      for (let j = 0; j < S; j++) {
        const v = score[j] - JUMP * Math.abs(lg[k] - lg[j]);
        if (v > best) { best = v; bi = j; }
      }
      next[k] = best + e[k];
      arg[k] = bi;
    }
    back.push(arg);
    score = next;
  }
  let k = 0;
  for (let j = 1; j < S; j++) if (score[j] > score[k]) k = j;
  const path = new Array(wins.length);
  for (let t = wins.length - 1; t >= 0; t--) { path[t] = k; if (t > 0) k = back[t - 1][k]; }
  return wins.map((w, t) => ({ center: w.center, bpm: GRID[idx[path[t]]] }));
}

// ---------------------------------------------------------------- 拍を探す（Ellis の動的計画法）

function trackBeats(o, fps, locals, global, scale = 1) {
  const n = o.length;
  if (!n) return [];
  const period = new Float64Array(n);
  let j = 0;
  for (let t = 0; t < n; t++) {
    const tc = t / scale; // locals の center は tempogram のコマ（scale 分の 1）
    while (j + 1 < locals.length && locals[j + 1].center <= tc) j++;
    let B = locals.length ? locals[j].bpm : global;
    if (j + 1 < locals.length && locals[j].center <= tc) {
      const a = locals[j], b = locals[j + 1];
      const f = (tc - a.center) / Math.max(1, b.center - a.center);
      B = a.bpm + (b.bpm - a.bpm) * Math.min(1, Math.max(0, f));
    }
    period[t] = (60 * fps) / B;
  }
  const alpha = 100;
  const C = new Float64Array(n), back = new Int32Array(n).fill(-1);
  for (let t = 0; t < n; t++) {
    const P = period[t];
    const lo = Math.max(0, Math.floor(t - 2 * P)), hi = Math.floor(t - P / 2);
    let best = 0, arg = -1;
    for (let u = lo; u <= hi; u++) {
      const lr = Math.log((t - u) / P);
      const v = C[u] - alpha * lr * lr;
      if (arg < 0 || v > best) { best = v; arg = u; }
    }
    C[t] = o[t] + (arg >= 0 ? Math.max(0, best) : 0);
    back[t] = arg >= 0 && best > 0 ? arg : -1;
  }
  const P = period[n - 1];
  let end = n - 1;
  for (let t = Math.max(0, Math.floor(n - P)); t < n; t++) if (C[t] > C[end]) end = t;
  const beats = [];
  for (let t = end; t >= 0; t = back[t]) { beats.push(t); if (back[t] < 0) break; }
  return beats.reverse();
}

// ---------------------------------------------------------------- 直線あわせ

function fitLine(times, a, b) {
  const n = b - a + 1;
  if (n < 2) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = a; i <= b; i++) { const x = i - a, y = times[i]; sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const icpt = (sy - slope * sx) / n;
  return { slope, t0: icpt }; // 拍 a の時刻 t0、1 拍 slope 秒
}
function fitBpm(times, a, b) {
  const l = fitLine(times, a, b);
  return l && l.slope > 0 ? 60 / l.slope : 0;
}
function median(arr) {
  const s = [...arr].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : 0;
}

// ---------------------------------------------------------------- 一定の所に分ける

// 拍の時刻を、拍の番号の折れ線（とぎれてもよい）で合わせる。1 つ増やすごとに pen（秒の 2 乗）を引く。
// どの区切りも minLen 拍以上。結果：区切りの始まりの拍の番号の並び（最初は 0）
function segmentBeats(times, pen, minLen) {
  const n = times.length;
  if (n < 2 * minLen) return [0];
  const X = new Float64Array(n + 1), Y = new Float64Array(n + 1), XX = new Float64Array(n + 1), XY = new Float64Array(n + 1), YY = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { const y = times[i]; X[i + 1] = X[i] + i; Y[i + 1] = Y[i] + y; XX[i + 1] = XX[i] + i * i; XY[i + 1] = XY[i] + i * y; YY[i + 1] = YY[i] + y * y; }
  const sse = (a, b) => { // [a, b]
    const m = b - a + 1;
    const sx = X[b + 1] - X[a], sy = Y[b + 1] - Y[a], sxx = XX[b + 1] - XX[a], sxy = XY[b + 1] - XY[a], syy = YY[b + 1] - YY[a];
    const vx = sxx - (sx * sx) / m, cxy = sxy - (sx * sy) / m, vy = syy - (sy * sy) / m;
    return Math.max(0, vy - (vx > 0 ? (cxy * cxy) / vx : 0));
  };
  const F = new Float64Array(n + 1).fill(Infinity), arg = new Int32Array(n + 1).fill(-1);
  F[0] = -pen;
  for (let e = minLen; e <= n; e++) {
    for (let s = 0; s <= e - minLen; s++) {
      if (!Number.isFinite(F[s])) continue;
      const v = F[s] + pen + sse(s, e - 1);
      if (v < F[e]) { F[e] = v; arg[e] = s; }
    }
  }
  if (!Number.isFinite(F[n])) return [0];
  const starts = [];
  for (let e = n; e > 0; e = arg[e]) starts.push(arg[e]);
  return starts.reverse();
}

// ---------------------------------------------------------------- 拍の線を細かく合わせる

// 区切り [from, to]（秒）で、t0 + k·p の線が、ぼかした立ち上がり od にいちばん重なる t0・p を探す（はじめは t0, p の近く）
function refineGrid(od, fps, offset, t0, p, from, to, spanP = 0.006, spanT = 0.12) {
  const val = (sec) => {
    const f = (sec - offset) * fps;
    const i = Math.floor(f), w = f - i;
    if (i < 0 || i + 1 >= od.length) return 0;
    return od[i] * (1 - w) + od[i + 1] * w;
  };
  const kA = Math.ceil((from - t0) / p - 1e-9), kB = Math.floor((to - t0) / p + 1e-9);
  if (kB - kA < 3) return { t0, p, score: 0, n: 0 };
  // t0 は区切りの真ん中の拍で動かす（p を変えたときに真ん中がずれないように）
  const kM = Math.round((kA + kB) / 2);
  const tm0 = t0 + kM * p;
  const score = (tm, pp) => { let s = 0; for (let k = kA; k <= kB; k++) s += val(tm + (k - kM) * pp); return s / (kB - kA + 1); };
  let best = { tm: tm0, p, s: score(tm0, p) };
  const half = (kB - kA) / 2;
  // 端の拍が動く幅が 1 コマずつになる細かさで
  let dp = Math.max(1e-6, 0.5 / fps / Math.max(1, half));
  let rp = Math.min(spanP * p, Math.max(dp * 4, (0.15 * p) / Math.max(1, half)));
  let dt = 0.5 / fps, rt = spanT * p;
  for (let pass = 0; pass < 3; pass++) {
    const c = { ...best };
    for (let pp = c.p - rp; pp <= c.p + rp + 1e-12; pp += dp) {
      for (let tm = c.tm - rt; tm <= c.tm + rt + 1e-12; tm += dt) {
        const s = score(tm, pp);
        if (s > best.s) best = { tm, p: pp, s };
      }
    }
    rp = dp * 2; dp /= 4; rt = dt * 2; dt /= 4;
  }
  return { t0: best.tm - kM * best.p, p: best.p, score: best.s, n: kB - kA + 1 };
}

// ---------------------------------------------------------------- 小節の頭（強拍）

function findDownbeat(frames, bands, nFrames, M, ex, firstIdx = -1) {
  const n = frames.length;
  if (n < M * 4) return null;
  const avg = (arr, dim, i) => {
    const a = frames[i], b = i + 1 < n ? frames[i + 1] : Math.min(nFrames, a + (a - (frames[i - 1] ?? a - 40)));
    const v = new Float64Array(dim);
    let c = 0;
    for (let f = a; f < b; f++) { for (let k = 0; k < dim; k++) v[k] += arr[f * dim + k]; c++; }
    if (c) for (let k = 0; k < dim; k++) v[k] /= c;
    return v;
  };
  const S = [], Ch = [];
  for (let i = 0; i < n; i++) {
    S.push(avg(bands, NB, i));
    const c = avg(ex.chroma, 12, i);
    let norm = 0;
    for (let k = 0; k < 12; k++) norm += c[k] * c[k];
    norm = Math.sqrt(norm) || 1;
    for (let k = 0; k < 12; k++) c[k] /= norm;
    Ch.push(c);
  }
  const peak = (o, f) => { let m = 0; for (let g = f - 2; g <= f + 2; g++) if (g >= 0 && g < o.length && o[g] > m) m = o[g]; return m; };
  const F = { D: new Float64Array(n), Lo: new Float64Array(n), C: new Float64Array(n), Cb: new Float64Array(n), Nov: new Float64Array(n), Low: new Float64Array(n), All: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      let d = 0; for (let k = 0; k < NB; k++) d += Math.abs(S[i][k] - S[i - 1][k]); F.D[i] = d;
      let dot = 0; for (let k = 0; k < 12; k++) dot += Ch[i][k] * Ch[i - 1][k]; F.C[i] = 1 - dot;
    }
    // 前の 2 拍と次の 2 拍の和音のちがい
    if (i >= 2 && i + 2 <= n) {
      let dot = 0;
      const a = new Float64Array(12), b = new Float64Array(12);
      for (let k = 0; k < 12; k++) { a[k] = Ch[i - 2][k] + Ch[i - 1][k]; b[k] = Ch[i][k] + (Ch[i + 1]?.[k] ?? Ch[i][k]); }
      let na = 0, nb2 = 0;
      for (let k = 0; k < 12; k++) { dot += a[k] * b[k]; na += a[k] * a[k]; nb2 += b[k] * b[k]; }
      F.Cb[i] = 1 - dot / (Math.sqrt(na * nb2) || 1);
    }
    // 前の 4 拍と次の 4 拍の音色のちがい
    if (i >= 4 && i + 4 <= n) {
      let d = 0;
      for (let k = 0; k < NB; k++) { let x = 0, y = 0; for (let j = 0; j < 4; j++) { x += S[i - 1 - j][k]; y += S[i + j]?.[k] ?? 0; } d += Math.abs(x - y) / 4; }
      F.Nov[i] = d;
    }
    const f = frames[i];
    const now = (g) => (g >= 0 && g < nFrames ? bands[g * NB] + bands[g * NB + 1] : 0);
    let up = 0, before = 0;
    for (let g = 0; g < 6; g++) { up += now(f + g); before += now(f - 1 - g); }
    F.Lo[i] = Math.max(0, up - before);
    F.Low[i] = peak(ex.low, f);
    F.All[i] = peak(ex.all, f);
  }
  const z = (arr) => {
    let m = 0, q = 0;
    for (let i = 0; i < n; i++) { m += arr[i]; q += arr[i] * arr[i]; }
    m /= n; const sd = Math.sqrt(Math.max(1e-12, q / n - m * m));
    return Array.from(arr, (x) => (x - m) / sd);
  };
  const feat = {};
  for (const key of Object.keys(F)) {
    const zz = z(F[key]);
    const sc = new Float64Array(M), cnt = new Float64Array(M);
    for (let i = 1; i < n; i++) { sc[i % M] += zz[i]; cnt[i % M]++; }
    for (let p = 0; p < M; p++) sc[p] /= Math.max(1, cnt[p]);
    feat[key] = Array.from(sc);
  }
  const score = new Float64Array(M);
  for (const [key, w] of Object.entries(DOWN_W)) for (let p = 0; p < M; p++) score[p] += w * feat[key][p];
  if (firstIdx >= 0) score[firstIdx % M] += FIRST_BONUS;
  let best = 0;
  for (let p = 1; p < M; p++) if (score[p] > score[best]) best = p;
  let second = -Infinity;
  for (let p = 0; p < M; p++) if (p !== best && score[p] > second) second = score[p];
  return { index: best, margin: score[best] - second, scores: Array.from(score), feat };
}
const DOWN_W = { D: 0.5, Cb: 0.5, C: -0.5 }; // 音色の変わり方・2 拍ずつの和音の変わり方（本人の Mac の 102 曲で選んだ）
const FIRST_BONUS = 0.2; // 最初の音のある拍を小節の頭にしやすく

// ---------------------------------------------------------------- まとめ

// 結果：{ bpm（最初のテンポ）, beats（拍の時刻・秒、曲の頭から）, changes（強さ 1 のテンポの変化）, steadyBpm, downbeat, first（最初の音の秒） }
export function analyzeTempo(buf, measureBeats = 4, opts = {}) {
  if (!buf || !buf.length) return null;
  const { x, fs, pad } = monoDown(buf);
  const { all, low, bands, chroma } = onsetEnvelope(x, fs);
  if (all.length < 128) return null;
  const fps = fs / H;
  const offset = N / 2 / fs - pad + ODF_LAG; // コマ f の時刻 = f / fps + offset
  // テンポの候補は、2 コマずつまとめた粗いもので（速くするため）
  const o2 = pool2(all), fps2 = fps / 2;
  const wins = tempogram(o2, fps2);
  if (!wins.length) return null;
  const global = pickGlobal(wins);
  const locals = localTempos(wins, global);
  const steadyLocal = locals.filter((l) => Math.abs(l.bpm / global - 1) <= 0.02).length >= 0.9 * locals.length;
  let frames = trackBeats(all, fps, steadyLocal ? [] : locals, global, 2);
  // 音のある所
  let first = 0, last = all.length - 1;
  while (first < all.length && all[first] < 1) first++;
  while (last > 0 && all[last] < 1) last--;
  const slack = Math.round(0.25 * fps);
  frames = frames.filter((f) => f >= first - slack && f <= last + slack);
  if (frames.length < 8) return null;
  const raw = frames.map((f) => f / fps + offset);
  const od = blur(all, 1.5);
  const sFrom = first / fps + offset - 0.05, sTo = last / fps + offset + 0.05;
  const result = buildGrid(raw, od, fps, offset, sFrom, sTo);
  const beats = result.beats;
  const bFrames = beats.map((s) => Math.max(0, Math.min(all.length - 1, Math.round((s - offset) * fps))));
  const firstSec = first / fps + offset;
  const p0 = beats.length > 1 ? beats[1] - beats[0] : 0.5;
  let i0 = beats.findIndex((t) => t >= firstSec - 0.25 * p0);
  if (i0 < 0) i0 = 0;
  const down = findDownbeat(bFrames, bands, all.length, measureBeats, { chroma, all, low }, i0);
  // 強さ 2〜5 用の拍：線の拍のそばに見つけた拍があればそれを（生演奏のゆれを残す）。ただし線にほぼ乗っている所（打ち込み）は線のまま
  const fine = fineBeats(beats, raw, result.segs);
  return {
    bpm: result.bpm,
    globalBpm: global,
    steadyBpm: result.steady ? result.bpm : 0,
    beats,
    fine,
    segs: result.segs.map((s) => ({ index: s.index, bpm: s.bpm })),
    downbeat: down ? { index: down.index, time: beats[down.index], margin: down.margin, scores: down.scores, ...(opts.debug ? { feat: down.feat } : {}) } : null,
    first: first / fps + offset,
    ...(opts.debug ? { debug: { raw, segs: result.segs, all, low, od, fps, offset } } : {}),
  };
}
function fineBeats(beats, raw, segs) {
  const n = beats.length;
  const near = new Float64Array(n).fill(NaN);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const p = i + 1 < n ? beats[i + 1] - beats[i] : beats[i] - beats[i - 1];
    while (j + 1 < raw.length && raw[j + 1] <= beats[i]) j++;
    let best = NaN;
    for (const r of [raw[j], raw[j + 1]]) if (r != null && Math.abs(r - beats[i]) <= 0.25 * p && !(Math.abs(r - beats[i]) >= Math.abs(best - beats[i]))) best = r;
    near[i] = best;
  }
  const out = beats.slice();
  for (let k = 0; k < segs.length; k++) {
    const a = segs[k].index, b = k + 1 < segs.length ? segs[k + 1].index : n;
    let ok = 0, c = 0;
    for (let i = a; i < b; i++) if (!Number.isNaN(near[i])) { c++; if (Math.abs(near[i] - beats[i]) <= 0.02) ok++; }
    if (c && ok >= 0.8 * c) continue; // 打ち込み
    for (let i = a; i < b; i++) if (!Number.isNaN(near[i])) out[i] = near[i];
  }
  return out;
}
const ODF_LAG = 0;

// 拍の候補 raw（秒）から、一定の所ごとに線を細かく合わせた拍の並びを作る
const MERGE_Q = 0.85; // つなげた線が、それぞれの所の重なりのこの割合以上なら、同じテンポとみなしてつなぐ
function combScore(od, fps, offset, t0, p, from, to) {
  const kA = Math.ceil((from - t0) / p - 1e-9), kB = Math.floor((to - t0) / p + 1e-9);
  if (kB < kA) return 0;
  let s = 0;
  for (let k = kA; k <= kB; k++) {
    const f = (t0 + k * p - offset) * fps;
    const i = Math.floor(f), w = f - i;
    if (i >= 0 && i + 1 < od.length) s += od[i] * (1 - w) + od[i + 1] * w;
  }
  return s / (kB - kA + 1);
}
function buildGrid(raw, od, fps, offset, sFrom, sTo) {
  const n = raw.length;
  const starts = segmentBeats(raw, 8 * 0.012 ** 2, 8);
  let segs = starts.map((a, k) => {
    const b = k + 1 < starts.length ? starts[k + 1] - 1 : n - 1;
    const l = fitLine(raw, a, b);
    // 区切りの境目は、となりの拍とのまん中
    const from = k === 0 ? sFrom : (raw[a - 1] + raw[a]) / 2;
    const to = k + 1 < starts.length ? (raw[b] + raw[b + 1]) / 2 : sTo;
    return { a, b, t0: l.t0, p: l.slope, from, to };
  });
  for (const s of segs) {
    const r = refineGrid(od, fps, offset, s.t0, s.p, s.from, s.to);
    s.t0 = r.t0; s.p = r.p; s.score = combScore(od, fps, offset, s.t0, s.p, s.from, s.to);
  }
  // となり合う所を、片方の線を延ばしてつなげられるか（つないだ線が両方の所の立ち上がりにほぼ同じくらい重なるか）
  const tryMerge = (A, B) => {
    let best = null;
    for (const S of [A, B]) {
      const r = refineGrid(od, fps, offset, S.t0, S.p, A.from, B.to, 0.004, 0.06);
      const sA = combScore(od, fps, offset, r.t0, r.p, A.from, A.to), sB = combScore(od, fps, offset, r.t0, r.p, B.from, B.to);
      const q = Math.min(sA / Math.max(1e-9, A.score), sB / Math.max(1e-9, B.score));
      if (!best || q > best.q) best = { q, t0: r.t0, p: r.p };
    }
    return best;
  };
  // つなぐ順：テンポが同じ（0.5% 以内。拍探しが裏拍に移っただけのことが多い）・短い・弱い所から。
  // 同じテンポなら、つないだ線がその所の重なりの半分以上で、短い（24 拍まで）か弱い所なら 7 割以上で、ほかは 85% 以上でつなぐ
  const medScore = () => median(segs.map((x) => x.score));
  const need = (A, B) => {
    if (Math.abs(A.p / B.p - 1) < 0.005) return 0.5;
    const m = medScore();
    const weak = (S) => S.b - S.a + 1 < 32 || S.score < 0.6 * m;
    return weak(A) || weak(B) ? 0.6 : MERGE_Q;
  };
  const cache = new Map();
  for (let guard = 0; guard < 400 && segs.length > 1; guard++) {
    let pick = -1, pr = null, prio = -Infinity;
    for (let k = 0; k + 1 < segs.length; k++) {
      const A = segs[k], B = segs[k + 1];
      const key = A.from + ':' + A.to + ':' + B.to;
      let r = cache.get(key);
      if (!r) { r = tryMerge(A, B); cache.set(key, r); }
      const th = need(A, B);
      if (r.q < th) continue;
      const pr2 = r.q - th + (th === 0.5 ? 1 : 0);
      if (pr2 > prio) { prio = pr2; pr = r; pick = k; }
    }
    if (pick < 0) {
      // とても弱い所（立ち上がりがほとんど重ならない。間奏・止まる所など）は、強い方のとなりの線を延ばしてつなぐ
      const m = medScore();
      let w = -1;
      for (let k = 0; k < segs.length; k++) if (segs[k].score < 0.4 * m && segs[k].b - segs[k].a + 1 < 64 && (w < 0 || segs[k].score < segs[w].score)) w = k;
      if (w < 0) break;
      const L = segs[w - 1], R = segs[w + 1];
      const nb = !R || (L && L.score >= R.score) ? w - 1 : w + 1;
      const S = segs[nb], W = segs[w];
      const lo = Math.min(nb, w);
      segs.splice(lo, 2, { a: Math.min(S.a, W.a), b: Math.max(S.b, W.b), t0: S.t0, p: S.p, from: Math.min(S.from, W.from), to: Math.max(S.to, W.to), score: S.score });
      continue;
    }
    const A = segs[pick], B = segs[pick + 1];
    const M = { a: A.a, b: B.b, t0: pr.t0, p: pr.p, from: A.from, to: B.to };
    M.score = combScore(od, fps, offset, M.t0, M.p, M.from, M.to);
    segs.splice(pick, 2, M);
  }
  // 最初と最後の所が弱い（前奏・終わりで、拍がはっきりしない）ときは、となりの線を延ばす
  for (let guard = 0; guard < 8 && segs.length > 1; guard++) {
    const m = median(segs.map((x) => x.score));
    const F = segs[0], G = segs[segs.length - 1];
    if (F.score < 0.5 * m || F.b - F.a + 1 < 12) {
      const B = segs[1];
      segs.splice(0, 2, { a: F.a, b: B.b, t0: B.t0, p: B.p, from: F.from, to: B.to, score: B.score });
    } else if (G.score < 0.5 * m || G.b - G.a + 1 < 12) {
      const A = segs[segs.length - 2];
      segs.splice(segs.length - 2, 2, { a: A.a, b: G.b, t0: A.t0, p: A.p, from: A.from, to: G.to, score: A.score });
    } else break;
  }
  // 線を拍の並びに。境目は、前の所の最後の拍のあと、次の所の拍が半拍より近ければ飛ばす
  const beats = [];
  const segStart = [];
  for (const s of segs) {
    const k0 = Math.ceil((s.from - s.t0) / s.p - (s === segs[0] ? 0.3 : 1e-6)), k1 = Math.floor((s.to - s.t0) / s.p + (s === segs[segs.length - 1] ? 0.3 : 1e-6));
    let firstIdx = -1;
    for (let k = k0; k <= k1; k++) {
      const t = s.t0 + k * s.p;
      if (beats.length && t - beats[beats.length - 1] < 0.5 * s.p) continue;
      if (firstIdx < 0) firstIdx = beats.length;
      beats.push(t);
    }
    segStart.push(firstIdx < 0 ? beats.length : firstIdx);
  }
  const steady = segs.length === 1;
  return { beats, bpm: 60 / segs[0].p, steady, changes: [], segs: segs.map((s, k) => ({ index: segStart[k], bpm: 60 / s.p, t0: s.t0, p: s.p, score: s.score })) };
}

// ---------------------------------------------------------------- 強さ 2〜5：曲の拍とのずれを直す

// 強さ 1 は上の segment（テンポがはっきり変わる所だけ、整数のテンポ）。
// 強さ 2〜4 は、リミックスの拍が曲の拍から STRENGTH_EPS 秒より離れそうになったら、そこでテンポを置き直す（数が大きいほど小さなずれでも直す）。
// 強さ 5 は 1 拍ごとにテンポを置く。どれも、置いたテンポの所で曲の拍にぴったり合うように、アプリが次の所までのテンポを決め直す（planTempoChanges）
const STRENGTH_EPS = { 2: 0.04, 3: 0.02, 4: 0.01 };

// 拍の時刻を、前後 2 拍（5 拍）の直線で合わせてならす（拍探しの細かいぶれ、約 ±6ms を小さくする）
function smoothBeats(t, h = 2) {
  const n = t.length;
  return t.map((_, i) => {
    const a = Math.max(0, i - h), b = Math.min(n - 1, i + h), m = b - a + 1;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let j = a; j <= b; j++) { const x = j - i; sx += x; sy += t[j]; sxx += x * x; sxy += x * t[j]; }
    const slope = (m * sxy - sx * sy) / (m * sxx - sx * sx);
    return (sy - slope * sx) / m;
  });
}
// 拍 a を通る直線で拍 a〜b を合わせたときの、1 拍の秒
function anchoredSlope(s, a, b) {
  let sxx = 0, sxy = 0;
  for (let i = a + 1; i <= b; i++) { sxx += (i - a) ** 2; sxy += (i - a) * (s[i] - s[a]); }
  return sxx > 0 ? sxy / sxx : 0;
}
function anchoredErr(s, a, b) {
  if (b <= a) return 0;
  const p = anchoredSlope(s, a, b);
  let e = 0;
  for (let i = a + 1; i <= b; i++) { const r = s[i] - s[a] - p * (i - a); e += r * r; }
  return e;
}
// テンポを置き直す拍の番号（最初は 0）。拍 a から 1 つのテンポで合わせていき、最後の 3 拍が続けて同じ向きに eps より離れたら、
// a〜そこまでを 2 つに分けていちばん合う所で切る（1 拍だけのぶれでは切らない）
function pieceStarts(s, eps) {
  const n = s.length, K = 3, MIN = 4;
  const starts = [0];
  let a = 0;
  while (a < n - 1) {
    let sxx = 0, sxy = 0, b, hit = false;
    for (b = a + 1; b < n; b++) {
      sxx += (b - a) ** 2; sxy += (b - a) * (s[b] - s[a]);
      if (b - a < MIN) continue;
      const p = sxy / sxx;
      let pos = 0, neg = 0;
      for (let i = b - K + 1; i <= b; i++) { const r = s[i] - s[a] - p * (i - a); if (r > eps) pos++; else if (r < -eps) neg++; }
      if (pos === K || neg === K) { hit = true; break; }
    }
    if (!hit) break;
    let best = Infinity, c = b - K;
    for (let cc = a + 2; cc <= b - 1; cc++) { const e = anchoredErr(s, a, cc) + anchoredErr(s, cc, b); if (e < best) { best = e; c = cc; } }
    starts.push(c);
    a = c;
  }
  return starts;
}
// テンポの数は、beats 拍のあいだに曲とのずれが tol 秒までなら、丸い数にする（整数 → 小数 1 けた → 2 けた）
export function roundBpm(exact, beats, tol) {
  for (const d of [0, 1]) {
    const v = Math.round(exact * 10 ** d) / 10 ** d;
    if (v > 0 && Math.abs((beats * 60) / v - (beats * 60) / exact) <= tol) return v;
  }
  return Math.round(exact * 100) / 100;
}

// 強さ（1〜5）ごとのテンポの置き方。det：analyzeTempo の結果。
// 強さ 1：一定の所の境目だけ（拍の線をそれぞれの所で細かく合わせたもの）。
// 強さ 2〜4：リミックスの拍が曲の拍から STRENGTH_EPS 秒より離れそうになったら、そこでテンポを置き直す。強さ 5：1 拍ごと。
// 打ち込みの曲（拍の候補が線にほぼ乗っている所）は線の拍を、生演奏のようにゆれる所は見つけた拍を使う。
// 結果：{ level, bpm（最初のテンポ）, changes: [{ index, time, bpm, width: 0 }], beats（曲の拍の時刻）, tol, exact: true }
export function tempoPlan(det, level = 1) {
  const L = Math.max(1, Math.min(5, Math.round(Number(level)) || 1));
  const S = det.beats;
  const n = S.length;
  if (n < 2) return null;
  const tolOf = (lv) => (lv === 5 ? 0.003 : lv === 1 ? LEVEL1_TOL : STRENGTH_EPS[lv] / 2);
  const segIdx = det.segs.map((s) => s.index).filter((i, k, arr) => i < n && (k === 0 || i > arr[k - 1]));
  const endOf = (starts, k) => (k + 1 < starts.length ? starts[k + 1] : n - 1);
  if (L === 1 || det.steadyBpm > 0) {
    const starts = segIdx.length ? segIdx : [0];
    if (starts[0] !== 0) starts.unshift(0);
    const tol = tolOf(L);
    const exact0 = fitBpm(S, 0, endOf(starts, 0));
    if (!(exact0 > 0)) return null;
    const changes = [];
    for (let k = 1; k < starts.length; k++) {
      const i = starts[k], b = fitBpm(S, i, endOf(starts, k));
      if (b > 0) changes.push({ index: i, time: S[i], bpm: Math.round(b * 100) / 100, width: 0 });
    }
    return { level: L, bpm: roundBpm(exact0, endOf(starts, 0), tol), changes, beats: S, tol, exact: true };
  }
  const s = smoothBeats(det.fine || S);
  const tol = tolOf(L);
  const starts = L === 5 ? s.slice(0, -1).map((_, i) => i) : pieceStarts(s, STRENGTH_EPS[L]);
  while (starts.length > 1 && starts[1] < 8) starts.splice(1, 1);
  const e0 = endOf(starts, 0);
  const exact0 = fitBpm(s, 0, e0);
  if (!(exact0 > 0)) return null;
  const changes = [];
  for (let k = 1; k < starts.length; k++) {
    const i = starts[k], b = fitBpm(s, i, endOf(starts, k));
    if (b > 0) changes.push({ index: i, time: s[i], bpm: Math.round(b * 100) / 100, width: 0 });
  }
  return { level: L, bpm: roundBpm(exact0, e0, tol), changes, beats: s, tol, exact: true };
}
const LEVEL1_TOL = 0.02;

// tempoPlan の置き方を、リミックスの拍に直す。bpm：最初のテンポ（倍・半分などに直したときは、変化も同じ割合で）。
// lead：曲の 0 秒がリミックスの何秒か（音楽開始と mp3 の頭のずれを足したもの）。リミックスの 0 拍目は 0 秒で、そこから bpm。
// anchor：{ index, beat }（曲の拍 index がリミックスの拍 beat。planStart で音楽の開始位置を拍に合わせたとき）。
// anchor があれば、そこで曲の拍とリミックスの拍のずれ（off、ほぼ 0）を測る。なければ最初に置く所で測る（音楽開始の合わせ方はそのまま）。
// そのあとは、次に置く所で曲の拍からちょうど off になるようにテンポを決める（決めたテンポを丸めても、ずれは次の所で取り戻す）。
// 結果：[{ beat（整数の拍）, bpm, width: 0, songSec（置いた拍が曲の何秒か） }]
const PLAN_RATIOS = [1, 2, 0.5, 4, 0.25, 3, 1 / 3, 1.5, 2 / 3, 0.75, 4 / 3];
const clampBpm = (v, fit) => Math.round(Math.max(20, Math.min(400, Math.max(fit * 0.7, Math.min(fit * 1.4, v)))) * 100) / 100;
export function placeExactPlan(plan, bpm, lead, anchor = null) {
  const f0 = bpm / plan.bpm;
  const f = PLAN_RATIOS.find((x) => Math.abs(f0 / x - 1) < 0.005);
  if (!f) {
    // 見つけたテンポと関係のないテンポにしたとき：曲の拍とリミックスの拍が対応しないので、見つけた変化を同じ割合で置くだけ
    const out = [];
    let curBeat = 0, curSec = 0, curBpm = bpm;
    for (const c of plan.changes) {
      const beat = Math.round(curBeat + ((c.time + lead - curSec) * curBpm) / 60);
      if (beat <= curBeat) continue;
      curSec += ((beat - curBeat) * 60) / curBpm;
      curBeat = beat;
      const v = clampBpm(c.bpm * f0, c.bpm * f0);
      if (v === curBpm) continue;
      curBpm = v;
      out.push({ beat, bpm: v, width: 0, songSec: curSec - lead });
    }
    return out;
  }
  // 置く所は、曲の拍がリミックスの拍に当たる所（÷2 なら 2 拍に 1 つ）。当たらないときは、となりの当たる拍にずらす
  const S = plan.beats;
  const pts = [];
  let b1 = null, i1 = 0;
  const step = (i) => { const x = (i - i1) * f; return Math.abs(x - Math.round(x)) < 1e-6 ? b1 + Math.round(x) : null; };
  const snap = (i) => {
    for (let d = 0; d <= 4; d++) for (const j of [i + d, i - d]) if (j > i1 && j < S.length && step(j) != null) return j;
    return null;
  };
  // anchor（曲の拍の番号 index がリミックスの拍 beat）があれば、そこから数える（音楽の開始位置を拍に合わせたとき）
  if (anchor) { b1 = anchor.beat; i1 = anchor.index; }
  for (const c of plan.changes) {
    let beat, sec;
    if (b1 === null) {
      sec = c.time + lead;
      beat = Math.round((sec * bpm) / 60);
      if (beat <= 0) continue;
      b1 = beat; i1 = c.index;
    } else {
      const j = snap(c.index);
      if (j == null) continue;
      beat = step(j); sec = S[j] + lead;
    }
    if (pts.length && beat <= pts[pts.length - 1].beat) continue;
    pts.push({ beat, sec, fit: c.bpm * f0 });
  }
  if (!pts.length) return [];
  // 最後の拍（リミックスの拍に当たる所まで戻る）
  let endBeat = null, endSec = 0;
  for (let i = S.length - 1; i > i1; i--) if (step(i) != null) { endBeat = step(i); endSec = S[i]; break; }
  const off = anchor ? (anchor.beat * 60) / bpm - (S[anchor.index] + lead) : (pts[0].beat * 60) / bpm - pts[0].sec;
  const out = [];
  let curBeat = 0, curSec = 0, curBpm = bpm;
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    curSec += ((p.beat - curBeat) * 60) / curBpm;
    curBeat = p.beat;
    const nx = pts[k + 1] || (endBeat != null && endBeat > p.beat ? { beat: endBeat, sec: endSec + lead } : null);
    let v = p.fit;
    if (nx) {
      const want = nx.sec + off - curSec, nb = nx.beat - p.beat;
      if (want > 0) v = roundBpm((60 * nb) / want, nb, plan.tol);
    }
    v = clampBpm(v, p.fit); // 拍探しが外れた所で、極端なテンポにしない
    if (v === curBpm) continue; // 前と同じテンポなら置かない（強さ 5 で、テンポが変わらない拍）
    out.push({ beat: p.beat, bpm: v, width: 0, songSec: curSec - lead });
    curBpm = v;
  }
  return out;
}

// 再生位置から合わせる（v1.26.4。メニューの「テンポの自動検出」で「再生位置から」を選んだとき）。
// リミックスの拍 P（秒 sP。P より前のテンポはそのまま）から先を、曲の拍に合わせて置く。音楽の開始位置は動かさない。
// times：拍の時刻（曲の秒）。plan：tempoPlan の結果（置く所＝plan.changes の index）。f：リミックスの拍 ÷ 曲の拍（×2 なら 2）。
// lead：曲の 0 秒がリミックスの何秒か。prevBpm：P でのテンポ（P より前から続くもの）。tol：テンポを丸めてよいずれ（秒）。
// P は曲の拍に乗っているとは限らないので、P に近い曲の拍のずれは、すぐ先の拍（リミックスの 2 拍くらい）までで取り戻す。
// 結果：[{ beat, bpm, width: 0, songSec }]（P に置くものも入る。P と同じテンポなら置かない）
export function placeFromPosition(times, plan, f, P, sP, lead, prevBpm, tol = 0.02) {
  const S = plan.beats || smoothBeats(times);
  const n = S.length;
  if (n < 4 || !(f > 0)) return [];
  const diffs = [];
  for (let i = 1; i < n; i++) diffs.push(S[i] - S[i - 1]);
  diffs.sort((a, b) => a - b);
  const period = diffs[diffs.length >> 1];
  if (!(period > 0)) return [];
  // 曲の拍は、リミックスの整数の拍に合わせる（P が半端な拍でも）。Pi：P のあとの最初の整数の拍（P のテンポのまま進んだときの秒 sPi）
  const Pi = Math.ceil(P - 1e-6);
  const uPi = sP + ((Pi - P) * 60) / prevBpm - lead; // Pi が曲の何秒か
  // Pi のあとで最初の曲の拍（Pi より半拍までは前でもよい）と、それがリミックスの何拍目か
  let j0 = -1;
  for (let i = 0; i < n; i++) if (S[i] >= uPi - period / 2) { j0 = i; break; }
  if (j0 < 0 || j0 >= n - 2) return [];
  const bA = Pi + Math.max(0, Math.round(((S[j0] - uPi) / period) * f));
  const step = (j) => { const x = (j - j0) * f; return Math.abs(x - Math.round(x)) < 1e-6 ? bA + Math.round(x) : null; };
  const usable = (i, min) => {
    for (let d = 0; d <= 4; d++) for (const j of [i + d, i - d]) if (j > min && j < n && step(j) != null) return j;
    return null;
  };
  // 置く所（曲の拍の番号）：P のすぐ先で拍を合わせる所、plan の変わる所、最後
  const idx = [];
  // P から 1 拍以上あれば、そこでずれを取り戻す。近すぎるときは、もう少し先（リミックスの 2 拍くらい）で
  const near = bA - P < 1;
  if (!near) idx.push(j0);
  else { const j = usable(j0 + Math.max(1, Math.round(2 / f)), j0); if (j != null) idx.push(j); }
  for (const c of plan.changes || []) {
    if (c.index <= (idx.length ? idx[idx.length - 1] : j0)) continue;
    const j = usable(c.index, idx.length ? idx[idx.length - 1] : j0);
    if (j != null && j > (idx.length ? idx[idx.length - 1] : j0)) idx.push(j);
  }
  let last = null;
  for (let i = n - 1; i > j0; i--) if (step(i) != null) { last = i; break; }
  if (last != null && (!idx.length || last > idx[idx.length - 1])) idx.push(last);
  if (!idx.length) return [];
  const out = [];
  let curBeat = P, curSec = sP, curBpm = prevBpm, prevJ = near ? j0 : null;
  for (const j of idx) {
    const beat = step(j), nb = beat - curBeat;
    if (!(nb > 0)) continue;
    const want = S[j] + lead - curSec;
    if (!(want > 0)) continue;
    // その区間の曲のテンポ（ずれを取り戻すときも、ここから大きく離れないように）。P から曲の最初の拍までは決めない
    const fit = prevJ != null && j > prevJ ? (60 * f * (j - prevJ)) / (S[j] - S[prevJ]) : (60 * nb) / want;
    prevJ = j;
    let v = roundBpm((60 * nb) / want, nb, tol);
    v = Math.round(Math.max(20, Math.min(400, Math.max(fit * 0.7, Math.min(fit * 1.4, v)))) * 100) / 100;
    if (v !== curBpm) { out.push({ beat: curBeat, bpm: v, width: 0, songSec: curSec - lead }); curBpm = v; }
    curSec += (nb * 60) / curBpm;
    curBeat = beat;
  }
  return out;
}


// ---------------------------------------------------------------- 音楽の開始位置

// 見つけた拍がリミックスの拍に乗るように、音楽の開始位置（リミックスの何秒で曲の 0 秒を鳴らすか）を決める。
// 曲の最初の音のある拍を 0 拍目に。小節の頭がはっきりしていて、最初の音が小節の頭より前（アウフタクト）なら、
// 小節の頭を 2 小節目の頭（M 拍目）にする。bpm：リミックスの最初のテンポ（見つけたテンポの ×2・÷2 なども）。
// lead：mp3 の頭のずれ。見つけたテンポと関係のないテンポのときは null（合わせられない）
// 結果：{ start, pickup（アウフタクトの拍の数。なければ 0）, measure（本編が始まる小節） }
export function planStart(det, plan, bpm, M, lead) {
  const S = plan?.beats || det.beats;
  if (!S || S.length < 2) return null;
  const f0 = bpm / plan.bpm;
  const f = PLAN_RATIOS.find((x) => Math.abs(f0 / x - 1) < 0.005);
  if (!f) return null;
  const p = S[1] - S[0];
  let i0 = S.findIndex((t) => t >= det.first - 0.25 * p);
  if (i0 < 0) i0 = 0;
  let d = i0, pickup = 0;
  const db = det.downbeat;
  if (f === 1 && db && db.margin >= DOWNBEAT_MARGIN && M > 1) {
    d = i0 + ((((db.index - i0) % M) + M) % M);
    if (d < S.length && S[d] - det.first >= 0.15) pickup = d - i0;
    else d = i0;
  }
  const beat = pickup > 0 ? M : 0;
  const start = Math.round((((beat * 60) / bpm) - S[d] - lead) * 1000) / 1000;
  return { start, pickup, measure: pickup > 0 ? 2 : 1, anchor: { index: d, beat: beat } };
}
const DOWNBEAT_MARGIN = 0.1; // これより差が小さいときは、最初の音のある拍を小節の頭に（アウフタクトにしない）

// タップで拍を合わせる画面（tapbeats.js）で描く、立ち上がりの強さ。{ env, fps, t0（コマ 0 の秒） }
export function onsetCurve(buf) {
  const { x, fs, pad } = monoDown(buf);
  const { all } = onsetEnvelope(x, fs);
  return { env: all, fps: fs / H, t0: N / 2 / fs - pad + ODF_LAG };
}

export const _internal = { monoDown, onsetEnvelope, tempogram, GRID, H, N, refineGrid, fitLine, segmentBeats, blur };
