// 端末への通知（Web Push）を送る部品。外の部品は使わず、ブラウザと同じ WebCrypto だけで作る（Node でも試せる）
//  ・中身の暗号化：RFC 8291（aes128gcm）。端末ごとの鍵（p256dh・auth）で暗号にするので、通知のサーバー（Google・Apple など）には読めない
//  ・送り主の証明：RFC 8292（VAPID）。秘密鍵は Cloudflare の secret の VAPID_JWK（JWK の JSON）にだけ置く。公開鍵はアプリ（js/app.js の VAPID_PUBLIC）にある
const te = new TextEncoder();

export function b64uEncode(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uDecode(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concat(...parts) {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// 中身を、その端末だけが読める形にする（レコード 1 つ。rs は 4096）
export async function encryptPayload(p256dh, auth, plaintext) {
  const uaPub = b64uDecode(p256dh);
  const secret = b64uDecode(auth);
  if (uaPub.length !== 65 || uaPub[0] !== 4 || secret.length !== 16) throw new Error('bad keys');
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  // IKM = HKDF(auth, ecdh, "WebPush: info" 0 ua_public as_public, 32)
  const prkKey = await hmac(secret, ecdh);
  const ikm = (await hmac(prkKey, concat(te.encode('WebPush: info\0'), uaPub, asPub, [1]))).slice(0, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16);
  const nonce = (await hmac(prk, concat(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const data = typeof plaintext === 'string' ? te.encode(plaintext) : new Uint8Array(plaintext);
  if (data.length > 3000) throw new Error('too long');
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(data, [2]))); // 2 = 最後のレコード
  const header = new Uint8Array(16 + 4 + 1 + asPub.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPub.length;
  header.set(asPub, 21);
  return concat(header, ct);
}

// VAPID：通知のサーバーに「送り主はこのアプリ」と示す（ES256 の JWT。12 時間）
export function vapidPublicKey(jwk) {
  return b64uEncode(concat([4], b64uDecode(jwk.x), b64uDecode(jwk.y)));
}
export async function vapidHeader(endpoint, jwk, subject) {
  const aud = new URL(endpoint).origin;
  const enc = (o) => b64uEncode(te.encode(JSON.stringify(o)));
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`;
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(unsigned));
  return `vapid t=${unsigned}.${b64uEncode(sig)}, k=${vapidPublicKey(jwk)}`;
}

// 1 つの端末に送る。答えは HTTP の番号（201 が成功。404・410 はもう使われていない）
export async function sendPush(sub, payload, jwk, { ttl = 1800, subject, fetchImpl = fetch } = {}) {
  const body = await encryptPayload(sub.k, sub.a, JSON.stringify(payload));
  const res = await fetchImpl(sub.e, {
    method: 'POST',
    headers: {
      Authorization: await vapidHeader(sub.e, jwk, subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(ttl),
      Urgency: 'normal',
    },
    body,
  });
  return res.status;
}
