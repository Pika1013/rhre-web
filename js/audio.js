// Web Audio による再生・試聴・WAV書き出し。
// 発音は少し先まで予約していく方式（ルックアヘッド）なので、タイマーが多少遅れても音の時刻はずれない。

import { mapLimit } from './db.js?v=13';

const OGG_DECODER_URL = 'https://cdn.jsdelivr.net/npm/@wasm-audio-decoders/ogg-vorbis@0.1.20/dist/ogg-vorbis-decoder.min.js';
const LOOKAHEAD = 0.6; // 秒
const TICK_MS = 50;
const STALL_AHEAD = 0.5; // 秒。予定に入れる所よりこれだけ先まで、音が読み込めているか見る

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.charset = 'UTF-8';
    s.onload = res;
    s.onerror = () => rej(new Error('音声デコーダを読み込めませんでした'));
    document.head.appendChild(s);
  });
}

const isOgg = (ab) => {
  const b = new Uint8Array(ab, 0, Math.min(4, ab.byteLength));
  return b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53; // "OggS"
};

function decodeNative(ctx, ab) {
  return new Promise((res, rej) => {
    const p = ctx.decodeAudioData(ab, res, rej);
    if (p && typeof p.then === 'function') p.then(res, rej);
  });
}

// 0.5秒の無音 WAV（古い iPhone を「メディア再生中」にしておくため、<audio> で流す）。
// 流しているあいだはロック画面に再生バーが出るので、新しい iPhone（audioSession がある）では使わない
function silentWavUrl() {
  const n = 4000;
  const dv = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, 8000, true); dv.setUint32(28, 16000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  w(36, 'data'); dv.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([dv.buffer], { type: 'audio/wav' }));
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.decodeCtx = null;
    this.buffers = new Map();
    this.forceWasm = /[?&]wasm\b/.test(location.search);
    this.nativeOggFailed = false;
    this.usedWasm = false;
    this.stale = false;
    this.keepAlive = null;
    // 無音の <audio> は古い iPhone・iPad だけ（消音スイッチ対策）。iOS 17 以降は navigator.audioSession で足りる。
    // Android や PC では要らない（流すと通知に再生バーが出る）
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.useKeepAlive = appleMobile && !navigator.audioSession;
    // Apple のブラウザ（iPhone・iPad はどのブラウザも中身は Safari、Mac は Safari）
    const ua = navigator.userAgent;
    this.appleWebKit = appleMobile || (/Macintosh/.test(ua) && /AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua));
  }

  // 実際に鳴らす AudioContext。iPhone ではタップの中（unlock）で作るのが確実
  get context() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  // 読み込み時のデコード専用。音を出さないので、タップ前に作っても iPhone の再生に影響しない
  get decoder() {
    if (!this.decodeCtx) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      this.decodeCtx = OAC ? new OAC(2, 1, 48000) : this.context;
    }
    return this.decodeCtx;
  }

  get state() {
    return this.ctx ? this.ctx.state : 'none';
  }

  // タップの処理の中で（await より前に）呼ぶこと
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) { /* 未対応 */ }
    this.startKeepAlive();
    // 止まったまま戻らない状態（ホーム画面アプリでよく起きる）なら作り直す
    if (this.ctx && (this.stale || this.ctx.state === 'closed' || this.ctx.state === 'interrupted')) {
      const old = this.ctx;
      this.ctx = null;
      try { old.close(); } catch (_) { /* 済み */ }
    }
    this.stale = false;
    const ctx = this.context;
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    } catch (_) { /* 無視 */ }
    let p = null;
    try { p = ctx.resume(); } catch (_) { /* interrupted だと例外になることがある */ }
    return Promise.resolve(p).catch(() => {});
  }

  startKeepAlive() {
    if (!this.useKeepAlive) return;
    try {
      if (!this.keepAlive) {
        const a = new Audio();
        a.src = silentWavUrl();
        a.loop = true;
        a.setAttribute('playsinline', '');
        this.keepAlive = a;
      }
      clearTimeout(this.keepAliveTimer);
      const p = this.keepAlive.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* 無視 */ }
  }

  stopKeepAlive() {
    clearTimeout(this.keepAliveTimer);
    this.keepAliveTimer = setTimeout(() => this.releaseKeepAlive(), 1500);
  }

  // 一時停止だけだとロック画面に再生バーが残るので、<audio> ごと片付ける
  releaseKeepAlive() {
    clearTimeout(this.keepAliveTimer);
    const a = this.keepAlive;
    this.keepAlive = null;
    if (a) {
      try {
        a.pause();
        const u = a.src;
        a.removeAttribute('src');
        a.load();
        if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
      } catch (_) { /* 無視 */ }
    }
    try {
      if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
    } catch (_) { /* 未対応 */ }
  }

  async decode(ab) {
    const ogg = isOgg(ab);
    if (!ogg || (!this.forceWasm && !this.nativeOggFailed)) {
      try {
        return await decodeNative(this.decoder, ab.slice(0));
      } catch (e) {
        if (!ogg) throw e;
        this.nativeOggFailed = true; // 古い iOS は .ogg を読めない → WASM デコーダへ
      }
    }
    return this.decodeOggWasm(ab);
  }

  // 効果音（データベース・カスタム）を読む。Apple のブラウザが内蔵で読む .ogg は、一部の音がくずれる
  // （リズム脱毛 (3DS) の hair - pluck の 20 個のうち 4 個とリズム脱毛 (Switch) の hair - pluck が 13〜20dB 小さく別の音に、
  // 下ごしらえの catch が別の音になる。Mac の afconvert で同じになる）ので、WASM デコーダ（libvorbis。Chrome・RHRE fresh と同じ音）で読む。
  // WASM が読めないとき（オフラインで初めてなど）は内蔵で読む。曲は今までどおり（長いと WASM は時間がかかる）
  async decodeSfx(ab) {
    if (this.appleWebKit && isOgg(ab)) {
      try { return await this.decodeOggWasm(ab); } catch (_) { /* 内蔵で読む */ }
    }
    return this.decode(ab);
  }

  async decodeOggWasm(ab) {
    this.usedWasm = true;
    if (!this.wasm) {
      this.wasm = (async () => {
        await loadScript(OGG_DECODER_URL);
        const d = new window['ogg-vorbis-decoder'].OggVorbisDecoder();
        await d.ready;
        return d;
      })();
    }
    const dec = await this.wasm;
    const job = (this.wasmQueue || Promise.resolve()).then(async () => {
      const r = await dec.decodeFile(new Uint8Array(ab));
      await dec.reset();
      return r;
    });
    this.wasmQueue = job.catch(() => {});
    const r = await job;
    const len = Math.max(1, r.samplesDecoded);
    const buf = this.decoder.createBuffer(Math.max(1, r.channelData.length), len, r.sampleRate);
    r.channelData.forEach((ch, i) => buf.getChannelData(i).set(ch.subarray(0, len)));
    return buf;
  }

  // 1 つの音を読む。同じ音を同時に読もうとしたら、先に始めた分を待つ（裏で読んでいる途中の音を、すぐ要るときなど）。
  // 読めなければ false（failedSounds に入れる）
  loadSound(url, db) {
    if (this.buffers.has(url)) return Promise.resolve(true);
    this.pendingSounds ||= new Map();
    let p = this.pendingSounds.get(url);
    if (!p) {
      p = (async () => {
        try {
          this.buffers.set(url, await this.decodeSfx(await db.fetchBinary(url)));
          (this.failedSounds ||= new Set()).delete(url);
          return true;
        } catch (e) {
          (this.failedSounds ||= new Set()).add(url);
          return false;
        } finally {
          this.pendingSounds.delete(url);
        }
      })();
      this.pendingSounds.set(url, p);
    }
    return p;
  }

  async loadSounds(urls, db, onProgress) {
    const failed = [];
    let done = 0;
    await mapLimit(urls, 8, async (url) => {
      if (!(await this.loadSound(url, db))) failed.push(url);
      onProgress?.(++done, urls.length);
    });
    return failed;
  }
}

// 音の後ろに無音を足したもの（くり返しの終わりが音の長さより後ろのとき。RHRE fresh はその間を無音で鳴らす）。
// 作れないほど長いとき（10 分より長い）は null
const paddedBuffers = new WeakMap();
const PAD_MAX_SEC = 600;
function paddedBuffer(ctx, buf, sec) {
  if (!(sec > 0 && sec <= PAD_MAX_SEC)) return null;
  const frames = Math.ceil(sec * buf.sampleRate);
  let byLen = paddedBuffers.get(buf);
  if (!byLen) paddedBuffers.set(buf, (byLen = new Map()));
  let p = byLen.get(frames);
  if (!p) {
    p = ctx.createBuffer(buf.numberOfChannels, frames, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) p.getChannelData(c).set(buf.getChannelData(c));
    byLen.set(frames, p);
  }
  return p;
}

// ---------------------------------------------------------------- タイムストレッチ（高さを変えずに長さを変える）
// RHRE fresh（パソコン版）は、基準のテンポの音を FFmpeg で作り直してから鳴らす（Derivative：rubberband＝音程を変える、
// atempo＝長さを変える）。ブラウザには無いので、同じことを WSOLA（短く切った波形を、いちばん自然につながる位置を
// 探しながら重ね直す方法。atempo も同じ考え方）で作る。作った音は、元の音・テンポ・音程ごとに覚えておく
const stretchCache = new WeakMap();
export function stretchedBuffer(ctx, buf, tempo, semi = 0) {
  if (!(tempo > 0) || (Math.abs(tempo - 1) < 1e-4 && !semi)) return buf;
  const key = `${tempo.toFixed(5)}|${semi || 0}`;
  let byKey = stretchCache.get(buf);
  if (!byKey) stretchCache.set(buf, (byKey = new Map()));
  let out = byKey.get(key);
  if (out) return out;
  const p = Math.pow(2, (semi || 0) / 12);
  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
  // 音程（rubberband）は「長さを p 倍に伸ばしてから 1/p に縮める」＝長さそのままで高さが p 倍。テンポ（atempo）は長さ 1/tempo
  let res = wsola(chans, buf.sampleRate, tempo / p);
  if (p !== 1) res = res.map((ch) => resampleLinear(ch, p));
  const len = Math.max(1, Math.round(buf.length / tempo));
  out = ctx.createBuffer(chans.length, len, buf.sampleRate);
  for (let c = 0; c < chans.length; c++) out.getChannelData(c).set(res[c].length > len ? res[c].subarray(0, len) : res[c]);
  byKey.set(key, out);
  return out;
}
// 再生を始める前に、すぐ鳴るタイムストレッチの音（fromSec から toSec まで）を作っておく。
// ほかは、編集画面が空いている間に app.js が少しずつ作っておき、間に合わなければ予約するときに作る
export function prewarmStretch(ctx, events, buffers, fromSec = -Infinity, toSec = Infinity) {
  for (const ev of events) {
    if (!ev.stretch || ev.end < fromSec || ev.start > toSec) continue;
    const b = buffers.get(ev.url);
    if (b) stretchedBuffer(ctx, b, ev.stretch.tempo, ev.stretch.semi);
  }
}
// r：入力を r 倍の速さにする（出力の長さ ≒ 入力 ÷ r）。40 ミリ秒の切れ端を、前の切れ端の自然な続きにいちばん似た位置
// （元の位置の前後 12 ミリ秒）から取って、半分ずつ重ねる。最初の切れ端の前半は窓をかけない（音の立ち上がりを弱めない）
function wsola(chans, sr, r) {
  const n = chans[0].length;
  const N = Math.max(64, Math.round(sr * 0.04) & ~1);
  const H = N / 2;
  const tol = Math.round(sr * 0.012);
  const outLen = Math.ceil(n / r) + N;
  const out = chans.map(() => new Float32Array(outLen));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  let mono = chans[0];
  if (chans.length > 1) {
    mono = new Float32Array(n);
    for (const ch of chans) for (let i = 0; i < n; i++) mono[i] += ch[i] / chans.length;
  }
  const frames = Math.ceil(n / r / H) + 1;
  let prev = 0;
  for (let k = 0; k < frames; k++) {
    const o = k * H;
    const nominal = Math.round(o * r);
    let pos = nominal;
    if (k > 0) {
      const nat = prev + H; // 前の切れ端の自然な続き
      const lo = Math.max(0, nominal - tol), hi = Math.min(n - 1, nominal + tol);
      let best = -Infinity;
      const score = (q) => {
        let s = 0, e = 0;
        for (let i = 0; i < H; i += 2) {
          const a = q + i < n ? mono[q + i] : 0;
          const b = nat + i < n ? mono[nat + i] : 0;
          s += a * b;
          e += a * a;
        }
        return s / Math.sqrt(e + 1e-9);
      };
      for (let q = lo; q <= hi; q += 2) { const v = score(q); if (v > best) { best = v; pos = q; } }
      for (const q of [pos - 1, pos + 1]) if (q >= lo && q <= hi) { const v = score(q); if (v > best) { best = v; pos = q; } }
      if (best === -Infinity) pos = nominal;
    }
    for (let c = 0; c < chans.length; c++) {
      const x = chans[c], y = out[c];
      for (let i = 0; i < N && o + i < outLen; i++) {
        const j = pos + i;
        if (j >= n) break;
        y[o + i] += x[j] * (k === 0 && i < H ? 1 : win[i]);
      }
    }
    prev = pos;
  }
  return out;
}
// 長さを 1/p にする（高さが p 倍になる）
function resampleLinear(x, p) {
  const len = Math.max(1, Math.floor(x.length / p));
  const y = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i * p, j = Math.floor(t), f = t - j;
    const a = x[j] || 0, b = x[j + 1] || 0;
    y[i] = a + (b - a) * f;
  }
  return y;
}

// 1つの発音イベントを予約する（リアルタイム／オフライン共通）。
// 1つの音でうまくいかないことがあっても、ほかの音は止めない（その音だけ鳴らさない）
export function scheduleEvent(ctx, dest, buffers, ev, when, off, speed = 1) {
  try {
    return scheduleEventInner(ctx, dest, buffers, ev, when, off, speed);
  } catch (e) {
    console.warn('音を鳴らせませんでした', ev?.url, e);
    return null;
  }
}

// ピッチベンド（remix.js の bendCurve）の音程を t（リミックスの秒）の所で
function bendSemi(pts, t) {
  if (t <= pts[0].t) return pts[0].s;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].t) { const a = pts[i - 1], b = pts[i]; return b.t > a.t ? a.s + (b.s - a.s) * (t - a.t) / (b.t - a.t) : b.s; }
  }
  return pts[pts.length - 1].s;
}
// ピッチベンドのある音を途中から鳴らすとき、それまでに音の中を進んだ分（速さ 1 のときの秒）
function bendTravel(pts, t0, t1) {
  let sum = 0;
  const step = 0.005;
  for (let t = t0; t < t1; t += step) { const d = Math.min(step, t1 - t); sum += 2 ** (bendSemi(pts, t + d / 2) / 12) * d; }
  return sum;
}

function scheduleEventInner(ctx, dest, buffers, ev, when, off, speed) {
  const buf0 = buffers.get(ev.url);
  if (!buf0) return null;
  // タイムストレッチの音は、作り直した音を鳴らす（くり返しの位置などは、作り直した音の秒で見る。RHRE fresh と同じ）
  const buf = ev.stretch ? stretchedBuffer(ctx, buf0, ev.stretch.tempo, ev.stretch.semi) : buf0;
  const src = ctx.createBufferSource();
  let srcBuf = buf; // buffer は一度しか入れられないので、決めてから入れる
  const pm = ev.speedPitch ? speed : 1;
  const rate = ev.rate * pm;
  const bend = ev.bend?.length ? ev.bend : null;
  const tFrom = ev.start + Math.max(0, off); // 鳴らし始める所（リミックスの秒）
  let bufOff = ((bend ? bendTravel(bend, ev.start, tFrom) : Math.max(0, off)) / speed) * rate;
  const span = Math.max(0, ev.end - ev.start - Math.max(0, off)) / speed;
  let stopAtBuf = Infinity; // 音の中のこの位置（秒）まで来たら止める
  if (ev.loop) {
    // くり返しは RHRE fresh（Beads の SamplePlayer、LOOP_FORWARDS）と同じにする：
    // 位置が「始めと終わりの大きいほう」を越えたら「小さいほう」に戻る。音の長さより後ろは無音。
    // 始めと終わりが同じ（The☆Bon Odori の pan - C などは 1.0 秒〜1.0 秒）なら、そこで止まったままでくり返さない。
    // ブラウザは「始め ≥ 終わり」だと音の全体をくり返すので、そのまま渡すと最後に音の頭がもう一度鳴る。
    // 終わりがとても大きい（リズムお習字 (GBA) の nrr... hya! - 1 は 1e22 秒）ときは、ブロックの間に戻ってこないので、くり返さないのと同じ
    const dur = buf.duration;
    const eps = 1 / buf.sampleRate;
    const a = ev.loop.start > 0 ? ev.loop.start : 0;
    // くり返しの終わりが音の長さをほんの少し（10 ミリ秒まで）越えているだけなら、音の終わりとする。
    // データでは音の長さのつもりの値で、読み方で長さがわずかに違う。そのまま無音を足すと、くり返すたびに小さく途切れる
    // （Board Meeting のいすが回る音・Screwbot Factory のネジ巻きなど）
    const b0 = ev.loop.end > 0 ? ev.loop.end : dur;
    const b = b0 > dur && b0 - dur <= 0.01 ? dur : b0;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    bufOff = Math.min(bufOff, dur); // RHRE fresh も始める位置を音の長さまでにする
    if (bufOff >= hi - eps) bufOff = lo; // 終わりを越えたら始めへ（RHRE fresh と同じく、続きの位置ではなく始めから）
    // このブロックの間に音の中のどこまで進むか（止めない音なら終わりなし）
    const fastest = Math.max(rate, ev.rateEnd != null ? ev.rateEnd * pm : 0, bend ? rate * 2 ** (Math.max(...bend.map((p) => p.s)) / 12) : 0);
    const reach = ev.stops ? bufOff + span * fastest : Infinity;
    let padded = null;
    const noLoop = hi - lo < eps || lo >= dur - eps
      || (hi > dur + eps && (reach <= hi || !(padded = paddedBuffer(ctx, buf, hi))));
    if (noLoop) {
      // くり返す所が無い（長さ 0、音の後ろの無音だけ、またはブロックの間に戻ってこない）：
      // hi（音の長さより後ろなら音の最後）まで鳴らす
      if (bufOff >= Math.min(hi, dur) - eps) return null;
      if (hi < dur) stopAtBuf = hi;
    } else {
      if (padded) srcBuf = padded; // 音の後ろに無音を足して、そこまでくり返す
      src.loop = true;
      src.loopStart = lo;
      src.loopEnd = Math.min(hi, srcBuf.duration);
    }
  } else if (bufOff >= buf.duration) {
    return null;
  }
  src.buffer = srcBuf;
  src.playbackRate.value = rate;
  if (bend) {
    // ピッチベンド：音程の折れ線どおりに速さを変える（0.05 秒の移り変わりは、音程がまっすぐ変わるように指数でつなぐ）
    src.playbackRate.setValueAtTime(rate * 2 ** (bendSemi(bend, tFrom) / 12), when);
    for (const p of bend) {
      if (p.t <= tFrom) continue;
      src.playbackRate.exponentialRampToValueAtTime(rate * 2 ** (p.s / 12), when + (p.t - tFrom) / speed);
    }
  } else if (ev.rateEnd != null && span > 0) {
    src.playbackRate.setValueAtTime(rate, when);
    src.playbackRate.linearRampToValueAtTime(ev.rateEnd * pm, when + span);
  }
  const g = ctx.createGain();
  g.gain.value = ev.vol;
  src.connect(g);
  g.connect(dest);
  src.start(when, bufOff);
  let stopAt = ev.stops ? when + span : Infinity;
  if (stopAtBuf < Infinity) {
    // stopAtBuf に着くまでの時間（速さが変わるときは、速さを足し合わせて求める）
    const d = stopAtBuf - bufOff;
    let t = d / rate;
    if (ev.rateEnd != null && span > 0) {
      const k = (ev.rateEnd * pm - rate) / span; // 速さ(t) = rate + k t
      if (Math.abs(k) > 1e-9) {
        const disc = rate * rate + 2 * k * d;
        t = disc >= 0 ? (-rate + Math.sqrt(disc)) / k : Infinity;
        if (!(t >= 0)) t = Infinity;
      }
    }
    stopAt = Math.min(stopAt, when + t);
  }
  if (stopAt < Infinity) src.stop(stopAt);
  src.onended = () => { try { g.disconnect(); } catch (_) { /* 済み */ } };
  src.fade = g; // 途中で止めるとき、すぐ小さくするため（Player.editEntities）
  return src;
}

// メトロノーム（RHRE fresh と同じ）：拍子の拍（下の数で数える。6/8 なら 0.5 拍）が変わるたびに鳴らす。
// 0 拍目より前は 1 拍ごと。音はデータベースの countInEn/cowbell で、小節の頭は 1.5 倍・それ以外は 1.1 倍の速さ、音量 1.25
function tsAtBeat(remix, beat) {
  let ts = null;
  for (const t of remix.timeSignatures) { if (t.beat <= beat + 1e-9) ts = t; else break; }
  return ts;
}
function metroPart(remix, beat) {
  if (beat < 0) return -1;
  const ts = tsAtBeat(remix, beat);
  if (!ts) return -1;
  return Math.floor((((beat - ts.beat) / (4 / (ts.unit || 4))) + 1e-9) % ts.perMeasure);
}
// beat 以降で最初に鳴らす拍
function metroTickAtOrAfter(remix, beat) {
  if (beat <= 0) return Math.min(0, Math.ceil(beat - 1e-9));
  const ts = tsAtBeat(remix, beat);
  if (!ts) return Math.ceil(beat - 1e-9);
  const nf = 4 / (ts.unit || 4);
  let next = ts.beat + Math.ceil((beat - ts.beat) / nf - 1e-9) * nf;
  for (const t of remix.timeSignatures) if (t.beat > beat + 1e-9 && t.beat < next) { next = t.beat; break; }
  return next;
}
// beat 以前で、少し前（拍子の下の数が 1 でも 1 拍ぶんの間隔より前）から数え始める拍。裏拍は拍と次の拍のまん中で鳴らすので、
// 今より少し前の拍から見ないと、今より後ろの裏拍を飛ばしてしまう（前の分は metroFrom で飛ばす）
function metroTickBefore(remix, beat) {
  return metroTickAtOrAfter(remix, beat - 4);
}
function scheduleCowbell(ctx, dest, buf, when, accent) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = accent ? 1.5 : 1.1;
  const g = ctx.createGain();
  g.gain.value = 1.25;
  src.connect(g);
  g.connect(dest);
  src.start(when);
  src.onended = () => { try { g.disconnect(); } catch (_) { /* 済み */ } };
}

// カウベルが読めなかったときの代わりの音
function scheduleClick(ctx, dest, when, accent) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = accent ? 1760 : 1320;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(0.35, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g);
  g.connect(dest);
  o.start(when);
  o.stop(when + 0.06);
}

// RHRE fresh（libGDX＋JLayer）は mp3 の先頭にある情報フレーム（LAME タグ）と、エンコーダ・デコーダの空白を
// 取り除かずに読むので、ブラウザ（それらを取り除く）より少し遅れて鳴る。同じ .rhref で同じ聞こえ方にするため、
// その差（秒）を求めて、こちらでも音楽をその分だけ遅らせる。mp3 以外や、タグのない mp3 は差がない
export function rhreMusicLeadIn(bytes, buf) {
  try {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    // ogg・wav・flac・m4a は対象外
    const magic = String.fromCharCode(...b.subarray(0, 4));
    if (['OggS', 'RIFF', 'fLaC'].includes(magic) || String.fromCharCode(...b.subarray(4, 8)) === 'ftyp') return 0;
    let i = 0;
    if (magic.startsWith('ID3')) i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
    const i0 = i;
    const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
    const BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
    const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
    let frames = 0, sr = 0, spf = 0, info = false, delay = null, pad = null, guard = 0;
    while (i + 4 <= b.length && guard++ < 2000000) {
      if (b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) { i++; continue; }
      const ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3;
      const bri = b[i + 2] >> 4, sri = (b[i + 2] >> 2) & 3, padb = (b[i + 2] >> 1) & 1;
      if (layer !== 1 || bri === 0 || bri === 15 || sri === 3 || ver === 1) { i++; continue; }
      const rate = SR[ver][sri];
      const len = Math.floor(((ver === 3 ? 144 : 72) * (ver === 3 ? BR1 : BR2)[bri] * 1000) / rate) + padb;
      if (len < 24) { i++; continue; }
      if (!frames) {
        if (i - i0 > 4096) return 0; // 最初のフレームが見つからない：mp3 ではなさそう
        sr = rate; spf = ver === 3 ? 1152 : 576;
        const seg = b.subarray(i, Math.min(b.length, i + len));
        const str = String.fromCharCode(...seg.subarray(0, Math.min(seg.length, 200)));
        const k = Math.max(str.indexOf('Xing'), str.indexOf('Info'));
        if (k >= 0) {
          info = true;
          const lt = k + 120;
          const tag = String.fromCharCode(...seg.subarray(lt, lt + 4));
          if (['LAME', 'Lavf', 'Lavc', 'GOGO'].includes(tag) && seg.length >= lt + 24) {
            delay = (seg[lt + 21] << 4) | (seg[lt + 22] >> 4);
            pad = ((seg[lt + 22] & 0x0F) << 8) | seg[lt + 23];
          }
        }
      }
      frames++;
      i += len;
    }
    if (!frames || !info || !buf) return 0;
    // ブラウザがどこまで取り除いたかを、読み込んだ長さから見分ける
    const dec = (buf.length * sr) / buf.sampleRate;
    const cands = [
      { len: frames * spf, lead: 0 },                // 何も取り除いていない（RHRE fresh と同じ）
      { len: (frames - 1) * spf, lead: spf },        // 情報フレームだけ飛ばした
    ];
    if (delay != null) cands.push({ len: (frames - 1) * spf - delay - pad, lead: spf + delay + 529 }); // 空白も取り除いた
    cands.sort((x, y) => Math.abs(x.len - dec) - Math.abs(y.len - dec));
    return cands[0].lead / sr;
  } catch (_) {
    return 0;
  }
}

// RHRE fresh（Beads の BiquadFilter）と同じ 2 次のベッセルフィルタ。係数も同じ式
function besselFilter(ctx, type, freq) {
  const w = Math.tan((Math.PI * freq) / ctx.sampleRate);
  if (type === 'lp') {
    const b0 = 3 * w * w;
    return ctx.createIIRFilter([b0, 2 * b0, b0], [1 + 3 * w + b0, -2 + 2 * b0, 1 - 3 * w + b0]);
  }
  const w2 = w * w;
  return ctx.createIIRFilter([3, -6, 3], [w2 + 3 * w + 3, 2 * w2 - 6, w2 - 3 * w + 3]);
}

// Music Distortion（DJ School）：その範囲（始まりから終わりまで、両端を含む）だけ、音楽を細い音にする。
// RHRE fresh と同じく、高域通過 1500Hz → 低域通過 1000Hz → 1.5 倍に切り替える。範囲がなければそのままつなぐ
function connectDistortion(ctx, input, dest, remix, ctxStart, fromSec, speed) {
  const ents = remix.entities.filter((e) => e.type === 'musicDistortEntity');
  if (!ents.length || !ctx.createIIRFilter) { input.connect(dest); return; }
  const T = remix.tempo;
  // 重なる範囲はまとめる（秒）
  const spans = ents.map((e) => [T.b2s(e.beat), T.b2s(e.beat + e.width)]).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of spans) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e); else merged.push([s, e]);
  }
  const dry = ctx.createGain(), wet = ctx.createGain();
  const hp = besselFilter(ctx, 'hp', 1500), lp = besselFilter(ctx, 'lp', 1000);
  input.connect(dry); dry.connect(dest);
  input.connect(hp); hp.connect(lp); lp.connect(wet); wet.connect(dest);
  const set = (on, at) => {
    dry.gain.setValueAtTime(on ? 0 : 1, at);
    wet.gain.setValueAtTime(on ? 1.5 : 0, at);
  };
  const inside = merged.some(([s, e]) => fromSec >= s && fromSec <= e);
  set(inside, ctxStart);
  for (const [s, e] of merged) {
    if (s > fromSec) set(true, ctxStart + (s - fromSec) / speed);
    if (e > fromSec) set(false, ctxStart + (e - fromSec) / speed);
  }
}

function scheduleMusic(ctx, dest, remix, musicBuf, ctxStart, fromSec, speed = 1) {
  if (!musicBuf) return null;
  const src = ctx.createBufferSource();
  src.buffer = musicBuf;
  src.playbackRate.value = speed;
  const g = ctx.createGain();
  // 始めの音量：始める位置の「ほんの少し後」の音量にする。RHRE fresh は毎コマ「その拍より前の変更点」で決めるので、
  // 始める位置ちょうど（0 拍目など）にある変更点も、再生が少し進めばすぐ効く。ここでは最初にまとめて予約するので、
  // 少し後で見ないと、その変更点が始めの音量にも下の予約にも入らず、100% のまま流れてしまう（v1.14.0 まで）
  const startBeat = remix.tempo.s2b(fromSec) + 1e-4;
  g.gain.setValueAtTime(remix.musicVolumeAt(startBeat), ctxStart);
  const startT = remix.tempo.b2s(startBeat);
  for (const p of remix.musicVolumeAutomation()) {
    if (p.t <= startT) continue;
    const at = ctxStart + (p.t - fromSec) / speed;
    if (p.ramp) g.gain.linearRampToValueAtTime(p.v, at);
    else g.gain.setValueAtTime(p.v, at);
  }
  src.connect(g);
  connectDistortion(ctx, g, dest, remix, ctxStart, fromSec, speed);
  // RHRE fresh と同じ聞こえ方にするための遅れ（mp3 のとき）
  const off = fromSec - (remix.musicStartSec + (musicBuf.rhreLeadIn || 0));
  if (off >= 0) {
    if (off >= musicBuf.duration) return null;
    src.start(ctxStart, off);
  } else {
    src.start(ctxStart - off / speed, 0);
  }
  return src;
}

export class Player {
  constructor(engine) {
    this.engine = engine;
    this.playing = false;
    this.metronome = false;
    this.metroOff = false; // 裏拍で鳴らす（v1.57.0）
    this.metroFrom = 0; // ここ（秒）より前のメトロノームの音は、もう予定に入れた（または鳴らさない）
    this.visual = [];
    this.onEnd = null;
    this.speed = 1;
    this.speedSetting = 1;
  }

  // 表拍・裏拍を切り替える。再生中なら、まだ予定に入れていない所から、新しいほうで鳴らす
  setMetroOff(on) {
    this.metroOff = !!on;
    if (this.playing && this.remix) this.metroBeat = metroTickBefore(this.remix, this.remix.tempo.s2b(this.metroFrom));
  }

  get time() {
    if (!this.playing) return this.pausedAt ?? 0;
    return this.t0 + (this.engine.context.currentTime - this.ctxT0) * this.speed;
  }

  start(remix, musicBuf, fromSec) {
    this.stop();
    const ctx = this.engine.context;
    this.remix = remix;
    this.events = remix.buildSoundEvents();
    prewarmStretch(ctx, this.events, this.engine.buffers, fromSec, fromSec + 1.5);
    this.out = ctx.createGain();
    this.out.connect(this.engine.master);
    this.ctxT0 = ctx.currentTime + 0.08;
    this.t0 = fromSec;
    this.speed = Math.max(0.1, Number(this.speedSetting) || 1);
    // End Remix を置いていなければ、止めるまでずっと進む（デスクトップ版と同じ）
    this.endSec = remix.hasEndEntity ? remix.durationSec : Infinity;
    this.sources = [];
    this.live = []; // ブロックの音で、予定に入れたもの・鳴っているもの { ev, src, when }（再生中にブロックが変わったら止めるため）
    this.visual = [];
    this.horizon = fromSec; // ここ（秒）より前の音は、もう予定に入れた
    for (const ev of this.events) {
      if (ev.start < fromSec && ev.end > fromSec) {
        const s = scheduleEvent(ctx, this.out, this.engine.buffers, ev, this.ctxT0, fromSec - ev.start, this.speed);
        if (s) { this.sources.push(s); this.live.push({ ev, src: s, when: this.ctxT0 }); }
      }
    }
    let lo = 0, hi = this.events.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.events[m].start < fromSec) lo = m + 1; else hi = m; }
    this.idx = lo;
    this.metroFrom = fromSec;
    this.metroBeat = metroTickBefore(remix, remix.tempo.s2b(fromSec));
    const m = scheduleMusic(ctx, this.out, remix, musicBuf, this.ctxT0, fromSec, this.speed);
    if (m) this.sources.push(m);
    this.playing = true;
    this.pausedAt = null;
    this.tick();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  tick() {
    if (!this.playing) return;
    const ctx = this.engine.context;
    const now = this.time;
    const horizon = now + LOOKAHEAD * this.speed;
    const ev = this.events;
    // 少し先までの音がまだ読み込めていない（開いたときに裏で読んでいる途中）：そこで止めて、読み込めたら続きから（app.js の onStall）
    if (this.isReady && this.onStall) {
      const ahead = horizon + STALL_AHEAD * this.speed;
      for (let i = this.idx; i < ev.length && ev[i].start < ahead; i++) {
        if (ev[i].start <= this.endSec && !this.isReady(ev[i].url)) { this.onStall(now); return; }
      }
    }
    while (this.idx < ev.length && ev[this.idx].start < horizon) {
      const e = ev[this.idx++];
      if (e.start > this.endSec) continue;
      const when = this.ctxT0 + (e.start - this.t0) / this.speed;
      const s = scheduleEvent(ctx, this.out, this.engine.buffers, e, when, 0, this.speed);
      if (s) { this.sources.push(s); this.live.push({ ev: e, src: s, when }); }
      if (e.ent) this.visual.push({ t: e.start, ent: e.ent, leaf: e.leaf });
    }
    this.horizon = Math.max(this.horizon, horizon);
    if (this.metronome) {
      // 裏拍のときは、拍と次の拍のまん中で鳴らす（スウィングのときは拍から秒にするときにずれる）。高い音は小節の頭の拍のあと
      const T = this.remix.tempo;
      for (let n = 0; n < 512; n++) {
        const b = this.metroBeat;
        const next = metroTickAtOrAfter(this.remix, b + 1e-6);
        const at = T.b2s(this.metroOff ? (b + next) / 2 : b);
        if (at >= horizon) break;
        this.metroBeat = next;
        if (at < this.metroFrom - 1e-6) continue;
        this.metroFrom = at + 1e-6;
        const when = this.ctxT0 + (at - this.t0) / this.speed;
        const accent = metroPart(this.remix, b) === 0;
        const buf = this.metronomeUrl && this.engine.buffers.get(this.metronomeUrl);
        if (buf) scheduleCowbell(ctx, this.out, buf, when, accent);
        else scheduleClick(ctx, this.out, when, accent);
      }
    } else {
      this.metroFrom = Math.max(this.metroFrom, horizon);
      this.metroBeat = metroTickBefore(this.remix, this.remix.tempo.s2b(horizon));
    }
    if (this.sources.length > 400) this.sources = this.sources.slice(-200);
    if (this.live.length > 300) this.live = this.live.filter((x) => x.ev.end > now - 1);
    if (now >= this.endSec + 0.05) {
      const cb = this.onEnd;
      this.stop();
      cb?.();
    }
  }

  // 再生中に、ほかの人がブロックを置いた・変えた・消したとき（みんなで編集）：そのブロックの音だけを作り直す。
  // changed は置いた・変えたブロック、removed は消したブロック。予定に入れた音と鳴っている途中の音はやめて（鳴っていればすぐ小さくして止める）、
  // 新しい音は今より後ろの分を鳴らす（長い音が途中なら途中から。再生を途中から始めたときと同じ）。ほかのブロックの音はそのまま
  editEntities(changed, removed) {
    if (!this.playing || !this.remix) return;
    // ピッチベンドが変わったら、bend の音（pitchBending）のブロックも作り直す
    if ([...changed, ...removed].some((e) => e.type === 'pitchBenderEntity')) {
      changed = new Set(changed);
      for (const e of this.remix.entities) if (this.remix.usesPitchBending(e)) changed.add(e);
    }
    const touched = new Set([...changed, ...removed]);
    if (!touched.size) return;
    const ctx = this.engine.context;
    const ct = ctx.currentTime;
    this.live = this.live.filter((x) => {
      if (!touched.has(x.ev.ent)) return true;
      try {
        if (x.when > ct + 0.005) x.src.stop(); // まだ鳴っていない：鳴らさない
        else { x.src.fade?.gain.setTargetAtTime(0, ct, 0.008); x.src.stop(ct + 0.06); }
      } catch (_) { /* もう止まっている */ }
      return false;
    });
    this.visual = this.visual.filter((v) => !touched.has(v.ent));
    const now = this.time;
    const horizon = Math.max(this.horizon ?? now, now);
    const fresh = this.remix.buildSoundEventsOf([...changed].filter((e) => this.remix.entities.includes(e)));
    prewarmStretch(ctx, fresh, this.engine.buffers, now, now + 1.5);
    const later = [];
    for (const e of fresh) {
      if (e.start >= horizon) { later.push(e); continue; }
      if (e.end <= now || e.start > this.endSec) continue;
      const at = Math.max(e.start, now + 0.03 * this.speed); // 今より少しだけ後ろから
      const when = this.ctxT0 + (at - this.t0) / this.speed;
      const s = scheduleEvent(ctx, this.out, this.engine.buffers, e, when, at - e.start, this.speed);
      if (s) { this.sources.push(s); this.live.push({ ev: e, src: s, when }); }
      if (e.ent && e.start >= now) this.visual.push({ t: e.start, ent: e.ent, leaf: e.leaf });
    }
    this.visual.sort((a, b) => a.t - b.t);
    // まだ予定に入れていない音を、入れ替える
    this.events = this.events.slice(this.idx).filter((e) => !touched.has(e.ent)).concat(later).sort((a, b) => a.start - b.start);
    this.idx = 0;
    this.endSec = this.remix.hasEndEntity ? this.remix.durationSec : Infinity; // End Remix が置かれた・消されたとき
  }

  // 発音した瞬間のエンティティを返す（画面の点滅用）
  takeVisual(now) {
    const hit = [];
    while (this.visual.length && this.visual[0].t <= now) hit.push(this.visual.shift());
    return hit;
  }

  stop() {
    if (!this.playing && !this.out) return;
    clearInterval(this.timer);
    const now = this.engine.ctx ? this.engine.ctx.currentTime : 0;
    if (this.out) {
      try {
        this.out.gain.setValueAtTime(this.out.gain.value, now);
        this.out.gain.linearRampToValueAtTime(0, now + 0.03);
      } catch (_) { /* 済み */ }
      const out = this.out;
      const srcs = this.sources || [];
      setTimeout(() => {
        for (const s of srcs) { try { s.stop(); } catch (_) { /* 済み */ } }
        try { out.disconnect(); } catch (_) { /* 済み */ }
      }, 60);
    }
    this.out = null;
    this.sources = [];
    this.playing = false;
  }

  pause() {
    const t = this.time;
    this.stop();
    this.pausedAt = t;
  }
}

// ピッカーの試聴（同時に1つだけ）
export class Previewer {
  constructor(engine) { this.engine = engine; this.out = null; }
  play(events) {
    this.stop();
    const ctx = this.engine.context;
    prewarmStretch(ctx, events, this.engine.buffers);
    this.out = ctx.createGain();
    this.out.connect(this.engine.master);
    const t0 = ctx.currentTime + 0.05;
    for (const e of events) scheduleEvent(ctx, this.out, this.engine.buffers, e, t0 + e.start, 0);
  }
  stop() {
    if (this.out) { try { this.out.disconnect(); } catch (_) { /* 済み */ } }
    this.out = null;
  }
}

// 書き出しの終わり：End Remix があればそこでぴったり終わる。なければ最後の音の 1 秒あとまで（余韻を残す）
export function mixEndSec(remix) {
  return remix.hasEndEntity ? remix.durationSec : remix.durationSec + 1.0;
}

// 再生開始位置から最後までを WAV に書き出す
export async function renderWav(engine, remix, musicBuf, fromSec) {
  return encodeWav(await renderMix(engine, remix, musicBuf, fromSec));
}

// 再生開始位置から最後（End Remix か最後の音）の 1 秒後までを、計算で一気に鳴らした音（WAV と動画で使う）。
// opts.tail：終わりのあとに足す秒数（動画で End Remix のあとに待つ分。鳴っている効果音の余韻はそのまま残す）
// opts.stopMusicAt：この秒で音楽を止める（End Remix で再生が止まるのと同じ）
export async function renderMix(engine, remix, musicBuf, fromSec, sr = 44100, opts = {}) {
  const toSec = mixEndSec(remix) + (opts.tail || 0);
  const length = Math.max(1, Math.ceil((toSec - fromSec) * sr));
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(2, length, sr);
  const events = remix.buildSoundEvents();
  for (const ev of events) {
    if (ev.start > remix.durationSec) continue;
    if (ev.start < fromSec) {
      if (ev.end > fromSec) scheduleEvent(octx, octx.destination, engine.buffers, ev, 0, fromSec - ev.start);
    } else {
      scheduleEvent(octx, octx.destination, engine.buffers, ev, ev.start - fromSec, 0);
    }
  }
  const music = scheduleMusic(octx, octx.destination, remix, musicBuf, 0, fromSec);
  if (music && opts.stopMusicAt != null && opts.stopMusicAt > fromSec) {
    try { music.stop(opts.stopMusicAt - fromSec); } catch (_) { /* 止められないときはそのまま */ }
  }
  return octx.startRendering();
}

function encodeWav(buf) {
  const ch = Math.min(2, buf.numberOfChannels);
  const n = buf.length;
  const data = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE');
  w(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
  data.setUint32(24, buf.sampleRate, true); data.setUint32(28, buf.sampleRate * ch * 2, true);
  data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
  w(36, 'data'); data.setUint32(40, n * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, i) => buf.getChannelData(i));
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, chans[c][i]));
      data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([data.buffer], { type: 'audio/wav' });
}

// 曲の頭の無音を飛ばして、音が鳴り始める位置（秒）を返す
export function detectOnset(buf) {
  const n = buf.length;
  const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  let peak = 0;
  for (const d of chans) for (let i = 0; i < n; i += 8) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
  if (peak <= 0) return 0;
  const thr = Math.max(0.003, peak * 0.03);
  for (let i = 0; i < n; i++) {
    for (const d of chans) {
      if (Math.abs(d[i]) > thr) return Math.max(0, i - Math.round(buf.sampleRate * 0.003)) / buf.sampleRate;
    }
  }
  return 0;
}
