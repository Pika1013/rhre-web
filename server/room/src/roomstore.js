// 部屋の保存の入れ物（2026-12-12）。書き込みの数を減らすため、部屋（Room）の this.st はこれを通す。
// Cloudflare の無料プランは 1 日に書き込める行が 10 万行まで。前はブロックを 1 つずつ別の行（e:<uid>）に置き、
// 編集のたびに meta も書いていたので、ブロックの多い部屋を作る・入れ替える・消すたびに何千行も書いていた。
//
// ・ブロック（e:<uid>）は、メモリーに全部持ち、保存はいくつかのまとまり（b:<i>。uid のハッシュで分ける）にして書く。
//   まとまりの数は bk に置く（はじめは 4。1 つが CHUNK_MAX を超えたら倍にして分け直す）
// ・meta・g・chat・active・imgs（部屋の画像の一覧。v1.30.0）・snds（部屋のカスタム効果音の一覧。v1.54.0）も、メモリーに持って、まとめて書く
// ・書くのは、変わってから FLUSH_MS あと（その間の変更はまとめて 1 回）。ほかの人に届けるのは今までどおりすぐ（保存とは別）
// ・部屋のほかの値（song・snaps・snap:* など）と alarm は、そのまま下（SafeStore）に渡す
// 部屋のコードからは、今までの ctx.storage と同じように使える（get・put・delete・list・deleteAll・setAlarm）。
// 書く前にサーバーが止まると、最後の FLUSH_MS の間の変更は残らない（出し直したときなど）。
// 書くのを待っている間はタイマーがあるので、部屋は休まない（休む前に必ず書き終わる）。
const LAZY_KEYS = new Set(['meta', 'g', 'chat', 'active', 'imgs', 'snds']);
const FIRST_K = 4;
const MAX_K = 128;
const CHUNK_MAX = 1_000_000; // 1 つのまとまりの大きさ（JSON の文字数）。値は 2 MB までなので、余裕をみて
const BATCH = 128; // 1 回の put・delete に入れる数

// uid → まとまりの番号
const hashOf = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
};

export class RoomStore {
  constructor(base, { flushMs = 15_000 } = {}) {
    this.base = base;
    this.flushMs = flushMs;
    this.cache = new Map(); // LAZY_KEYS の値（読んだもの・書いたもの。無いものは undefined）
    this.dirty = new Set(); // まだ書いていない LAZY_KEYS
    this.chunks = null; // ブロック：まとまりごとの Map（uid → e）。null はまだ読んでいない
    this.k = FIRST_K;
    this.dirtyChunks = new Set();
    this.kSaved = false; // bk を書いてあるか
    this.cleared = false; // deleteAll のあと（下に何も無い）
    this.loading = null;
    this.timer = 0;
    this.flushing = Promise.resolve();
    this.writes = 0; // 試すとき用：書いた行の数
  }

  // ---- ブロック
  async loadEnts() {
    if (this.chunks) return;
    if (!this.loading) this.loading = this.readEnts();
    await this.loading;
  }
  async readEnts() {
    const all = [];
    let k = FIRST_K;
    if (!this.cleared) {
      const bk = await this.base.get('bk');
      if (Number.isInteger(bk) && bk > 0) {
        k = bk;
        for (const [, part] of await this.base.list({ prefix: 'b:' })) if (Array.isArray(part)) all.push(...part);
        this.kSaved = true;
      } else {
        // 前の形（ブロック 1 つずつ e:<uid>）の部屋：読み込んで、新しい形で書き直す（前の行は、部屋が消えるときに消える）
        for (const [key, e] of await this.base.list({ prefix: 'e:' })) all.push([key.slice(2), e]);
      }
    }
    if (this.chunks) return; // 読んでいる間に deleteAll された
    this.setChunks(k, all);
    if (!this.kSaved && all.length) this.markAll();
  }
  setChunks(k, pairs) {
    this.k = k;
    this.chunks = Array.from({ length: k }, () => new Map());
    for (const [uid, e] of pairs) this.chunks[hashOf(uid) % k].set(uid, e);
  }
  markAll() {
    for (let i = 0; i < this.k; i++) this.dirtyChunks.add(i);
    this.schedule();
  }
  chunkOf(uid) { return this.chunks[hashOf(uid) % this.k]; }
  putEnt(uid, e) {
    const i = hashOf(uid) % this.k;
    this.chunks[i].set(uid, e);
    this.dirtyChunks.add(i);
  }
  delEnt(uid) {
    const i = hashOf(uid) % this.k;
    if (this.chunks[i].delete(uid)) { this.dirtyChunks.add(i); return true; }
    return false;
  }

  // ---- ctx.storage と同じ形
  async get(key) {
    if (typeof key !== 'string') throw new Error('RoomStore.get: one key only');
    if (key.startsWith('e:')) { await this.loadEnts(); return this.chunkOf(key.slice(2)).get(key.slice(2)); }
    if (LAZY_KEYS.has(key)) {
      if (!this.cache.has(key)) {
        const v = this.cleared ? undefined : await this.base.get(key);
        if (!this.cache.has(key)) this.cache.set(key, v);
      }
      return this.cache.get(key);
    }
    return this.base.get(key);
  }

  async put(key, value) {
    const entries = typeof key === 'string' ? [[key, value]] : Object.entries(key);
    const pass = {};
    let nPass = 0;
    for (const [k, v] of entries) {
      if (k.startsWith('e:')) {
        await this.loadEnts();
        this.putEnt(k.slice(2), v);
      } else if (LAZY_KEYS.has(k)) {
        this.cache.set(k, v);
        this.dirty.add(k);
      } else { pass[k] = v; nPass++; }
    }
    this.schedule();
    if (nPass) { this.writes += nPass; await this.base.put(pass); }
  }

  async delete(key) {
    const keys = Array.isArray(key) ? key : [key];
    const pass = [];
    let n = 0;
    for (const k of keys) {
      if (k.startsWith('e:')) {
        await this.loadEnts();
        if (this.delEnt(k.slice(2))) n++;
      } else if (LAZY_KEYS.has(k)) {
        if (this.cache.get(k) !== undefined || !this.cache.has(k)) n++;
        this.cache.set(k, undefined);
        this.dirty.add(k);
      } else pass.push(k);
    }
    this.schedule();
    if (pass.length) { this.writes += pass.length; const r = await this.base.delete(pass); n += typeof r === 'number' ? r : (r ? 1 : 0); }
    return Array.isArray(key) ? n : n > 0;
  }

  async list(opts = {}) {
    const prefix = opts.prefix || '';
    if (prefix !== 'e:') {
      if (!prefix || 'e:'.startsWith(prefix) || [...LAZY_KEYS].some((k) => k.startsWith(prefix))) throw new Error('RoomStore.list: only e: or other prefixes');
      return this.base.list(opts);
    }
    await this.loadEnts();
    const pairs = [];
    for (const c of this.chunks) for (const [uid, e] of c) pairs.push([`e:${uid}`, e]);
    pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return new Map(pairs);
  }

  async deleteAll() {
    clearTimeout(this.timer);
    this.timer = 0;
    this.cache.clear();
    this.dirty.clear();
    this.dirtyChunks.clear();
    this.loading = null;
    this.setChunks(FIRST_K, []);
    this.kSaved = false;
    this.cleared = true;
    await this.flushing; // 書いている途中なら、書き終わってから消す
    await this.base.deleteAll();
  }

  setAlarm(at) { return this.base.setAlarm(at); }
  getAlarm() { return this.base.getAlarm?.(); }
  deleteAlarm() { return this.base.deleteAlarm?.(); }

  // ---- まとめて書く
  schedule() {
    if (this.timer || (!this.dirty.size && !this.dirtyChunks.size)) return;
    this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, this.flushMs);
  }

  // 今すぐ書く（試すとき・全員が抜けたとき）
  flushNow() {
    clearTimeout(this.timer);
    this.timer = 0;
    return this.flush();
  }

  flush() {
    this.flushing = this.flushing.then(() => this.write()).catch((e) => console.log('RoomStore flush', String(e?.message || e)));
    return this.flushing;
  }

  async write() {
    if (!this.dirty.size && !this.dirtyChunks.size) return;
    const puts = [];
    const dels = [];
    if (this.chunks && this.dirtyChunks.size) {
      // 大きすぎるまとまりがあれば、まとまりの数を倍にして分け直す（全部書き直し）
      let parts;
      for (;;) {
        parts = [...this.dirtyChunks].map((i) => [i, [...this.chunks[i]]]);
        const big = parts.some(([, p]) => JSON.stringify(p).length > CHUNK_MAX);
        if (!big || this.k >= MAX_K) break;
        const all = this.chunks.flatMap((c) => [...c]);
        this.setChunks(Math.min(MAX_K, this.k * 2), all);
        this.kSaved = false;
        for (let i = 0; i < this.k; i++) this.dirtyChunks.add(i);
      }
      for (const [i, p] of parts) puts.push([`b:${i}`, p]);
      if (!this.kSaved) { puts.push(['bk', this.k]); this.kSaved = true; }
      this.dirtyChunks.clear();
    }
    for (const k of this.dirty) {
      const v = this.cache.get(k);
      if (v === undefined) dels.push(k); else puts.push([k, v]);
    }
    this.dirty.clear();
    this.cleared = false;
    for (let i = 0; i < puts.length; i += BATCH) {
      const part = Object.fromEntries(puts.slice(i, i + BATCH));
      this.writes += Object.keys(part).length;
      await this.base.put(part);
    }
    if (dels.length) { this.writes += dels.length; await this.base.delete(dels); }
  }
}
