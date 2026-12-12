// 曲のテンポを自動で見つける。
//  1. 音の立ち上がり（オンセット）の強さを、短い区切りごとに出す（スペクトルの増え方）
//  2. 立ち上がりのくり返しの間隔（自己相関）から、曲全体と場所ごとのテンポを見つける
//  3. そのテンポに沿って拍を 1 つずつ探す（動的計画法の拍トラッキング）
//  4. 拍の間隔から場所ごとのテンポを出して、「一定の所」「急に変わる所」「だんだん変わる所」に分ける
// テンポは整数に丸める（打ち込みの曲はほぼ一定なので、細かい小数は使わない）
// ブラウザの部品は使わないので、Node でも試せる（AudioBuffer と同じ形 { sampleRate, length, numberOfChannels, getChannelData } を受け取る）

const TARGET_FS = 11025; // ここまで下げてから調べる
const N = 512; // FFT の長さ
const H = 128; // 区切りの間隔（約 86 コマ／秒）
const BPM_MIN = 50, BPM_MAX = 220;

// ---------------------------------------------------------------- 下ごしらえ

// 頭に 0.5 秒の無音を足す（曲が 0 秒ちょうどから鳴り始めると、最初の立ち上がりが取れないため）。pad はその秒数
const PAD_SEC = 0.5;
function monoDown(buf) {
  const d = Math.max(1, Math.round(buf.sampleRate / TARGET_FS));
  const fs = buf.sampleRate / d;
  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
  const n = Math.floor(buf.length / d);
  const pad = Math.round(PAD_SEC * fs);
  const out = new Float32Array(n + pad);
  const k = 1 / (d * chans.length);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const o = i * d;
    for (const ch of chans) for (let j = 0; j < d; j++) s += ch[o + j];
    out[pad + i] = s * k;
  }
  return { x: out, fs, pad: pad / fs };
}

// 実数の FFT（長さ N の複素 FFT を使う）。大きさだけ返す
function makeFft(n) {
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
  return (input, mag) => {
    for (let i = 0; i < n; i++) { re[rev[i]] = input[i]; im[rev[i]] = 0; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const tr = re[b] * cos[k] + im[b] * sin[k];
          const ti = -re[b] * sin[k] + im[b] * cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    for (let i = 0; i <= n / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
  };
}

// 立ち上がりの強さ（対数で縮めたスペクトルの増えた分の合計）。平均を引いて、ばらつきを 1 にそろえる。
// あわせて、コマごとに 12 の高さの帯の大きさ（対数）も返す（小節の頭を探すのに使う）
const NB = 12;
function onsetEnvelope(x, fs) {
  const frames = Math.max(0, Math.floor((x.length - N) / H) + 1);
  const env = new Float32Array(frames);
  const bands = new Float32Array(frames * NB);
  if (!frames) return { env, bands };
  // 帯の境目（40Hz〜半分の速さまでを対数で 12 等分）
  const edges = [];
  for (let b = 0; b <= NB; b++) edges.push(Math.max(1, Math.round(((40 * Math.pow((fs / 2) / 40, b / NB)) * N) / fs)));
  const win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const fft = makeFft(N);
  const buf = new Float64Array(N);
  const mag = new Float64Array(N / 2 + 1);
  let prev = new Float64Array(N / 2 + 1), cur = new Float64Array(N / 2 + 1);
  const lo = Math.max(1, Math.floor((30 * N) / fs));
  for (let f = 0; f < frames; f++) {
    const o = f * H;
    for (let i = 0; i < N; i++) buf[i] = x[o + i] * win[i];
    fft(buf, mag);
    let s = 0;
    for (let k = lo; k <= N / 2; k++) {
      cur[k] = Math.log1p(100 * mag[k]);
      if (f > 0) { const d = cur[k] - prev[k]; if (d > 0) s += d; }
    }
    env[f] = s;
    for (let b = 0; b < NB; b++) {
      let e = 0;
      const a = edges[b], z = Math.max(edges[b] + 1, edges[b + 1]);
      for (let k = a; k < z && k <= N / 2; k++) e += mag[k];
      bands[f * NB + b] = Math.log1p((100 * e) / (z - a));
    }
    [prev, cur] = [cur, prev];
  }
  // 0.4 秒の移動平均を引いて、0 より下は 0 に
  const fps = fs / H;
  const r = Math.max(1, Math.round(0.2 * fps));
  const out = new Float32Array(frames);
  let acc = 0;
  const pre = new Float64Array(frames + 1);
  for (let i = 0; i < frames; i++) { acc += env[i]; pre[i + 1] = acc; }
  let sum = 0, sq = 0;
  for (let i = 0; i < frames; i++) {
    const a = Math.max(0, i - r), b = Math.min(frames, i + r + 1);
    const v = Math.max(0, env[i] - (pre[b] - pre[a]) / (b - a));
    out[i] = v;
    sum += v; sq += v * v;
  }
  const mean = sum / frames, sd = Math.sqrt(Math.max(1e-12, sq / frames - mean * mean));
  for (let i = 0; i < frames; i++) out[i] /= sd;
  return { env: out, bands };
}

// ---------------------------------------------------------------- 小節の頭（強拍）

// 拍のうち、どれが小節の頭か（M 拍ごと）。拍ごとの平均の音色が前の拍から大きく変わる所（和音が変わる所）と、
// 低い音の立ち上がりが強い所を、小節の頭になりやすいとみなす。
// 返すのは「最初の小節の頭が何番目の拍か」（0〜M-1）と、どれだけはっきりしているか
function findDownbeat(frames, bands, nFrames, M) {
  const n = frames.length;
  if (n < M * 4) return null;
  const S = [];
  for (let i = 0; i < n; i++) {
    const a = frames[i], b = i + 1 < n ? frames[i + 1] : Math.min(nFrames, a + (a - (frames[i - 1] ?? a - 40)));
    const v = new Float64Array(NB);
    let c = 0;
    for (let f = a; f < b; f++) { for (let k = 0; k < NB; k++) v[k] += bands[f * NB + k]; c++; }
    if (c) for (let k = 0; k < NB; k++) v[k] /= c;
    S.push(v);
  }
  const D = new Float64Array(n), Lo = new Float64Array(n);
  for (let i = 1; i < n; i++) { let d = 0; for (let k = 0; k < NB; k++) d += Math.abs(S[i][k] - S[i - 1][k]); D[i] = d; }
  for (let i = 0; i < n; i++) {
    const f = frames[i];
    const now = (g) => (g >= 0 && g < nFrames ? bands[g * NB] + bands[g * NB + 1] : 0);
    let up = 0, before = 0;
    for (let g = 0; g < 3; g++) { up += now(f + g); before += now(f - 1 - g); }
    Lo[i] = Math.max(0, up - before);
  }
  const z = (arr, from) => {
    let m = 0, q = 0, c = 0;
    for (let i = from; i < n; i++) { m += arr[i]; q += arr[i] * arr[i]; c++; }
    m /= c; const sd = Math.sqrt(Math.max(1e-12, q / c - m * m));
    return Array.from(arr, (x) => (x - m) / sd);
  };
  const zD = z(D, 1), zL = z(Lo, 0);
  const score = new Float64Array(M), cnt = new Float64Array(M);
  for (let i = 1; i < n; i++) { score[i % M] += zD[i] + 0.5 * zL[i]; cnt[i % M]++; }
  for (let p = 0; p < M; p++) score[p] /= Math.max(1, cnt[p]);
  let best = 0;
  for (let p = 1; p < M; p++) if (score[p] > score[best]) best = p;
  let second = -Infinity;
  for (let p = 0; p < M; p++) if (p !== best && score[p] > second) second = score[p];
  return { index: best, margin: score[best] - second, scores: Array.from(score) };
}

// ---------------------------------------------------------------- テンポの候補

// 区間 [a, b) の自己相関（ずらし L は小数でもよい：となりの値から直線でつなぐ）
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

// テンポ B の点数：その間隔と 2・3・4 倍の間隔でくり返しているほど高い（倍のテンポにだまされにくくする）
function tempoScore(r, fps, B) {
  const L = (60 * fps) / B;
  return at(r, L) + 0.5 * at(r, 2 * L) + 0.33 * at(r, 3 * L) + 0.25 * at(r, 4 * L);
}
// 150 前後を少しだけ選びやすくする（とても遅い・速いテンポを避ける）。
// リズム天国の曲は速めが多く、RHRE_BGM の 5 曲（117〜182）で倍・半分を間違えなかった中心と幅
const prior = (B) => Math.exp(-0.5 * (Math.log2(B / 150) / 0.8) ** 2);

const GRID = [];
for (let B = BPM_MIN; B <= BPM_MAX + 1e-9; B += 0.25) GRID.push(B);

// 曲全体のテンポと、8 秒ごと（1 秒ずつずらす）の場所ごとのテンポ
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
    if (w.energy < maxE * 0.1) continue; // ほとんど音のない所は数えない
    w.scores.forEach((s, i) => { sum[i] += s; });
  }
  let best = 0;
  for (let i = 1; i < GRID.length; i++) if (sum[i] * prior(GRID[i]) > sum[best] * prior(GRID[best])) best = i;
  return GRID[best];
}

// 場所ごとのテンポ：8 秒ごとの点数から、なめらかにつながる道筋を選ぶ（ビタビ）。
// テンポが跳ぶ（急に変わる・倍や半分になる）と点が引かれるので、しばらく続けてその方が合うときだけ跳ぶ
function localTempos(wins, global) {
  const step = 2; // GRID の 2 つおき（0.5 BPM ごと）で調べる
  const idx = [];
  for (let i = 0; i < GRID.length; i += step) idx.push(i);
  const S = idx.length;
  const lg = idx.map((i) => Math.log2(GRID[i]));
  const JUMP = 2.0; // テンポが 2 倍に跳ぶときに引く点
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

// ---------------------------------------------------------------- 拍を探す（Ellis の動的計画法。間隔は場所ごとのテンポに合わせる）

function trackBeats(o, fps, locals, global) {
  const n = o.length;
  if (!n) return [];
  // コマごとの拍の間隔（コマ数）
  const period = new Float64Array(n);
  let j = 0;
  for (let t = 0; t < n; t++) {
    while (j + 1 < locals.length && locals[j + 1].center <= t) j++;
    let B = locals.length ? locals[j].bpm : global;
    if (j + 1 < locals.length && locals[j].center <= t) {
      const a = locals[j], b = locals[j + 1];
      const f = (t - a.center) / Math.max(1, b.center - a.center);
      B = a.bpm + (b.bpm - a.bpm) * Math.min(1, Math.max(0, f));
    }
    period[t] = (60 * fps) / B;
  }
  const alpha = 100; // 間隔のずれにどれだけ厳しいか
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
  // 最後の 1 拍分の中で点数がいちばん高い所から、さかのぼる
  const P = period[n - 1];
  let end = n - 1;
  for (let t = Math.max(0, Math.floor(n - P)); t < n; t++) if (C[t] > C[end]) end = t;
  const beats = [];
  for (let t = end; t >= 0; t = back[t]) { beats.push(t); if (back[t] < 0) break; }
  return beats.reverse();
}

// ---------------------------------------------------------------- 拍からテンポの変化へ

// 拍 i のまわり（前後 half 拍）の間隔を直線で合わせた、その場所のテンポ
function localBpmAt(times, i, half) {
  const a = Math.max(0, i - half), b = Math.min(times.length - 1, i + half);
  return fitBpm(times, a, b);
}
// 拍 a〜b の時刻を、拍の番号に対する直線で合わせたときのテンポ
function fitBpm(times, a, b) {
  const n = b - a + 1;
  if (n < 2) return 0;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = a; i <= b; i++) { const x = i - a, y = times[i]; sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return slope > 0 ? 60 / slope : 0;
}
function median(arr) {
  const s = [...arr].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : 0;
}

// テンポがほぼ一定の所（12 拍以上）：[{ start, end（拍の番号）, bpm（整数） }]。同じテンポのとなりはまとめる
function findRuns(times) {
  const n = times.length;
  const loc = times.map((_, i) => localBpmAt(times, i, 4));
  const sm = loc.map((_, i) => median(loc.slice(Math.max(0, i - 4), i + 5)));
  const MIN_RUN = 12, TOL = 1.2;
  const runs = [];
  let s = 0;
  while (s < n) {
    let lo = sm[s], hi = sm[s], e = s;
    while (e + 1 < n) {
      const v = sm[e + 1];
      if (Math.max(hi, v) - Math.min(lo, v) > 2 * TOL) break;
      lo = Math.min(lo, v); hi = Math.max(hi, v); e++;
    }
    if (e - s + 1 >= MIN_RUN) runs.push({ start: s, end: e });
    s = e + 1;
  }
  if (!runs.length) return [];
  for (const r of runs) r.bpm = Math.round(fitBpm(times, r.start, r.end));
  // 同じテンポ（丸めた差が 1 以内。測り方のぶれ）のとなり合う所はまとめる
  const merged = [runs[0]];
  for (const r of runs.slice(1)) {
    const last = merged[merged.length - 1];
    if (Math.abs(r.bpm - last.bpm) <= 1) { last.end = r.end; last.bpm = Math.round(fitBpm(times, last.start, last.end)); }
    else merged.push(r);
  }
  return merged;
}

// 拍探しの間違いを直す（v1.27.2）。前奏・終わり・短い所で、拍をちがう間隔で数えてしまうと、
// ありもしないテンポの変化が入り、最初の所のテンポ（画面に出るテンポ）もずれる。
// となりの一定の所の拍をそのまま延ばした方が、その所の音の立ち上がりにほぼ同じくらい合うなら（SAME 倍以上）、
// テンポは変わっていないとみなして、拍を延ばした方に置き換える。ev(秒)：その時刻の立ち上がりの強さ
// 短い所（32 拍まで）が、となりのテンポの 2/3・3/2・3/4・4/3・1/2・2 倍のときは、拍の取り方（付点のリズムなど）の
// 間違いのことが多いので、SAME_RATIO 倍でもテンポは変わっていないとみなす。
// 最初・最後の、音の弱い所（立ち上がりが一定の所の半分より弱い。フェードアウトなど）も、延ばした方にする
const SAME = 0.85, SAME_RATIO = 0.6;
const SIMPLE_RATIOS = [2 / 3, 3 / 2, 3 / 4, 4 / 3, 1 / 2, 2];
const simpleRatio = (a, b) => SIMPLE_RATIOS.some((r) => Math.abs(a / b / r - 1) < 0.03);
function extendRun(t, R, to, dir) {
  // R の拍を直線で合わせた間隔で、dir（+1：後ろへ、-1：前へ）に、拍の番号 to の所まで延ばす
  const p = 60 / fitBpm(t, R.start, R.end);
  const from = dir > 0 ? t[R.end] : t[R.start];
  const lim = t[to] + (dir * p) / 2;
  const grid = [];
  for (let k = 1; k < 10000; k++) {
    const g = from + dir * k * p;
    if (dir > 0 ? g > lim : g < lim) break;
    grid.push(g);
  }
  return dir > 0 ? grid : grid.reverse();
}
function meanEv(arr, ev) {
  if (!arr.length) return 0;
  let s = 0;
  for (const v of arr) s += ev(v);
  return s / arr.length;
}
// 拍の間隔が、まわり（前後 8 拍）のふつうの間隔より 15% 以上ちがう所（拍を飛ばした・よけいに数えた・ふらついた所）は、
// その前後の正しい拍のあいだを、ふつうの間隔で数え直して等しく分ける
function regularize(t) {
  const n = t.length;
  if (n < 8) return t;
  const ibi = t.slice(1).map((v, i) => v - t[i]);
  const med = ibi.map((_, i) => median(ibi.slice(Math.max(0, i - 8), i + 9)));
  const bad = ibi.map((d, i) => Math.abs(d / med[i] - 1) > 0.15);
  const out = [t[0]];
  for (let i = 0; i < ibi.length;) {
    if (!bad[i]) { out.push(t[i + 1]); i++; continue; }
    let j = i;
    while (j < ibi.length && bad[j]) j++;
    const span = t[j] - t[i], p = median(med.slice(i, j));
    const k = Math.max(1, Math.round(span / p));
    for (let m = 1; m <= k; m++) out.push(t[i] + (span * m) / k);
    i = j;
  }
  return out;
}
function repairBeats(times, ev) {
  let t = times.slice();
  for (let iter = 0; iter < 40; iter++) {
    const runs = findRuns(t);
    if (!runs.length) break;
    let fix = null;
    // となり合う一定の所でテンポが違うとき：長い方の拍を、短い方の所まで延ばしてみる
    for (let k = 1; k < runs.length && !fix; k++) {
      const A = runs[k - 1], B = runs[k];
      if (A.bpm === B.bpm) continue;
      const fwd = A.end - A.start >= B.end - B.start;
      const [R, a, b] = fwd ? [A, A.end + 1, B.end] : [B, A.start, B.start - 1];
      const grid = extendRun(t, R, fwd ? b : a, fwd ? 1 : -1);
      const S = fwd ? B : A;
      const thr = S.end - S.start < 32 && simpleRatio(S.bpm, R.bpm) ? SAME_RATIO : SAME;
      if (grid.length && meanEv(grid, ev) >= thr * meanEv(t.slice(a, b + 1), ev)) fix = { a, b, grid };
    }
    // 最初の一定の所より前と、最後の一定の所より後
    if (!fix && runs[0].start > 0) {
      const R = runs[0], grid = extendRun(t, R, 0, -1);
      const own = t.slice(0, R.start);
      if (Math.abs(grid.length - own.length) > 0 || own.some((v, i) => Math.abs(v - grid[i]) > 0.03)) {
        const eo = meanEv(own, ev);
        if (meanEv(grid, ev) >= SAME * eo || eo < 0.5 * meanEv(t.slice(R.start, R.end + 1), ev)) fix = { a: 0, b: R.start - 1, grid };
      }
    }
    if (!fix && runs[runs.length - 1].end < t.length - 1) {
      const R = runs[runs.length - 1], grid = extendRun(t, R, t.length - 1, 1);
      const own = t.slice(R.end + 1);
      if (Math.abs(grid.length - own.length) > 0 || own.some((v, i) => Math.abs(v - grid[i]) > 0.03)) {
        const eo = meanEv(own, ev);
        if (meanEv(grid, ev) >= SAME * eo || eo < 0.5 * meanEv(t.slice(R.start, R.end + 1), ev)) fix = { a: R.end + 1, b: t.length - 1, grid };
      }
    }
    if (!fix) break;
    t = [...t.slice(0, fix.a), ...fix.grid, ...t.slice(fix.b + 1)];
  }
  return t;
}

// テンポがほぼ一定の所（12 拍以上）を見つけて、その間を「急に変わる」か「だんだん変わる」かに分ける
function segment(times) {
  const n = times.length;
  if (n < 8) return null;
  const merged = findRuns(times);
  if (!merged.length) return { bpm: Math.round(fitBpm(times, 0, n - 1)), changes: [] };
  const changes = [];
  const ibi = (i) => times[i + 1] - times[i];
  for (let k = 1; k < merged.length; k++) {
    const A = merged[k - 1], B = merged[k];
    if (A.bpm === B.bpm) continue;
    const gap = B.start - A.end;
    // 見る範囲：一定だった所の終わり 3 拍前〜次の一定の所の 3 拍あと
    const lo = Math.max(0, A.end - 3), hi = Math.min(n - 2, B.start + 3);
    // 段：どこか 1 か所で切り替わる
    const pa = 60 / A.bpm, pb = 60 / B.bpm;
    let stepK = B.start, stepErr = Infinity;
    for (let c = lo + 1; c <= hi; c++) {
      let err = 0;
      for (let i = lo; i <= hi; i++) { const d = ibi(i) - (i < c ? pa : pb); err += d * d; }
      if (err < stepErr) { stepErr = err; stepK = c; }
    }
    // 坂：拍 s から w 拍かけて、テンポが直線で変わる（いちばん合う s と w を探す）
    let rampErr = Infinity, rampS = A.end, rampW = gap;
    for (let s0 = lo; s0 <= hi - 2; s0++) {
      for (let w = 3; s0 + w <= hi + 1; w++) {
        let err = 0;
        for (let i = lo; i <= hi; i++) {
          const f = Math.min(1, Math.max(0, (i + 0.5 - s0) / w));
          const d = ibi(i) - 60 / (A.bpm + (B.bpm - A.bpm) * f);
          err += d * d;
        }
        if (err < rampErr) { rampErr = err; rampS = s0; rampW = w; }
      }
    }
    // 坂の方がはっきり合うとき（段より 3 割以上ずれが小さい）だけ、だんだん変える
    if (rampW >= 4 && rampErr < stepErr * 0.7) changes.push({ index: rampS, bpm: B.bpm, width: rampW });
    else changes.push({ index: stepK, bpm: B.bpm, width: 0 });
  }
  // 最後の一定の所のあと、だんだん遅く（速く）なって終わる曲
  const last = merged[merged.length - 1];
  const rest = n - 1 - last.end;
  if (rest >= 6) {
    // 終わりのテンポは、拍の間隔に「一定の所のテンポから直線で変わる坂」を当てはめて、いちばん合う値にする
    let endBpm = last.bpm, bestErr = Infinity;
    for (let E = 20; E <= 300; E++) {
      let err = 0;
      for (let i = last.end; i < n - 1; i++) {
        const f = (i + 0.5 - last.end) / rest;
        const d = ibi(i) - 60 / (last.bpm + (E - last.bpm) * f);
        err += d * d;
      }
      if (err < bestErr) { bestErr = err; endBpm = E; }
    }
    if (Math.abs(endBpm - last.bpm) >= 3) changes.push({ index: last.end, bpm: endBpm, width: rest });
  }
  return { bpm: merged[0].bpm, changes };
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

// 強さ（1〜5）ごとのテンポの置き方。結果：{ level, bpm（最初のテンポ）, changes: [{ index, time, bpm, width }] }
// 強さ 2〜5 は exact: true と、ならした拍の時刻 beats、丸めてよいずれ tol（秒）も返す（アプリが曲の拍に合わせてテンポを決め直すため）
// steadyBpm：analyzeTempo がテンポが一定の曲と見たときのテンポ（強さ 1 では、そのテンポだけで変化を置かない）
export function tempoPlan(times, level = 1, steadyBpm = 0) {
  const L = Math.max(1, Math.min(5, Math.round(Number(level)) || 1));
  const n = times.length;
  if (L === 1 && steadyBpm > 0) return { level: 1, bpm: steadyBpm, changes: [] };
  if (L === 1 || n < 8) {
    const seg = segment(times);
    if (!seg || !(seg.bpm > 0)) return null;
    return { level: 1, bpm: seg.bpm, changes: seg.changes.map((c) => ({ ...c, time: times[c.index] })) };
  }
  const s = smoothBeats(times);
  const tol = L === 5 ? 0.003 : STRENGTH_EPS[L] / 2;
  const starts = L === 5 ? s.slice(0, -1).map((_, i) => i) : pieceStarts(s, STRENGTH_EPS[L]);
  const endOf = (k) => (k + 1 < starts.length ? starts[k + 1] : n - 1);
  // 曲の頭の数拍は、拍探しがまだ落ち着いていないことが多い。最初の所が 8 拍より短いときは、次の所とまとめる（v1.27.2）
  while (starts.length > 1 && starts[1] < 8) starts.splice(1, 1);
  if (L < 5) {
    // テンポが一定の曲で、16 拍より短く、一定のテンポから 4% 以上ずれた所は、拍探しのふらつき。前後とまとめる
    for (let guard = 0; steadyBpm > 0 && guard < 1000; guard++) {
      let k = 0;
      for (; k < starts.length; k++) {
        const a = starts[k], b = endOf(k);
        if (b - a < 16 && Math.abs(fitBpm(s, a, b) / steadyBpm - 1) > 0.04) break;
      }
      if (k >= starts.length || starts.length < 2) break;
      if (k === 0) starts.splice(1, 1);
      else starts.splice(k, k + 1 < starts.length ? 2 : 1);
    }
  }
  const e0 = endOf(0);
  const exact0 = fitBpm(s, 0, e0);
  if (!(exact0 > 0)) return null;
  const changes = [];
  for (let k = 1; k < starts.length; k++) {
    const i = starts[k], b = fitBpm(s, i, endOf(k));
    if (b > 0) changes.push({ index: i, time: s[i], bpm: Math.round(b * 100) / 100, width: 0 });
  }
  return { level: L, bpm: roundBpm(exact0, e0, tol), changes, beats: s, tol, exact: true };
}

// 強さ 2〜5 の置き方を、リミックスの拍に直す。bpm：最初のテンポ（倍・半分などに直したときは、変化も同じ割合で）。
// lead：曲の 0 秒がリミックスの何秒か（音楽開始と mp3 の頭のずれを足したもの）。リミックスの 0 拍目は 0 秒で、そこから bpm。
// 最初に置く所で、曲の拍とリミックスの拍のずれ（off）を測る（音楽開始の合わせ方はそのまま）。そのあとは、次に置く所で
// 曲の拍からちょうど off になるようにテンポを決める（決めたテンポを丸めても、ずれは次の所で取り戻す）。
// 結果：[{ beat（整数の拍）, bpm, width: 0, songSec（置いた拍が曲の何秒か） }]
const PLAN_RATIOS = [1, 2, 0.5, 4, 0.25, 3, 1 / 3, 1.5, 2 / 3, 0.75, 4 / 3];
const clampBpm = (v, fit) => Math.round(Math.max(20, Math.min(400, Math.max(fit * 0.7, Math.min(fit * 1.4, v)))) * 100) / 100;
export function placeExactPlan(plan, bpm, lead) {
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
  const off = (pts[0].beat * 60) / bpm - pts[0].sec;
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

// ---------------------------------------------------------------- まとめ

// 結果：{ bpm（最初のテンポ）, beats（拍の時刻・秒、曲の頭から）, changes: [{ time（秒）, index, bpm, width（拍） }] }
// 見つからないときは null
// measureBeats：1 小節の拍の数（4/4 なら 4）
export function analyzeTempo(buf, measureBeats = 4) {
  if (!buf || !buf.length) return null;
  const { x, fs, pad } = monoDown(buf);
  const { env: o, bands } = onsetEnvelope(x, fs);
  if (o.length < 64) return null;
  const fps = fs / H;
  const wins = tempogram(o, fps);
  if (!wins.length) return null;
  const global = pickGlobal(wins);
  const locals = localTempos(wins, global);
  // 場所ごとのテンポが、ほとんど（90%）曲全体のテンポの ±2% に入るなら、テンポが一定の曲とみなす（v1.27.2）。
  // 一定の間隔で拍を探し（場所ごとのテンポのわずかなゆれに引っぱられて、拍の間隔がふらつくのを防ぐ）、
  // 強さ 1 ではテンポの変化を置かない（前奏・終わり・間奏の拍の数え間違いで、ありもしない変化が入るのを防ぐ）
  const steady = locals.filter((l) => Math.abs(l.bpm / global - 1) <= 0.02).length >= 0.9 * locals.length;
  let frames = trackBeats(o, fps, steady ? [] : locals, global);
  // 曲の頭と終わりの、音のない所の拍は捨てる（拍探しは間隔に沿って続けてしまうため）
  let first = 0, last = o.length - 1;
  while (first < o.length && o[first] < 1) first++;
  while (last > 0 && o[last] < 1) last--;
  const slack = Math.round(0.25 * fps);
  frames = frames.filter((f) => f >= first - slack && f <= last + slack);
  const offset = N / 2 / fs - pad; // 区切りの真ん中の時刻（頭に足した無音の分を引く）
  // その時刻の立ち上がりの強さ（前後 2 コマ、約 ±23ms の中でいちばん強い所）
  const ev = (sec) => {
    const f = Math.round(((sec - offset) * fs) / H);
    let m = 0;
    for (let k = Math.max(0, f - 2); k <= Math.min(o.length - 1, f + 2); k++) if (o[k] > m) m = o[k];
    return m;
  };
  const times = repairBeats(regularize(frames.map((f) => (f * H) / fs + offset)), ev);
  frames = times.map((s) => Math.max(0, Math.min(o.length - 1, Math.round(((s - offset) * fs) / H))));
  let seg;
  if (steady) {
    // テンポ：いちばん長い一定の所（拍の 3 割以上）の拍から。なければ曲全体の点数から
    const runs = findRuns(times).sort((a, b) => (b.end - b.start) - (a.end - a.start));
    const L = runs[0];
    const fit = L && L.end - L.start + 1 >= 0.3 * times.length ? fitBpm(times, L.start, L.end) : 0;
    // 拍から測ったテンポが曲全体の点数のテンポと 0.8% 以上ちがうときは、拍探しが少しずつずれている（裏の音を拾うなど）ので、点数の方にする
    seg = { bpm: Math.round(fit > 0 && Math.abs(fit / global - 1) < 0.008 ? fit : global), changes: [] };
  } else seg = segment(times);
  if (!seg || !(seg.bpm > 0)) return null;
  const down = findDownbeat(frames, bands, o.length, measureBeats);
  return {
    bpm: seg.bpm,
    globalBpm: global,
    steadyBpm: steady ? seg.bpm : 0, // テンポが一定の曲のときのテンポ（強さ 1 の tempoPlan に渡す）
    beats: times,
    changes: seg.changes.map((c) => ({ ...c, time: times[c.index] })),
    // 最初の小節の頭：index 番目の拍（0 ならアウフタクトなし）。margin が小さいときは当てにならない
    downbeat: down ? { index: down.index, time: times[down.index], margin: down.margin, scores: down.scores } : null,
  };
}

// 試すとき用（Node から中を見る）
export const _internal = { monoDown, onsetEnvelope, tempogram, GRID, H };
