// 音を聞いて合わせるタイミング調整（v1.28.0。本人の希望で、リズムゲームのテレビの調整画面に似せた見た目と言葉）。
// 「1・2・3・4」をくり返し鳴らし、4 の音に合わせて押してもらう。押した時刻と 4 の音の時刻の差を集めて、
// そろったらプレイアロングのタイミング調整（ボタン：paOffset、タッチ：paTouchOffset）に入れる。
// 押した時刻の測り方は、プレイアロングの判定（app.js の paTime）と同じ：押したときの AudioContext の時刻から、
// ブラウザが知っている出力の遅れ（outputLatency・baseLatency）を引く。なので、ここで出た差をそのまま調整の値にすれば、
// 同じように押したときの判定のずれが 0 になる。
import { t } from './i18n.js?v=106';

const BEAT = 0.5; // 1 拍（秒）。テンポ 120
const LEAD = 1.2; // 開いてから最初の「1」まで（秒）
const AHEAD = 0.25; // 音はこれだけ先まで予定に入れる（秒）
const EARLY = 0.25, LATE = 0.4; // 4 の音の 0.25 秒前〜0.4 秒後に押したものだけ数える（1・2・3 で押したものは数えない）
const LAST = 8; // 最後の 8 回のうち
const KEEP = 6; // 6 回以上が
const NEAR = 0.05; // 真ん中（中央値）から 0.05 秒以内で、
const SPREAD = 0.09; // 早い・遅いの差が 0.09 秒の中にそろったら OK
const GIVE_UP = 20; // 20 回くり返してもそろわなければ、数え直す
const LIMIT = 300; // 調整の値は ±300ms（設定のつまみと同じ）
const WAIT = 0.5; // 文が変わってから、次へ進めるまで（秒。リズムで押した続きで飛ばさないように）

const $ = (id) => document.getElementById(id);
const BTN_KEYS = new Set(['KeyJ', 'Space', 'Enter', 'NumpadEnter']);

let cur = null; // 開いている調整
export const calibState = () => cur; // 試すとき用（?debug で import して中を見る）

// ---------------------------------------------------------------- 音（効果音のデータベースを使わず、その場で作る）
// 1・2・3 は低い「ポ」、4 は 1 オクターブ高い「ピ」、拍の間に小さな「チッ」（v1.29.1 で入れ替え。本人「1,2,3と4の時の音を逆にして欲しい」）
function tone(ctx, dest, when, freq, len, vol, type) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, when + len);
  o.connect(g);
  g.connect(dest);
  o.start(when);
  o.stop(when + len + 0.02);
  return o;
}
let noiseBuf = null;
function tick(ctx, dest, when) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.05), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(0.12, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
  s.connect(f);
  f.connect(g);
  g.connect(dest);
  s.start(when);
  return s;
}
function playBeat(ctx, dest, when, n) {
  return n === 4 ? tone(ctx, dest, when, 1318.51, 0.12, 0.4, 'sine') : tone(ctx, dest, when, 659.26, 0.22, 0.55, 'triangle');
}

// ---------------------------------------------------------------- 数えて決める
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// 最後の 8 回がそろっていれば、その平均（秒）。そろっていなければ null
export function settle(samples) {
  if (samples.length < LAST) return null;
  const last = samples.slice(-LAST);
  const m = median(last);
  const kept = last.filter((d) => Math.abs(d - m) <= NEAR);
  if (kept.length < KEEP) return null;
  if (Math.max(...kept) - Math.min(...kept) > SPREAD) return null;
  return kept.reduce((s, d) => s + d, 0) / kept.length;
}
export const toOffsetMs = (sec) => Math.max(-LIMIT, Math.min(LIMIT, Math.round(sec * 100) * 10));

// ---------------------------------------------------------------- ウィンドウ
// kind：'button'（A ボタン・キー）か 'touch'（画面のタッチ・クリック）。onDone(ms) で値を入れる
export function openCalibration({ engine, kind, visualLag = () => 0, onDone }) {
  if (cur) cur.close();
  const ctx = engine.context;
  const out = ctx.createGain();
  out.connect(engine.master || ctx.destination);
  const touch = kind === 'touch';
  const st = {
    kind, phase: 'intro', startAt: 0, k: 0, sources: [], vis: [], fours: [], used: new Set(),
    samples: [], cycles: 0, textAt: 0, timers: [], raf: 0, sched: 0, closed: false, retryTimer: 0,
  };
  cur = st;

  const modal = $('calibModal');
  const stage = $('calibStage');
  const nums = [...modal.querySelectorAll('.cn')];
  const aBtn = $('calibA');
  const name = touch ? t('タッチのタイミング調整') : t('ボタンのタイミング調整');
  $('calibTitle').textContent = name;
  $('calibHint').textContent = touch
    ? t('画面のどこをタッチしてもかまいません（パソコンではクリック）。')
    : t('右下の A か、J キー・スペースキーで押せます。');
  aBtn.hidden = touch;
  const badge = '<span class="kb a">A</span>';
  const ask = () => (touch ? t('4 の音に合わせて、画面をタッチしてネ。') : t('4 の音に合わせて {a} を押してネ。', { a: badge }));

  // 文を出す（next：押すと次へ進む文なら、少し待ってから ▼ を出す）
  function say(html, sub = '', next = false) {
    $('calibText').innerHTML = html;
    $('calibSub').textContent = sub;
    $('calibSub').hidden = !sub;
    $('calibNext').hidden = true;
    st.textAt = performance.now();
    if (next) st.timers.push(setTimeout(() => { if (!st.closed) $('calibNext').hidden = false; }, WAIT * 1000));
  }

  function flash(n) {
    const el = nums[n - 1];
    if (!el?.animate) return;
    const lit = n === 4 ? '#eb74a9' : '#73ea00';
    el.animate([
      { transform: 'scale(1.22)', backgroundColor: lit },
      { transform: 'scale(1.12)', backgroundColor: lit, offset: 0.45 },
      { transform: 'scale(1)' },
    ], { duration: 120, easing: 'linear' });
  }

  // 音を少し先まで予定に入れる
  function schedule() {
    if (st.phase !== 'count' || st.closed) return;
    const now = ctx.currentTime;
    // 裏に回っていたなどで遅れたら、次の「1」からやり直す（たまった分を一度に鳴らさない）
    if (st.startAt + st.k * BEAT < now + 0.03) {
      const cyc = Math.floor((now + 0.3 - st.startAt) / (BEAT * 4)) + 1;
      st.k = cyc * 4;
    }
    while (st.startAt + st.k * BEAT < now + AHEAD) {
      const when = st.startAt + st.k * BEAT;
      const n = (st.k % 4) + 1;
      st.sources.push({ src: playBeat(ctx, out, when, n), when });
      st.sources.push({ src: tick(ctx, out, when + BEAT / 2), when: when + BEAT / 2 });
      st.vis.push({ when, n });
      if (n === 4) st.fours.push(when);
      st.k++;
    }
    if (st.sources.length > 64) st.sources = st.sources.filter((s) => s.when > now - 1);
    if (st.fours.length > 16) st.fours = st.fours.slice(-8);
  }

  // 丸を光らせる（聞こえる音に合わせて、設定の「画面の遅れ」の分だけ遅らせる。編集画面と同じ）
  function frame() {
    if (st.closed) return;
    const now = ctx.currentTime - visualLag();
    while (st.vis.length && st.vis[0].when <= now) {
      const v = st.vis.shift();
      if (now - v.when < 0.15) flash(v.n);
      if (v.n === 4) onFour();
    }
    st.raf = requestAnimationFrame(frame);
  }

  // 4 が鳴り終わるごとに数える。そろわないまま何度もくり返したら、数え直す
  function onFour() {
    if (st.phase !== 'count') return;
    st.cycles++;
    if (st.cycles >= GIVE_UP) {
      st.cycles = 0;
      st.samples = [];
      say(t('ずれがバラバラみたい…。4 の音をよく聞いて、もう一度押してネ。'));
      clearTimeout(st.retryTimer);
      st.retryTimer = setTimeout(() => { if (st.phase === 'count' && !st.closed) say(ask()); }, BEAT * 8 * 1000);
    }
  }

  function startCount() {
    if (st.closed) return;
    st.phase = 'count';
    st.startAt = Math.max(ctx.currentTime + 0.1, st.startAt);
    st.k = 0;
    schedule();
    st.sched = setInterval(schedule, 25);
  }

  // 押した（数えている間）
  function press() {
    const tNow = ctx.currentTime - (Number(ctx.outputLatency) || 0) - (Number(ctx.baseLatency) || 0);
    let best = null;
    for (const f of st.fours) {
      const d = tNow - f;
      if (d < -EARLY || d > LATE || st.used.has(f)) continue;
      if (!best || Math.abs(d) < Math.abs(best.d)) best = { f, d };
    }
    if (!best) return;
    st.used.add(best.f);
    st.samples.push(best.d);
    const r = settle(st.samples);
    if (r != null) finish(r);
  }

  function finish(sec) {
    st.phase = 'done';
    clearInterval(st.sched);
    clearTimeout(st.retryTimer);
    // まだ鳴っていない音はやめる
    const now = ctx.currentTime;
    for (const s of st.sources) if (s.when > now) { try { s.src.stop(); } catch (_) { /* 済み */ } }
    st.vis = st.vis.filter((v) => v.when <= now);
    const ms = toOffsetMs(sec);
    onDone?.(ms);
    st.timers.push(setTimeout(() => {
      if (st.closed) return;
      st.phase = 'ok';
      say(t('調整OK！'), t('{name}を {v} にしました', { name, v: `${ms}ms` }), true);
    }, 350));
  }

  // 「調整OK！」のあと：押すたびに次の文、最後に閉じる
  function advance() {
    if ((performance.now() - st.textAt) / 1000 < WAIT) return;
    if (st.phase === 'ok') { st.phase = 'note'; say(t('イヤホンやスピーカーによって ずれ方がちがうから\nヘンだな～と思ったら また調整してみてネ。'), '', true); }
    else if (st.phase === 'note') { st.phase = 'bye'; say(t('では もどりまーす！'), '', true); }
    else if (st.phase === 'bye') st.close();
  }

  function input(fromKey) {
    if (st.phase === 'count') { if (!(touch && fromKey)) press(); }
    else if (st.phase === 'ok' || st.phase === 'note' || st.phase === 'bye') advance();
  }

  // キー：数えている間はボタンのときだけ数える。ほかのキーはアプリに渡さない（スペースで再生などを止める）
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); st.close(); return; }
    if (!BTN_KEYS.has(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!touch) aBtn.classList.add('down-now');
    input(true);
  };
  const onKeyUp = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (BTN_KEYS.has(e.code)) aBtn.classList.remove('down-now');
  };
  // 画面を押す（✕ は除く）。ボタンの調整でも、画面のどこを押しても A と同じに数える
  const onDown = (e) => {
    if (e.target.closest('#calibX')) return;
    e.preventDefault();
    if (e.target.closest('#calibA')) aBtn.classList.add('down-now');
    input(false);
  };
  const onUp = () => aBtn.classList.remove('down-now');
  const noTouch = (e) => { if (!e.target.closest('#calibX')) e.preventDefault(); };

  st.close = () => {
    if (st.closed) return;
    st.closed = true;
    st.phase = 'closed';
    clearInterval(st.sched);
    clearTimeout(st.retryTimer);
    for (const id of st.timers) clearTimeout(id);
    cancelAnimationFrame(st.raf);
    const now = ctx.currentTime;
    for (const s of st.sources) if (s.when > now) { try { s.src.stop(); } catch (_) { /* 済み */ } }
    setTimeout(() => { try { out.disconnect(); } catch (_) { /* 済み */ } }, 400);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKeyUp, true);
    modal.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    modal.removeEventListener('touchstart', noTouch);
    $('calibX').removeEventListener('click', st.close);
    modal.hidden = true;
    if (cur === st) cur = null;
  };

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKeyUp, true);
  modal.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  modal.addEventListener('touchstart', noTouch, { passive: false });
  $('calibX').addEventListener('click', st.close);

  // 開く：文を出して、少ししてから数え始める（押したボタンにフォーカスが残ると、スペースで押されてしまうので外す）
  document.activeElement?.blur?.();
  modal.hidden = false;
  stage.focus?.({ preventScroll: true });
  say(ask());
  st.startAt = ctx.currentTime + LEAD;
  st.timers.push(setTimeout(startCount, Math.max(0, LEAD - 0.4) * 1000));
  st.raf = requestAnimationFrame(frame);
  return st;
}
