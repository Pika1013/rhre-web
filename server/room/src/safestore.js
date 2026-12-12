// 書き込めなくなったら、メモリーだけで続ける保存の入れ物（2026-12-12）。
// Cloudflare の無料プランには 1 日に書き込める行の数（10 万行）の上限があり、超えると ctx.storage の put・delete・setAlarm が
// 「Exceeded allowed rows written in Durable Objects free tier」で失敗して、部屋が作れず・入れなくなった。
// force のとき（index.js の forceMem：上限を超えた日）は、最初に書こうとしたときに、その部屋（オブジェクト）の今の中身を
// 全部メモリーに読み込んで、あとはメモリーだけで続ける（読むのは上限まで遠いので読める）。alarm も setTimeout で代わりに動かす。
// force でないときも、読み書きが失敗したらメモリーに切り替える（念のため。読めないときは空から）。
// メモリーの中身は、オブジェクトが閉じられると消える。部屋に人がいる間は、ping を受け取り（自動の返事をやめる）、
// alarm の代わりのタイマーがあるので、休ませずに置いておける。上限は毎日（UTC 0 時）戻り、新しく開いた部屋はまた保存する。
export class SafeStore {
  constructor(real, { onAlarm, onMem, maxAlarmMs = Infinity, force = false, log = false } = {}) {
    this.real = real;
    this.log = log; // 試すとき用（LOG_WRITES=1）：書いた行の数を出す
    this.writes = 0;
    this.force = force; // 試すとき用（FORCE_MEM=1）：最初の書き込みからメモリーだけにする
    this.onAlarm = onAlarm;
    this.onMem = onMem;
    this.maxAlarmMs = maxAlarmMs;
    this.mem = null; // メモリーだけで続けているとき、キー → 値
    this.timer = 0;
    this.alarmAt = null;
  }

  get memory() { return !!this.mem; }

  // メモリーに切り替える（今の中身を全部読み込む）
  async toMem(err, noRead = false) {
    if (this.mem) return;
    let all = new Map();
    if (!noRead) try { all = await this.real.list(); } catch (_) { /* 読めなければ空から */ }
    if (this.mem) return; // 読んでいる間に、ほかの処理が先に切り替えた
    this.mem = new Map(all);
    console.log('SafeStore: memory only', String(err?.message || err || ''));
    try { this.onMem?.(); } catch (_) { /* 切り替えは続ける */ }
  }

  // 書き込み（失敗したらメモリーに切り替えて、メモリーに書く）
  async write(realOp, memOp, rows = 1) {
    this.writes += rows;
    if (this.log) console.log(`ROWS +${rows} = ${this.writes}`);
    if (!this.mem && this.force) await this.toMem('forced');
    if (!this.mem) {
      try { return await realOp(); } catch (e) { await this.toMem(e); }
    }
    return memOp();
  }

  // 読み込み（上限を超えた日は、保存してある中身がある部屋・一覧では、読むのも同じエラーで失敗する。そのときもメモリーだけに）
  async read(realOp, memOp) {
    if (!this.mem) {
      try { return await realOp(); } catch (e) { await this.toMem(e, true); }
    }
    return memOp();
  }

  async get(key) {
    return this.read(() => this.real.get(key), () => this.mem.get(key));
  }

  async put(key, value) {
    const entries = typeof key === 'string' ? [[key, value]] : Object.entries(key);
    return this.write(
      () => (typeof key === 'string' ? this.real.put(key, value) : this.real.put(key)),
      () => { for (const [k, v] of entries) this.mem.set(k, structuredClone(v)); },
      entries.length,
    );
  }

  async delete(key) {
    return this.write(
      () => this.real.delete(key),
      () => {
        if (Array.isArray(key)) { let n = 0; for (const k of key) if (this.mem.delete(k)) n++; return n; }
        return this.mem.delete(key);
      },
      Array.isArray(key) ? key.length : 1,
    );
  }

  async deleteAll() {
    let rows = 1;
    if (this.log) try { rows = this.mem ? this.mem.size : (await this.real.list()).size; } catch (_) { /* 数えられなくてもよい */ }
    return this.write(() => this.real.deleteAll(), () => { this.mem.clear(); }, rows);
  }

  async list(opts = {}) {
    return this.read(() => this.real.list(opts), () => this.memList(opts));
  }

  memList(opts) {
    const { prefix = '', startAfter, limit } = opts;
    const keys = [...this.mem.keys()].filter((k) => k.startsWith(prefix) && (startAfter == null || k > startAfter)).sort();
    const out = new Map();
    for (const k of keys) {
      if (limit != null && out.size >= limit) break;
      out.set(k, this.mem.get(k));
    }
    return out;
  }

  async setAlarm(at) {
    return this.write(() => this.real.setAlarm(at), () => this.memAlarm(at));
  }

  // alarm の代わり（メモリーのとき）。待つのは maxAlarmMs まで（部屋は 2 分ごとに見回って、一覧を出し直す）
  memAlarm(at) {
    clearTimeout(this.timer);
    const when = Math.min(Number(at) || Date.now(), Date.now() + this.maxAlarmMs);
    this.alarmAt = when;
    this.timer = setTimeout(async () => {
      this.timer = 0;
      this.alarmAt = null;
      try { await this.onAlarm?.(); } catch (e) { console.log('SafeStore alarm', String(e?.message || e)); }
    }, Math.max(0, when - Date.now()));
  }
}
