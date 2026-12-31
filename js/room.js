// みんなで編集：部屋のサーバー（server/room）とのやり取り。つなぐ・つなぎ直す・送る。
// 画面やリミックスのことは知らない（app.js が handlers で受け取る）。
//  handlers：hello(you, back, song, room) ／ state(msg) ／ seeded() ／ ops(msg, mine) ／ sel(id, uids) ／ members(list) ／ song(info) ／ sig(from, data)
//            waiting() ／ knock(id, nick) ／ room(info) ／ play(msg) ／ stop() ／ ask(id, nick, kind) ／ grant(kind, ok) ／ remix(id, nick) ／ err(code) ／ drop()
//            chat(item) ／ chatlog(list) ／ chatslow() ／ pb(msg)（ほかの人の再生バー）／ tr(msg)（チャットの翻訳。v1.43.0）
//            ev(ev)（イベントの様子）／ evres(m)（評価の発表）
//            imgs(list, no)（部屋の画像の一覧と、拒否された画像。v1.30.0）／ imgfull()（部屋の画像がいっぱい）
//            snds(list, no)・sndfull()（部屋のカスタム効果音。v1.54.0）

// 合言葉に使う文字（見分けにくい I・O・0・1 は使わない。サーバーと同じ）
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newRoomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % 32]).join('');
export const cleanRoomCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const isRoomCode = (s) => /^[A-HJ-NP-Z2-9]{6}$/.test(s);

// 部屋の人の色（自分の選択の水色とかぶらないもの）。サーバーが 0 から順に空いている番号を配る
export const PEER_COLORS = ['#ff5a5a', '#4d8dff', '#4cd964', '#ffcc00', '#c77dff', '#ff9d3c', '#ff6fb5', '#a3e635', '#e8e8e8', '#b58863'];

const OPS_PER_MSG = 500;

export class RoomClient {
  constructor(url, handlers) {
    this.url = url;
    this.h = handlers;
    this.ws = null;
    this.code = '';
    this.you = null;
    this.cid = 0;
    this.unacked = []; // 送ったが、まだサーバーから返ってきていない変更 [{ cid, ops }]
    this.left = true;
    this.retry = 0;
    this.timer = 0;
    this.ping = 0;
  }

  get open() { return this.ws?.readyState === 1; }

  connect(code, { create = false, nick = '', device = '', isPublic = false, lang = '', free = false, event = false } = {}) {
    this.code = code;
    this.left = false;
    this.create = create;
    this.event = event; // イベントを作る
    this.isPublic = isPublic;
    this.freeJoin = free; // 公開の部屋を作るとき：許可なしで入れる（free() と別の名前にする）
    this.lang = lang;
    this.nick = nick;
    this.device = device;
    this.dial();
  }

  // 画面の言語を変えた（v1.43.0）
  setLang(lang) {
    this.lang = lang;
    this.send({ t: 'ul', ul: lang });
  }

  dial() {
    clearTimeout(this.timer);
    const q = new URLSearchParams({ room: this.code, d: this.device, nick: this.nick, ev: '1' }); // ev：イベントが分かるアプリ
    if (this.lang) q.set('ul', this.lang); // 画面の言語（v1.43.0。チャットの翻訳）
    if (this.create) {
      q.set('create', '1');
      if (this.event) { q.set('event', '1'); q.set('lang', this.lang); }
      if (this.isPublic) { q.set('public', '1'); q.set('lang', this.lang); if (this.freeJoin) q.set('free', '1'); }
    }
    let ws;
    try { ws = new WebSocket(`${this.url}?${q}`); } catch (_) { this.again(); return; }
    this.ws = ws;
    this.gotErr = false;
    ws.onopen = () => {
      clearInterval(this.ping);
      this.ping = setInterval(() => { try { ws.send('ping'); } catch (_) { /* 閉じかけ */ } }, 30000);
    };
    ws.onmessage = (e) => {
      if (e.data === 'pong' || this.ws !== ws) return;
      let m;
      try { m = JSON.parse(e.data); } catch (_) { return; }
      this.onMessage(m);
    };
    ws.onclose = () => {
      clearInterval(this.ping);
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.left || this.gotErr) return;
      // 電波が切れたなど：つなぎ直す（作るときに切れたら、次からは入る側として）
      this.create = false;
      this.h.drop?.();
      this.again();
    };
  }

  again() {
    if (this.left) return;
    const wait = Math.min(15000, 1000 * 2 ** Math.min(this.retry++, 4));
    this.timer = setTimeout(() => this.dial(), wait);
  }

  onMessage(m) {
    switch (m.t) {
      case 'hello': {
        const back = !!this.you;
        this.you = m.you;
        this.retry = 0;
        this.h.hello?.(m.you, back, m.song || null, m.room || {});
        this.syncClock();
        break;
      }
      case 'state': this.h.state?.(m); break;
      case 'seeded': this.h.seeded?.(); break;
      case 'ops': {
        const mine = m.from === this.you?.id;
        if (mine) this.unacked = this.unacked.filter((u) => u.cid !== m.cid);
        this.h.ops?.(m, mine);
        break;
      }
      case 'sel': this.h.sel?.(m.id, m.uids || []); break;
      case 'members': this.h.members?.(m.members || []); break;
      case 'song': this.h.song?.(m.song || null); break;
      case 'sig': this.h.sig?.(m.from, m.data); break;
      case 'waiting': this.h.waiting?.(); break;
      case 'knock': this.h.knock?.(m.id, m.nick || ''); break;
      case 'room': this.h.room?.(m.room || {}); break;
      case 'play': this.h.play?.(m); break;
      case 'stop': this.h.stop?.(); break;
      case 'ask': this.h.ask?.(m.id, m.nick || '', m.kind); break;
      case 'grant': this.h.grant?.(m.kind, !!m.ok); break;
      case 'remix': this.h.remix?.(m.id, m.nick || '', m.rollback ? { at: m.rollback, now: m.now || Date.now() } : null); break;
      case 'kicked': this.h.kicked?.(Array.isArray(m.list) ? m.list : []); break;
      case 'snaps': this.h.snaps?.(Array.isArray(m.list) ? m.list : [], m.now || Date.now()); break;
      case 'chat': this.h.chat?.(m); break;
      case 'chatlog': this.h.chatlog?.(Array.isArray(m.list) ? m.list : []); break;
      case 'chatslow': this.h.chatslow?.(); break;
      case 'tr': this.h.tr?.(m); break;
      case 'pb': this.h.pb?.(m); break;
      case 'g': this.h.g?.(m.g || null); break;
      case 'imgs': this.h.imgs?.(Array.isArray(m.list) ? m.list : [], Array.isArray(m.no) ? m.no : []); break;
      case 'imgfull': this.h.imgfull?.(); break;
      case 'snds': this.h.snds?.(Array.isArray(m.list) ? m.list : [], Array.isArray(m.no) ? m.no : []); break;
      case 'sndfull': this.h.sndfull?.(); break;
      case 'ev': this.h.ev?.(m.ev || null); break;
      case 'evres': this.h.evres?.(m); break;
      case 'time': {
        // 時計合わせ：行って帰ってくるのが一番速かったときの値を使う
        const now = Date.now();
        const rtt = now - m.c;
        if (rtt >= 0 && rtt < (this.bestRtt ?? Infinity)) { this.bestRtt = rtt; this.offset = m.s - (m.c + rtt / 2); }
        break;
      }
      case 'err': this.gotErr = true; this.h.err?.(m.code); break;
      default: break;
    }
  }

  send(obj) {
    if (!this.open) return false;
    try { this.ws.send(JSON.stringify(obj)); return true; } catch (_) { return false; }
  }

  // 変更を送る（多いときは分ける）。つながっていないときは、つなぎ直したあとで送る。分けた [{ cid, ops }] を返す
  sendOps(ops) {
    const out = [];
    for (let i = 0; i < ops.length; i += OPS_PER_MSG) {
      const part = { cid: ++this.cid, ops: ops.slice(i, i + OPS_PER_MSG) };
      this.unacked.push(part);
      this.send({ t: 'ops', cid: part.cid, ops: part.ops });
      out.push(part);
    }
    return out;
  }

  // つなぎ直したあと、届いたか分からない変更を送り直す（同じ変更を 2 回送っても結果は同じ）
  resend() {
    for (const u of this.unacked) this.send({ t: 'ops', cid: u.cid, ops: u.ops });
  }

  // 部屋の設定（トラックの数・テンポなど）を、サーバーにあるものを送ってもらう（返事は g）
  askG() { return this.send({ t: 'getg' }); }

  // 部屋を作った人が、最初のリミックスを送る
  seed(ops) {
    for (let i = 0; i < Math.max(1, ops.length); i += OPS_PER_MSG) {
      this.send({ t: 'seed', ops: ops.slice(i, i + OPS_PER_MSG), last: i + OPS_PER_MSG >= ops.length });
    }
  }

  // サーバーの時計（みんなで再生を同時に始めるため）。合わせる前は自分の時計
  serverNow() { return Date.now() + (this.offset || 0); }
  syncClock() {
    this.bestRtt = Infinity;
    for (let i = 0; i < 5; i++) setTimeout(() => this.send({ t: 'time', c: Date.now() }), i * 200);
  }

  // 部屋を作った人だけ：入れる・ことわる・外す・締める・一覧に出すゲーム・部屋の名前・みんなで再生
  admit(id) { this.send({ t: 'admit', id }); }
  deny(id) { this.send({ t: 'deny', id }); }
  kick(id) { this.send({ t: 'kick', id }); }
  // 管理者まわり（v1.27.0）
  makeHost(id) { this.send({ t: 'host', id }); } // 管理者を渡す
  unban(k) { this.send({ t: 'unban', k }); } // 外した人を戻す
  askSnaps() { this.send({ t: 'snaps' }); } // 取っておいた中身の一覧（返事は snaps）
  rollback(id) { this.send({ t: 'rollback', id }); } // その中身に戻す
  lock(on) { this.send({ t: 'lock', on: !!on }); }
  free(on) { this.send({ t: 'free', on: !!on }); } // 公開の部屋：許可なしで入れる
  lockStart(on) { this.send({ t: 'lockstart', on: !!on }); } // 音楽の開始位置は管理者だけ（v1.27.0）
  noAskTracks(on) { this.send({ t: 'noasktracks', on: !!on }); } // トラックの数のお願いを受けない（v1.51.0）
  info(icons) { this.send({ t: 'info', icons }); }
  title(title) { this.send({ t: 'title', title }); }
  grant(id, kind, ok) { this.send({ t: 'grant', id, kind, ok: !!ok }); }

  // 部屋を作った人だけができることを、部屋を作った人にお願いする
  ask(kind) { this.send({ t: 'ask', kind }); }

  // 部屋のリミックスを丸ごと入れ替える（多いときは分ける）
  replace(ops) {
    for (let i = 0; i < Math.max(1, ops.length); i += OPS_PER_MSG) {
      this.send({ t: 'replace', ops: ops.slice(i, i + OPS_PER_MSG), first: i === 0, last: i + OPS_PER_MSG >= ops.length });
    }
  }
  play(beat, at) { this.send({ t: 'play', beat, at }); }
  stop() { this.send({ t: 'stop' }); }
  // 再生バー：再生している位置（秒）・速さ・サーバーの時計。止めたら引数なし
  playbar(s, r, at) { return this.send(s == null ? { t: 'pb' } : { t: 'pb', s, r, at }); }

  // 部屋の画像を載せる（{ k, c, size } の並び。画像そのものは送らない）／ 許可待ちの画像を許可する・拒否する（管理者）
  img(list) { for (let i = 0; i < list.length; i += 50) this.send({ t: 'img', list: list.slice(i, i + 50) }); }
  imgOk(ks, ok) { this.send({ t: 'imgok', ks, ok: !!ok }); }
  // 部屋のカスタム効果音（v1.54.0。画像と同じ形）
  snd(list) { for (let i = 0; i < list.length; i += 50) this.send({ t: 'snd', list: list.slice(i, i + 50) }); }
  sndOk(ks, ok) { this.send({ t: 'sndok', ks, ok: !!ok }); }

  // イベント（主催者だけ）：始める・時間をのばす・今すぐ締め切る・作品を見る・評価へ進む（終わる）・みんなに流す・評価を付ける・閉じる
  evStart(min) { this.send({ t: 'evstart', min }); }
  evAdd(ms) { this.send({ t: 'evtime', add: ms }); }
  evStop() { this.send({ t: 'evtime', stop: true }); }
  evWatch(pk) { this.send({ t: 'evwatch', pk: pk || '' }); }
  evPhase(phase) { this.send({ t: 'evphase', phase }); }
  evShow(pk) { this.send({ t: 'evshow', pk }); }
  evRate(pk, rank, text) { this.send({ t: 'evrate', pk, rank, text }); }
  evClose() { this.send({ t: 'evclose' }); }

  // 端末どうしを直接つなぐための紹介を、相手に渡してもらう
  sendSig(to, data) { return this.send({ t: 'sig', to, data }); }

  leave() {
    this.left = true;
    clearTimeout(this.timer);
    clearInterval(this.ping);
    const ws = this.ws;
    this.ws = null;
    try { ws?.close(1000, 'leave'); } catch (_) { /* もう閉じている */ }
  }
}
