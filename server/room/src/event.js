// みんなで編集の「イベント」：参加者ごとの作品の入れ物。
// ふつうの部屋はリミックスが 1 つだけだが、イベントでは参加者が 1 人ずつ別の作品を作る。作品は pk（参加者の番号）ごとに
// メモリーに持ち、変わったものだけ FLUSH_MS ごとにまとめて書く（w:<pk>:<i>。書き込みの数を減らすため。roomstore.js と同じ考え）。
// 部屋が消えるとき（deleteAll）に、ここの中身も一緒に消える。
const PART = 2000; // 1 つの値に入れるブロックの数（値は 2 MB まで）
const ENTS_MAX = 20_000; // 1 人のブロックの数の上限
const UID_RE = /^[a-z0-9]{1,24}$/i;

// ブロックの数（アプリの左下の数と同じ数え方。End Remix も 1 個）
export const countOf = (ents) => ents.size;

export class EventWorks {
  constructor(st, { flushMs = 30_000 } = {}) {
    this.st = st;
    this.flushMs = flushMs;
    this.map = new Map(); // pk → { ents: Map(uid → e), g, parts: 前に書いた数 }
    this.dirty = new Set();
    this.timer = 0;
    this.loading = null;
  }
  load() {
    if (!this.loading) this.loading = this.read();
    return this.loading;
  }
  async read() {
    for (const [key, v] of await this.st.list({ prefix: 'w:' })) {
      const [, pk, i] = key.split(':');
      const w = this.map.get(pk) || { ents: new Map(), g: null, parts: 0 };
      if (v?.g) w.g = v.g;
      for (const [uid, e] of v?.ents || []) w.ents.set(uid, e);
      w.parts = Math.max(w.parts, Number(i) + 1);
      this.map.set(pk, w);
    }
  }
  has(pk) { return this.map.has(pk); }
  get(pk) { return this.map.get(pk) || null; }
  create(pk, ents, g) {
    this.map.set(pk, { ents: new Map(ents), g: g || null, parts: 0 });
    this.mark(pk);
  }
  apply(pk, ops) {
    const w = this.map.get(pk);
    if (!w) return;
    for (const op of ops) {
      if (op?.k === 'put' && UID_RE.test(op.uid) && op.e && typeof op.e === 'object') {
        if (w.ents.has(op.uid) || w.ents.size < ENTS_MAX) w.ents.set(op.uid, op.e);
      } else if (op?.k === 'del') w.ents.delete(op.uid);
      else if (op?.k === 'g' && op.v && typeof op.v === 'object') w.g = op.v;
    }
    this.mark(pk);
  }
  mark(pk) {
    this.dirty.add(pk);
    if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; this.flush().catch((e) => console.log('EventWorks flush', String(e?.message || e))); }, this.flushMs);
  }
  async flush() {
    const pks = [...this.dirty];
    this.dirty.clear();
    for (const pk of pks) {
      const w = this.map.get(pk);
      if (!w) continue;
      const all = [...w.ents];
      const parts = Math.max(1, Math.ceil(all.length / PART));
      for (let i = 0; i < parts; i++) await this.st.put(`w:${pk}:${i}`, { g: i === 0 ? w.g : undefined, ents: all.slice(i * PART, (i + 1) * PART) });
      const old = [];
      for (let i = parts; i < w.parts; i++) old.push(`w:${pk}:${i}`);
      if (old.length) await this.st.delete(old);
      w.parts = parts;
    }
  }
  clear() {
    clearTimeout(this.timer);
    this.timer = 0;
    this.dirty.clear();
    this.map.clear();
    this.loading = Promise.resolve();
  }
}
