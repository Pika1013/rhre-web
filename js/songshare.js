// みんなで編集：曲を端末どうしで直接送る（WebRTC のデータチャンネル）。
// 部屋のサーバーは、つなぐための紹介（sig：相手の住所など）を相手に渡すだけで、曲はサーバーを通らない。
// 中継サーバー（TURN）は使わない。直接つながらないときは失敗にして、ほかの人から受け取るか、自分で同じ曲を選んでもらう。
// 自分の外から見た住所を調べるのに、公開されている STUN サーバー（Google・Cloudflare）を使う（曲は通らない）。
//
// 紹介の中身（どれも { k, id, ... }。id は 1 回の受け渡しの番号）
//  受け取る側 → 送る側： offer（曲の目印 hash と、つなぎ方）／ ice（住所の候補）
//  送る側 → 受け取る側： answer ／ ice ／ busy（今たくさん送っている）／ nosong（その曲を持っていない）
// データチャンネルでは、最初に {"size":バイト数}、次に 16KB ずつの曲、最後に {"end":true} を送る。
//
// 部屋の画像（v1.30.0）も同じつなぎ方で送る。offer に imgs（欲しい画像の中身の目印の並び）があれば画像。
// 送る側は持っている画像だけ、1 枚ずつ {"img":目印,"size":バイト数}・16KB ずつ・{"imgEnd":目印} を送り、最後に {"end":true}。
// 1 枚も持っていなければ nosong。送ってよいか（許可された画像か、許可待ちを見る管理者か）は getImage が決める。

const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const CHUNK = 16 * 1024;
const OPEN_TIMEOUT = 20000; // つながるまで待つ
const IDLE_TIMEOUT = 15000; // 届くのが止まってから待つ
const MAX_UPLOADS = 2; // 同時に送る相手の数（受け取った人も送れるので、部屋を作った人の通信量が軽くなる）
const MAX_IMG_UPLOADS = 3; // 画像を同時に送る相手の数（曲とは別に数える）
const IMG_MAX = 5_000_000; // 受け取る画像 1 枚の大きさ（部屋のサーバーと同じ）

// 曲の目印（SHA-256 の頭 16 バイト）
export async function songHash(bytes) {
  const d = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(d).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const canShareSongs = () => typeof RTCPeerConnection === 'function' && !!crypto?.subtle;

export class SongShare {
  // sendSig(相手の番号, 中身)：部屋のサーバーに紹介を頼む ／ getSong()：今送れる曲 { hash, bytes } か null
  // getImage(目印, 相手の番号)：その相手に送ってよい画像（Uint8Array）か null（Promise でもよい）
  constructor(sendSig, getSong, getImage) {
    this.sendSig = sendSig;
    this.getSong = getSong;
    this.getImage = getImage;
    this.links = new Map();
    this.uploads = 0;
    this.imgUploads = 0;
  }

  // 受け取る：provider（相手の番号）から目印 hash の曲をもらう。届いたら Uint8Array、だめなら例外
  fetch(provider, hash, onProgress) {
    return new Promise((resolve, reject) => {
      const id = Math.random().toString(36).slice(2, 10);
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const link = { id, pc, peer: provider, ice: [] };
      this.links.set(id, link);
      const chunks = [];
      let size = 0, got = 0, idle = 0, finished = false;
      const dc = pc.createDataChannel('song', { ordered: true });
      dc.binaryType = 'arraybuffer';
      const end = (err, bytes) => {
        if (finished) return;
        finished = true;
        clearTimeout(openTimer);
        clearTimeout(idle);
        this.links.delete(id);
        try { dc.close(); } catch (_) { /* もう閉じている */ }
        try { pc.close(); } catch (_) { /* もう閉じている */ }
        if (err) reject(err); else resolve(bytes);
      };
      const bump = () => { clearTimeout(idle); idle = setTimeout(() => end(new Error('idle')), IDLE_TIMEOUT); };
      const openTimer = setTimeout(() => end(new Error('connect')), OPEN_TIMEOUT);
      link.fail = (why) => end(new Error(why));
      dc.onopen = () => { clearTimeout(openTimer); bump(); };
      dc.onmessage = (e) => {
        bump();
        if (typeof e.data === 'string') {
          let m = null;
          try { m = JSON.parse(e.data); } catch (_) { return; }
          if (m?.size) size = m.size;
          else if (m?.end) {
            const out = new Uint8Array(got);
            let o = 0;
            for (const c of chunks) { out.set(new Uint8Array(c), o); o += c.byteLength; }
            end(null, out);
          }
          return;
        }
        chunks.push(e.data);
        got += e.data.byteLength;
        onProgress?.(size ? Math.min(1, got / size) : 0);
      };
      dc.onclose = () => end(new Error('closed'));
      pc.onicecandidate = (e) => { if (e.candidate) this.sendSig(provider, { k: 'ice', id, c: e.candidate.toJSON() }); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(new Error('connect')); };
      (async () => {
        await pc.setLocalDescription(await pc.createOffer());
        this.sendSig(provider, { k: 'offer', id, hash, sdp: pc.localDescription.toJSON() });
      })().catch((e) => end(e));
    });
  }

  // 画像を受け取る（v1.30.0）：provider から、中身の目印 hashes の画像をまとめてもらう。届いた画像は 1 枚ずつ onItem(目印, Uint8Array)。
  // 終わったら、届いた目印の Set を返す（相手が持っていなかったものは入らない）。1 枚も届かずにつながらなかったときは例外
  fetchImages(provider, hashes, onItem) {
    return new Promise((resolve, reject) => {
      const id = Math.random().toString(36).slice(2, 10);
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const link = { id, pc, peer: provider, ice: [] };
      this.links.set(id, link);
      const want = new Set(hashes);
      const got = new Set();
      let cur = null; // 届いている途中の画像 { h, size, chunks, n }
      let idle = 0, finished = false;
      const dc = pc.createDataChannel('img', { ordered: true });
      dc.binaryType = 'arraybuffer';
      const end = (err) => {
        if (finished) return;
        finished = true;
        clearTimeout(openTimer);
        clearTimeout(idle);
        this.links.delete(id);
        try { dc.close(); } catch (_) { /* もう閉じている */ }
        try { pc.close(); } catch (_) { /* もう閉じている */ }
        if (err && !got.size) reject(err); else resolve(got);
      };
      const bump = () => { clearTimeout(idle); idle = setTimeout(() => end(new Error('idle')), IDLE_TIMEOUT); };
      const openTimer = setTimeout(() => end(new Error('connect')), OPEN_TIMEOUT);
      link.fail = (why) => end(new Error(why));
      dc.onopen = () => { clearTimeout(openTimer); bump(); };
      dc.onmessage = (e) => {
        bump();
        if (typeof e.data === 'string') {
          let m = null;
          try { m = JSON.parse(e.data); } catch (_) { return; }
          if (typeof m?.img === 'string') {
            if (!want.has(m.img) || !(m.size > 0) || m.size > IMG_MAX) { end(new Error('bad')); return; }
            cur = { h: m.img, size: m.size, chunks: [], n: 0 };
          } else if (typeof m?.imgEnd === 'string') {
            if (!cur || cur.h !== m.imgEnd || cur.n !== cur.size) { end(new Error('bad')); return; }
            const out = new Uint8Array(cur.n);
            let o = 0;
            for (const c of cur.chunks) { out.set(new Uint8Array(c), o); o += c.byteLength; }
            got.add(cur.h);
            want.delete(cur.h);
            const h = cur.h;
            cur = null;
            try { onItem?.(h, out); } catch (_) { /* 使う側の失敗 */ }
          } else if (m?.end) end(null);
          return;
        }
        if (!cur) return;
        cur.chunks.push(e.data);
        cur.n += e.data.byteLength;
        if (cur.n > cur.size) end(new Error('bad'));
      };
      dc.onclose = () => end(new Error('closed'));
      pc.onicecandidate = (e) => { if (e.candidate) this.sendSig(provider, { k: 'ice', id, c: e.candidate.toJSON() }); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(new Error('connect')); };
      (async () => {
        await pc.setLocalDescription(await pc.createOffer());
        this.sendSig(provider, { k: 'offer', id, imgs: [...want], sdp: pc.localDescription.toJSON() });
      })().catch((e) => end(e));
    });
  }

  // 部屋のサーバーから届いた紹介
  onSig(from, d) {
    if (!d || typeof d !== 'object' || typeof d.id !== 'string') return;
    if (d.k === 'offer') {
      if (Array.isArray(d.imgs)) this.serveImages(from, d).catch(() => { this.links.delete(d.id); this.sendSig(from, { k: 'nosong', id: d.id }); });
      else this.serve(from, d);
      return;
    }
    const link = this.links.get(d.id);
    if (!link || link.peer !== from) return;
    if (d.k === 'answer') {
      link.remote = link.pc.setRemoteDescription(d.sdp);
      link.remote.then(() => { for (const c of link.ice.splice(0)) link.pc.addIceCandidate(c).catch(() => {}); }, () => link.fail?.('sdp'));
    } else if (d.k === 'ice') {
      // 相手のつなぎ方を受け取る前に届いた住所の候補は、受け取ってから入れる
      if (link.remote) link.remote.then(() => link.pc.addIceCandidate(d.c)).catch(() => {});
      else link.ice.push(d.c);
    } else if (d.k === 'busy' || d.k === 'nosong') link.fail?.(d.k);
  }

  // 送る：相手からの offer に答えて、データチャンネルで曲を送る
  serve(from, d) {
    const song = this.getSong();
    if (!song || song.hash !== d.hash) { this.sendSig(from, { k: 'nosong', id: d.id }); return; }
    if (this.uploads >= MAX_UPLOADS) { this.sendSig(from, { k: 'busy', id: d.id }); return; }
    this.uploads++;
    this.answer(from, d, () => { this.uploads = Math.max(0, this.uploads - 1); }, async (send) => {
      const bytes = song.bytes;
      await send(JSON.stringify({ size: bytes.byteLength }));
      for (let o = 0; o < bytes.byteLength; o += CHUNK) await send(bytes.slice(o, Math.min(o + CHUNK, bytes.byteLength)).buffer);
      await send(JSON.stringify({ end: true }));
    });
  }

  // 送る：相手からの offer（imgs）に答えて、持っている画像を 1 枚ずつ送る（v1.30.0）
  async serveImages(from, d) {
    // 画像を探している間に届いた住所の候補は、ここにためて、つなぐときに入れる
    this.links.set(d.id, { id: d.id, peer: from, ice: [] });
    const items = [];
    for (const h of d.imgs.filter((x) => typeof x === 'string').slice(0, 100)) {
      const b = await this.getImage?.(h, from);
      if (b && b.byteLength <= IMG_MAX) items.push([h, b]);
    }
    if (!items.length) { this.links.delete(d.id); this.sendSig(from, { k: 'nosong', id: d.id }); return; }
    if (this.imgUploads >= MAX_IMG_UPLOADS) { this.links.delete(d.id); this.sendSig(from, { k: 'busy', id: d.id }); return; }
    this.imgUploads++;
    this.answer(from, d, () => { this.imgUploads = Math.max(0, this.imgUploads - 1); }, async (send) => {
      for (const [h, bytes] of items) {
        await send(JSON.stringify({ img: h, size: bytes.byteLength }));
        for (let o = 0; o < bytes.byteLength; o += CHUNK) await send(bytes.slice(o, Math.min(o + CHUNK, bytes.byteLength)).buffer);
        await send(JSON.stringify({ imgEnd: h }));
      }
      await send(JSON.stringify({ end: true }));
    });
  }

  // offer に答えてつなぎ、データチャンネルが開いたら sendAll(send) で送る。終わったら（失敗でも）done
  answer(from, d, done, sendAll) {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const link = { id: d.id, pc, peer: from, ice: this.links.get(d.id)?.ice || [] };
    this.links.set(d.id, link);
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(safety);
      done();
      this.links.delete(d.id);
      setTimeout(() => { try { pc.close(); } catch (_) { /* もう閉じている */ } }, 1000);
    };
    const safety = setTimeout(end, 10 * 60 * 1000); // どうしても終わらないとき
    link.fail = end;
    pc.onicecandidate = (e) => { if (e.candidate) this.sendSig(from, { k: 'ice', id: d.id, c: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') end(); };
    pc.ondatachannel = (e) => {
      const dc = e.channel;
      dc.binaryType = 'arraybuffer';
      dc.bufferedAmountLowThreshold = 256 * 1024;
      dc.onclose = end;
      const send = async (data) => {
        if (dc.readyState !== 'open') throw new Error('closed');
        // 送り待ちがたまったら、減るまで待つ（一度に詰め込むと落ちる）
        if (dc.bufferedAmount > 1024 * 1024) await new Promise((r) => { dc.onbufferedamountlow = () => { dc.onbufferedamountlow = null; r(); }; });
        dc.send(data);
      };
      dc.onopen = async () => {
        try { await sendAll(send); } catch (_) { end(); }
      };
    };
    link.remote = pc.setRemoteDescription(d.sdp);
    link.remote
      .then(async () => {
        for (const c of link.ice.splice(0)) pc.addIceCandidate(c).catch(() => {});
        await pc.setLocalDescription(await pc.createAnswer());
        this.sendSig(from, { k: 'answer', id: d.id, sdp: pc.localDescription.toJSON() });
      })
      .catch(end);
  }

  closeAll() {
    for (const l of [...this.links.values()]) l.fail?.('leave');
  }
}
