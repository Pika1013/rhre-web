// RHRE Web のサービスワーカー：ネットがなくても使えるように、使ったものを端末に保存しておく。
//  ・このサイトのページ：まずネットから（新しい版をすぐ受け取る）。つながらなければ保存しておいたものを出す
//  ・このサイトのほかのファイル（プログラム・画像など）：保存しておいたものをすぐ出し、裏でネットから新しくする
//  ・音のデコーダ・フォント・GitHub からの予備の読み込み：URL ごとに中身が変わらないので、一度読んだら保存したものを使う
//  ・効果音とミニゲームの定義（jsDelivr の /gh/）は、アプリ自身が「rhre-db-…」に保存しているので、ここでは触らない
//  ・version.json（更新の確認）とアクセス数は、いつもネットへ（保存しない）
const APP_CACHE = 'rhre-app-v1';
const CDN_CACHE = 'rhre-ext-v1';
const OWN_PREFIXES = ['rhre-app-', 'rhre-ext-', 'rhre-cdn-'];
const isCdn = (url) => (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/npm/'))
  || url.hostname === 'raw.githubusercontent.com' || url.hostname === 'fonts.gstatic.com';
const SWR_HOSTS = ['fonts.googleapis.com'];

const scopeUrl = () => new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(APP_CACHE).then((c) => c.add(scopeUrl())).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // 自分の古い保存場所だけ消す（アプリの rhre-db-… などは消さない）
    const keep = [APP_CACHE, CDN_CACHE];
    for (const k of await caches.keys()) {
      if (OWN_PREFIXES.some((p) => k.startsWith(p)) && !keep.includes(k)) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

// 同じファイルの古い版（?v=60 と ?v=61 など）は、新しいほうを保存したら消す
async function pruneOldVersions(cache, req) {
  const url = new URL(req.url);
  if (!url.search) return;
  for (const k of await cache.keys()) {
    const u = new URL(k.url);
    if (u.origin === url.origin && u.pathname === url.pathname && u.search !== url.search) await cache.delete(k);
  }
}

// ページ：ネットを先に（4 秒でつながらなければ保存したもの）
async function pageNetworkFirst(event) {
  const cache = await caches.open(APP_CACHE);
  const key = scopeUrl();
  try {
    const res = await Promise.race([
      fetch(event.request),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000)),
    ]);
    if (res && res.ok) event.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (_) {
    return (await cache.match(key)) || (await cache.match(event.request, { ignoreSearch: true })) || Response.error();
  }
}

// 保存したものをすぐ出して、裏でネットから新しくする
async function staleWhileRevalidate(event, cacheName, allowOpaque) {
  const cache = await caches.open(cacheName);
  const req = event.request;
  const cached = await cache.match(req);
  const fresh = fetch(req).then(async (res) => {
    if (res && (res.ok || (allowOpaque && res.type === 'opaque'))) {
      await cache.put(req, res.clone());
      // フォントの CSS（fonts.googleapis.com）は ?family= ごとに別のものなので消さない（設定の「フォント」で何種類も使う）
      if (cacheName === APP_CACHE) await pruneOldVersions(cache, req);
    }
    return res;
  }).catch(() => null);
  event.waitUntil(fresh);
  return cached || (await fresh) || Response.error();
}

// 一度読んだら、保存したものを使う（URL に版が入っていて中身が変わらないもの）
async function cacheFirst(event) {
  const cache = await caches.open(CDN_CACHE);
  const cached = await cache.match(event.request);
  if (cached) return cached;
  try {
    const res = await fetch(event.request);
    if (res && res.ok) event.waitUntil(cache.put(event.request, res.clone()));
    return res;
  } catch (_) {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      // アプリのページだけ。英語の紹介ページ（en/）などほかのページはそのままネットへ（アプリのページとして保存しない）
      const scope = new URL(scopeUrl()).pathname;
      if (url.pathname === scope || url.pathname === `${scope}index.html`) event.respondWith(pageNetworkFirst(event));
      return;
    }
    if (url.pathname.endsWith('/version.json')) return;
    event.respondWith(staleWhileRevalidate(event, APP_CACHE, false));
    return;
  }
  if (isCdn(url)) { event.respondWith(cacheFirst(event)); return; }
  if (SWR_HOSTS.includes(url.hostname)) { event.respondWith(staleWhileRevalidate(event, CDN_CACHE, true)); }
  // それ以外（アクセス数など）は何もしない＝そのままネットへ
});

// 公開の部屋ができたときの通知（設定の「公開の部屋ができたら通知する」でオンにした端末だけ。送るのは部屋のサーバー＝server/room）
// 中身は { t: 'room'（新しい公開の部屋）| 'on'（オンにしたときの確かめ）, l: 画面の言語 }。押すと公開の部屋の一覧を開く
const PUSH_TEXT = {
  room: {
    ja: '公開の部屋が新しくできました', en: 'A new public room has opened', 'zh-Hant': '有新的公開房間了', ko: '새 공개 방이 생겼어요',
    es: 'Se ha abierto una nueva sala pública', fr: 'Un nouveau salon public a été ouvert', de: 'Ein neuer öffentlicher Raum wurde eröffnet',
  },
  on: {
    ja: '通知をオンにしました。公開の部屋ができたら、ここに届きます', en: 'Notifications are on. You will be notified here when a public room opens.',
    'zh-Hant': '已開啟通知。有公開房間時會在這裡通知你。', ko: '알림을 켰어요. 공개 방이 생기면 여기로 알려 드려요.',
    es: 'Notificaciones activadas. Te avisaremos aquí cuando se abra una sala pública.', fr: 'Notifications activées. Vous serez prévenu ici quand un salon public ouvrira.',
    de: 'Benachrichtigungen sind an. Du wirst hier benachrichtigt, wenn ein öffentlicher Raum öffnet.',
  },
};
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { /* 読めなくても出す（出さないと、通知を止められることがある） */ }
  const kind = d.t === 'on' ? 'on' : 'room';
  const body = PUSH_TEXT[kind][d.l] || PUSH_TEXT[kind].en;
  e.waitUntil(self.registration.showNotification('RHRE Web', {
    body, tag: `rhre-${kind}`, renotify: kind === 'room', data: { kind },
    icon: new URL('icons/icon-192.png', self.registration.scope).href,
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const kind = e.notification.data?.kind;
  e.waitUntil((async () => {
    const scope = scopeUrl();
    const path = new URL(scope).pathname;
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((c) => { const p = new URL(c.url).pathname; return p === path || p === `${path}index.html`; });
    if (win) {
      try { await win.focus(); } catch (_) { /* 前に出せなくても */ }
      if (kind === 'room') win.postMessage({ t: 'openLobby' });
      return;
    }
    await self.clients.openWindow(kind === 'room' ? `${scope}?lobby` : scope);
  })());
});
