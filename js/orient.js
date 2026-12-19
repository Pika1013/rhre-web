// 横向きに固定する（v1.39.0）
// iPhone などは、ページから画面の向きを止められない（manifest の orientation も screen.orientation.lock も効かない）。
// 寝転んだときなどにスマホが縦向きになったら、ページ全体（body）を 90° 回して、横向きのまま見えるようにする。
// ・回す向きは、その前の横向き（左右どちらか）と同じに見えるように。横向きどうしの入れ替わりは今までどおりスマホに合わせる
// ・回している間は、指の位置（clientX・clientY）・要素の位置（getBoundingClientRect）・画面の幅と高さ（innerWidth・innerHeight）を、
//   回したあとの横向きの値で返す。アプリのほかの所は、何も変えずに横向きとして計算できる
// ・CSS は html.land-rot（回している）・html.rot90・html.rot-90 と、--rw・--rh（本当の画面の幅・高さ）、--sa-t など（回した向きの安全な余白）を使う
// ・スマホ（指で触り、画面の短いほうが 600 未満）だけ。パソコン・iPad や、横向きのまま画面が縦長のとき（画面分割など）は回さない
// ・iPhone のホーム画面のアプリは、スマホの向き（左右どちらの横向きか）をページに教えない（いつも縦の 0）。
//   そのときは前に選んだ向き（はじめは 90）で回し、回したときに「上下を入れ替える」を出す（app.js の #flipBar）
// ・キーボードはページを回しても縦向きで出る。回している間に文字を入れるときは、画面の上に縦向きの入力欄（#kbPanel）を出す（下の「文字を入れるとき」）
(() => {
  const root = document.documentElement;
  // 古いブラウザ（iOS 15 まで など）は @container を知らない。index.html の CSS を、画面の大きさで決める形（@media）に戻し、回さない
  if (!window.CSS?.supports?.('container-type', 'size')) {
    root.classList.add('old-css');
    const st = document.currentScript?.previousElementSibling;
    if (st?.tagName === 'STYLE') {
      st.textContent = st.textContent.replace(/@container app /g, '@media ')
        .replace(/(\d)cqh\b/g, '$1vh').replace(/(\d)cqw\b/g, '$1vw');
    }
    return;
  }
  const coarse = window.matchMedia('(pointer: coarse)');
  const KEY = 'rhre.landAngle';
  let last = 90; // その前の横向き（90：スマホを左に回した向き、-90：右に回した向き）
  try { if (localStorage.getItem(KEY) === '-90') last = -90; } catch (_) {}
  let rot = 0; // body を回している角度（0・90・-90）
  let W = 0, H = 0; // 本当の画面の幅・高さ

  const angle = () => {
    const o = window.orientation;
    if (typeof o === 'number') return o;
    const a = screen.orientation?.angle;
    return typeof a === 'number' ? (a > 180 ? a - 360 : a) : 0;
  };
  // スマホ（iPad・折りたたみを広げたものは画面の短いほうが 600 以上）
  const phone = () => coarse.matches && Math.min(screen.width, screen.height) < 600;
  // 向きが分からない（iPhone のホーム画面のアプリ）。横向きなのに 90・-90 が返ってきたら、分かるようになった（iOS が直った）とみなす
  let blind = navigator.standalone === true;
  // iPhone のホーム画面のアプリを縦向きにすると、ページの高さは画面から上のバーの分（62 など）が引かれるのに、
  // ページは画面のいちばん上から描かれ、下にすき間ができる（iOS 26 の不具合）。回すときは画面の高さまで広げる
  const fullHeight = () => {
    const h = root.clientHeight;
    if (navigator.standalone === true && root.clientWidth < h) {
      const sh = Math.max(screen.width, screen.height);
      if (sh > h && sh - h <= 120) return sh;
    }
    return h;
  };
  const save = () => { try { localStorage.setItem(KEY, String(last)); } catch (_) {} };
  function update() {
    const w = root.clientWidth, h = fullHeight();
    const a = angle();
    if ((a === 90 || a === -90) && w > h) {
      blind = false;
      if (a !== last) { last = a; save(); }
    }
    let r = 0;
    if (phone() && h > w) {
      // 縦なのに向きがまだ横（90・-90）のときは、回した直後で向きが追いついていない。前の横向きのまま回す（待つと一瞬だけ縦の画面が見える）
      if (blind || a === 90 || a === -90) r = last;
      else r = ((last - a + 540) % 360) - 180;
    }
    if (r === rot && w === W && h === H) return false;
    const start = !rot && r;
    rot = r; W = w; H = h;
    root.classList.toggle('land-rot', rot !== 0);
    root.classList.toggle('rot90', rot === 90);
    root.classList.toggle('rot-90', rot === -90);
    root.style.setProperty('--rw', `${w}px`);
    root.style.setProperty('--rh', `${h}px`);
    if (start && blind) window.dispatchEvent(new Event('land-blind'));
    if (start) setTimeout(adopt, 0);
    return true;
  }

  // 本当の画面の位置 → 回したあとの横向きの位置
  const toLocal = (x, y) => (rot === 90 ? { x: y, y: W - x } : { x: H - y, y: x });
  const rectToLocal = (l, t, r, b) => (rot === 90
    ? { left: t, top: W - r, width: b - t, height: r - l }
    : { left: H - b, top: l, width: b - t, height: r - l });

  // 指の位置（PointerEvent・WheelEvent なども MouseEvent から受け継ぐ）
  const desc = (o, k) => Object.getOwnPropertyDescriptor(o, k);
  const ME = MouseEvent.prototype;
  const cx = desc(ME, 'clientX'), cy = desc(ME, 'clientY');
  if (cx?.get && cy?.get) {
    Object.defineProperty(ME, 'clientX', { configurable: true, enumerable: true, get() {
      const x = cx.get.call(this);
      return rot ? toLocal(x, cy.get.call(this)).x : x;
    } });
    Object.defineProperty(ME, 'clientY', { configurable: true, enumerable: true, get() {
      const y = cy.get.call(this);
      return rot ? toLocal(cx.get.call(this), y).y : y;
    } });
  }
  // 要素の位置（チャットを別のウィンドウに出したときの要素は、そのウィンドウのまま）
  const gbcr = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const r = gbcr.call(this);
    if (!rot || this.ownerDocument !== document || this === root) return r;
    const o = rectToLocal(r.left, r.top, r.right, r.bottom);
    return new DOMRect(o.left, o.top, o.width, o.height);
  };
  // 画面の幅・高さ
  for (const [k, local] of [['innerWidth', () => H], ['innerHeight', () => W]]) {
    const d = desc(window, k) || desc(Window.prototype, k);
    if (!d?.get) continue;
    try {
      Object.defineProperty(window, k, { configurable: true, enumerable: true, get() { return rot ? local() : d.get.call(window); } });
    } catch (_) {}
  }

  // アプリから使う：回しているか、見えている所（キーボードが出ているときに小さくなる）の横向きでの位置
  window.__land = {
    get rot() { return rot; },
    get blind() { return blind; },
    // 上下を入れ替える（向きが分からないとき用）。入れ替えた向きを覚えて、次からもその向きで回す
    flip() {
      last = -last;
      save();
      if (update()) window.dispatchEvent(new Event('resize'));
    },
    viewRect() {
      const vv = window.visualViewport;
      if (!vv) return null;
      const l = vv.offsetLeft, t = vv.offsetTop;
      return rot ? rectToLocal(l, t, l + vv.width, t + vv.height) : { left: l, top: t, width: vv.width, height: vv.height };
    },
  };

  // ---- 文字を入れるとき
  // 回している間も、キーボード（スマホが出す画面）は縦向きで出る。押した入力欄の代わりに、画面の上に縦向きの入力欄（index.html の #kbPanel）を出し、
  // キーボードと同じ向きで打てるようにする。打った文字はその場で元の入力欄に入れて input を送り、終わったら change・blur・focusout を送る
  // ・改行・送信のキー（Enter）は元の入力欄に送る（数字の欄の決定・ファイル名の保存など）。チャット（enterkeyhint="send"）は送ったあとも打てるように開いたまま
  // ・「完了」・うしろの暗い所・キーボードを閉じたときに終わる。アプリが元の入力欄を blur したときも終わる
  const TYPING = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color])'
    + ':not([type=button]):not([type=submit]):not([type=reset]):not([type=image]), textarea';
  const COPY = ['type', 'inputmode', 'enterkeyhint', 'maxlength', 'min', 'max', 'step', 'pattern', 'placeholder',
    'autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck'];
  let orig = null; // 代わりに打っている元の入力欄
  let proxy = null; // #kbPanel の中の入力欄（元が textarea なら textarea）
  let startVal = '';
  let movedLog = null, logHome = null; // チャットの会話（data-kb-log）を入力欄の上に移している間、元の場所の印
  let kbGuess = 0; // キーボードの高さ（前に出たときの。まだ出ていないときに使う）
  let quiet = false; // 入力欄を入れ替える間は、元の入力欄の blur・focusout をアプリに届けない
  const realFocus = HTMLElement.prototype.focus, realBlur = HTMLElement.prototype.blur;
  const quietly = (fn) => { quiet = true; try { fn(); } finally { quiet = false; } };
  // 上に出す名前：ウィンドウの見出しと、入力欄の名前（「曲のテンポ · BPM」など）
  const labelOf = (el) => {
    const head = el.closest('.modal')?.querySelector('h2')?.textContent.trim() || '';
    const name = el.labels?.[0]?.textContent.trim() || el.getAttribute('aria-label') || '';
    if (!head || !name || name.includes(head)) return name || head; // 「トラックの数（5〜10）」は見出しを付けない
    return head.includes(name) ? head : `${head} · ${name}`;
  };
  function finish() {
    const o = orig;
    if (!o) return;
    // 先に縦向きの入力欄から外す（変換中の文字が確定して input が来る。そのときはまだ元の入力欄に入れる）
    if (document.activeElement === proxy) quietly(() => realBlur.call(proxy));
    orig = null;
    if (o.value !== proxy.value) {
      o.value = proxy.value;
      o.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const p = document.getElementById('kbPanel');
    if (p) { p.hidden = true; p.classList.remove('chat'); }
    if (movedLog) { logHome.replaceWith(movedLog); movedLog.scrollTop = movedLog.scrollHeight; movedLog = logHome = null; }
    if (o.value !== startVal) o.dispatchEvent(new Event('change', { bubbles: true }));
    o.dispatchEvent(new FocusEvent('blur'));
    o.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  }
  function hook(n) {
    n.addEventListener('input', (e) => {
      if (!orig) return;
      orig.value = n.value;
      orig.dispatchEvent(new Event('input', { bubbles: true }));
      // アプリが直した値（数字だけにする・長さなど）を戻す。数の欄は途中（「12.」など）が空になるので戻さない
      if (orig && !e.isComposing && orig.type !== 'number' && orig.value !== n.value) n.value = orig.value;
    });
    n.addEventListener('keydown', (e) => {
      if (!orig || e.isComposing || e.keyCode === 229) return;
      if (e.key !== 'Escape' && !(e.key === 'Enter' && n.tagName !== 'TEXTAREA')) return;
      e.preventDefault();
      const o = orig;
      if (o.value !== n.value) o.value = n.value;
      o.dispatchEvent(new KeyboardEvent('keydown', {
        key: e.key, code: e.code, bubbles: true, cancelable: true,
        shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey,
      }));
      if (orig !== o) return; // アプリが終わらせた（blur など）
      if (e.key === 'Enter' && o.getAttribute('enterkeyhint') === 'send') { n.value = o.value; return; }
      finish();
    });
    n.addEventListener('blur', () => { if (!quiet) finish(); });
  }
  let wired = false;
  function open(el) {
    const p = document.getElementById('kbPanel');
    if (!p) return;
    if (!wired) {
      wired = true;
      p.querySelector('#kbDone').addEventListener('click', () => finish());
      // うしろの暗い所を押したら終わる（指を離したあと。押した瞬間に消すと、離したときの click が下の画面に届く）。
      // 入力欄の外（名前・完了・暗い所）を押しても、入力欄から外れない（Android やマウスは外れてキーボードが閉じ、すぐ消えてしまう）
      p.addEventListener('click', (e) => { if (e.target === p) finish(); });
      p.addEventListener('mousedown', (e) => { if (e.target !== proxy) e.preventDefault(); });
      // アプリの「外を押したら閉じる」などに届けない
      for (const ty of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel']) {
        p.addEventListener(ty, (e) => e.stopPropagation());
      }
    }
    const multi = el.tagName === 'TEXTAREA';
    if (!proxy || (proxy.tagName === 'TEXTAREA') !== multi) {
      const n = document.createElement(multi ? 'textarea' : 'input');
      n.id = 'kbInput';
      if (proxy) proxy.replaceWith(n); else p.querySelector('.kb-row').prepend(n);
      proxy = n;
      hook(n);
    }
    for (const k of COPY) {
      const v = el.getAttribute(k);
      if (v == null) proxy.removeAttribute(k); else proxy.setAttribute(k, v);
    }
    if (multi) proxy.rows = Math.min(5, Math.max(2, el.rows || 3));
    proxy.value = el.value;
    orig = el;
    startVal = el.value;
    const lab = p.querySelector('.kb-label');
    lab.textContent = labelOf(el);
    lab.hidden = !lab.textContent;
    // チャット（data-kb-log に会話の id）：会話を入力欄の上に移し、入力欄はキーボードのすぐ上に
    const log = el.dataset.kbLog && document.getElementById(el.dataset.kbLog);
    p.classList.toggle('chat', !!log);
    if (log) {
      logHome = document.createComment('kb-log');
      log.before(logHome);
      p.querySelector('.kb-log').append(log);
      movedLog = log;
    }
    p.hidden = false;
    fitChat();
    if (log) log.scrollTop = log.scrollHeight;
    quietly(() => realFocus.call(proxy, { preventScroll: true }));
    // 文字は最後から。元の入力欄で範囲を選んでいたら（拍子の数を入れ直すときなど）同じ所を選ぶ
    try {
      const a = el.selectionStart, b = el.selectionEnd;
      if (a != null && b > a) proxy.setSelectionRange(a, b);
      else proxy.setSelectionRange(proxy.value.length, proxy.value.length);
    } catch (_) { /* 数の欄は選べない */ }
  }
  // 横向きで文字を打っている途中で縦にしたとき：キーボードも縦向きになって元の入力欄が隠れるので、縦向きの入力欄に移す（v1.41.0）
  function adopt() {
    const el = document.activeElement;
    if (!rot || orig || el === proxy || !el?.matches?.(TYPING) || el.readOnly || el.disabled) return;
    open(el);
  }
  // チャットのとき、入力欄の箱をキーボードの上（見えている所）に合わせる。キーボードがまだ出ていなければ前の高さで
  function fitChat() {
    const p = document.getElementById('kbPanel');
    if (!orig || !p?.classList.contains('chat')) return;
    const full = rot ? H : root.clientHeight;
    const vv = window.visualViewport;
    let top = 0, h = full;
    if (vv) {
      top = Math.max(0, vv.offsetTop);
      h = vv.height;
      if (full - h > 120) kbGuess = full - h;
    }
    if (full - h <= 120) h = full - (kbGuess || Math.round(full * 0.45));
    const log = movedLog;
    const atBottom = !log || log.scrollHeight - log.scrollTop - log.clientHeight < 24;
    p.style.setProperty('--kb-top', `${Math.round(top)}px`);
    p.style.setProperty('--kb-h', `${Math.round(Math.max(120, h))}px`);
    if (log && atBottom) log.scrollTop = log.scrollHeight;
  }
  window.visualViewport?.addEventListener('resize', fitChat);
  window.visualViewport?.addEventListener('scroll', fitChat);
  // アプリの focusin より先に、元の入力欄から縦向きの入力欄に移す
  window.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!rot || el === proxy || !el?.matches?.(TYPING) || el.readOnly || el.disabled) return;
    if (el === orig) { quietly(() => realFocus.call(proxy)); return; }
    if (orig) finish();
    open(el);
  }, true);
  for (const ty of ['blur', 'focusout']) {
    window.addEventListener(ty, (e) => { if (quiet && e.target !== proxy) e.stopImmediatePropagation(); }, true);
  }
  // アプリが元の入力欄を focus・blur・select したときは、縦向きの入力欄に効かせる
  HTMLElement.prototype.focus = function (...a) {
    if (orig && this === orig) { quietly(() => realFocus.call(proxy)); return; }
    return realFocus.apply(this, a);
  };
  HTMLElement.prototype.blur = function () {
    if (orig && this === orig) { finish(); return; }
    return realBlur.call(this);
  };
  for (const P of [HTMLInputElement.prototype, HTMLTextAreaElement.prototype]) {
    const sel = P.select, ssr = P.setSelectionRange;
    P.select = function () {
      sel.call(this);
      if (orig && this === orig) try { sel.call(proxy); } catch (_) { /* 選べない */ }
    };
    P.setSelectionRange = function (...a) {
      ssr.apply(this, a);
      if (orig && this === orig) try { ssr.apply(proxy, a); } catch (_) { /* 選べない */ }
    };
  }

  update();
  // 画面の大きさが変わったとき（向きが変わったときもここ）。アプリの resize より先に動く（このファイルが先に読まれる）
  window.addEventListener('resize', update);
  // 向きだけ変わって大きさが変わらないとき（iPad の上下さかさまなど）は、アプリにも resize を送って描き直してもらう
  const later = () => { if (update()) window.dispatchEvent(new Event('resize')); };
  const onTurn = () => { setTimeout(later, 60); setTimeout(later, 400); };
  window.addEventListener('orientationchange', onTurn);
  screen.orientation?.addEventListener?.('change', onTurn);
  coarse.addEventListener?.('change', later);
  // iPhone のホーム画面のアプリを、スマホを横にしたまま開くと、はじめは縦の大きさで、そのあと横になったのに resize が来ないことがある
  // （縦のつもりで回したまま、画面の半分しか描かれなかった）。ページの大きさを直接見て、変わっていたら合わせる（v1.41.0）
  try { new ResizeObserver(later).observe(root); } catch (_) { /* 古いブラウザ */ }
  window.visualViewport?.addEventListener('resize', later);
})();
