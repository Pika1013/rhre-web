// 今のゲーム（左上のアイコンと名前・トラックの後ろのアイコン）を決める。
// ・区間の決め方は RHRE fresh の Remix.gameSections / getGameSection と同じ
// ・「ゲームの表示」ブロック（RHRE Web だけ）：ブロックがある間だけ、出すゲームを変える・自分で決めた名前と画像を出す・隠す。
//   ブロックが終わると、ふだんの決め方に戻る。音は鳴らない。.rhref では RHRE fresh が読まない所（rhreWebGameDisplays）に保存する
//   （RHRE fresh で開いても「MISSING ENTITY」にならず、今までどおりの表示になる）

export const DISPLAY_GAME_ID = 'rhreWebDisplay';
export const DISPLAY_TYPE = 'gameDisplayEntity';
export const DISPLAY_KEY = 'rhreWebDisplay'; // ブロックの中身（ent.extra に入れる）

export function makeDisplayGame() {
  const game = { id: DISPLAY_GAME_ID, name: 'RHRE Web', series: 'other', icon: null, objects: [], builtin: true, noDisplay: true };
  game.objects.push({ id: `${DISPLAY_GAME_ID}_gameDisplay`, name: 'Game Display', type: DISPLAY_TYPE, game });
  return game;
}

// ブロックの中身：{ mode: 'game'（ゲームを出す）| 'custom'（名前と画像）| 'hide'（隠す）, game, name, texHash, fade }
export function displayOf(ent) {
  const d = ent?.extra?.[DISPLAY_KEY];
  const mode = ['game', 'custom', 'hide'].includes(d?.mode) ? d.mode : 'hide';
  return { mode, game: typeof d?.game === 'string' ? d.game : '', name: typeof d?.name === 'string' ? d.name : '', texHash: typeof d?.texHash === 'string' ? d.texHash : '', fade: !!d?.fade };
}

// End Remix より前の、表示しないゲーム（特殊・カウントなど）以外のブロックを後ろから見て、同じゲームが続く所を 1 つの区間にする。
// ある拍のゲームは「その拍より前に始まった区間のうち一番あと」のもの（最後の区間はそのあともずっと続く）
export function gameSections(remix, info) {
  const sorted = remix.entities.slice().sort((a, b) => a.beat - b.beat);
  const endIdx = sorted.findIndex((e) => e.type === 'endEntity');
  const before = endIdx >= 0 ? sorted.slice(0, endIdx) : sorted;
  const shown = before.filter((e) => e.game && info(e.game.id) && !info(e.game.id).noDisplay).reverse();
  const end = endIdx >= 0 ? sorted[endIdx].beat : Math.max(0, ...remix.entities.map((e) => e.beat + e.width));
  const out = [];
  let cur = null, curEnd = end;
  shown.forEach((e, i) => {
    if (e.game.id !== cur?.id) {
      const prevGame = cur;
      cur = e.game;
      if (prevGame) {
        const prev = shown[i - 1];
        out.push({ start: prev.beat, end: curEnd, game: prevGame });
        curEnd = prev.beat;
      }
    }
  });
  if (cur) out.push({ start: shown[shown.length - 1].beat, end: curEnd, game: shown[shown.length - 1].game });
  return out.sort((a, b) => a.start - b.start);
}
export function sectionAt(sections, beat) {
  let found = null;
  for (const s of sections) { if (s.start < beat) found = s; else break; }
  return found;
}

// 表示の予定：区間と「ゲームの表示」ブロック（あとに始まったものが勝つ）。リミックスが変わったら作り直す
export function displayPlan(remix, info) {
  const blocks = remix.entities
    .filter((e) => e.type === DISPLAY_TYPE && e.width > 0)
    .map((e, i) => ({ start: e.beat, end: e.beat + e.width, i, ...displayOf(e) }))
    .sort((a, b) => a.start - b.start || a.i - b.i);
  return { sections: gameSections(remix, info), blocks };
}

// 何を出すか：{ kind: 'game', game: { id, name, icon } } か { kind: 'custom', name, texHash }。alpha は濃さ（フェードの途中）。
// 何も出さないときは null。ゲームの名前やアイコンの場所は look（gid → { name, icon }）で引く
export function displayAt(plan, beat, look) {
  let blk = null;
  for (const b of plan.blocks) { if (b.start <= beat && beat < b.end) blk = b; else if (b.start > beat) break; }
  const base = () => { const s = sectionAt(plan.sections, beat); return s ? { kind: 'game', game: s.game, alpha: 1 } : null; };
  if (!blk) return base();
  if (blk.mode === 'game') { const g = look(blk.game); return g ? { kind: 'game', game: g, alpha: 1 } : base(); }
  if (blk.mode === 'custom') return { kind: 'custom', name: blk.name, texHash: blk.texHash, alpha: 1 };
  // 隠す：すぐ消す（暗転）か、フェード（はじめの 1 拍で消え、終わりの 1 拍で戻る。短いブロックは半分ずつ）
  if (!blk.fade) return null;
  const F = Math.min(1, (blk.end - blk.start) / 2);
  const a = 1 - Math.min(1, (beat - blk.start) / F, (blk.end - beat) / F);
  const under = base();
  return under && a > 0.001 ? { ...under, alpha: a } : null;
}

// トラックの後ろに並べるアイコンの区切り（RHRE fresh の Game Boundaries）。
// [{ start, end, origin（並べ始める拍）, icon（アイコンの URL）か texHash }]。隠すブロックの所は何も出さない
export function boundarySegments(plan, look) {
  let segs = plan.sections.map((s) => ({ start: s.start, end: s.end, origin: s.start, icon: s.game.icon }));
  for (const b of plan.blocks) {
    // ブロックの所を切り抜いて、ブロックの中身を入れる
    const next = [];
    for (const s of segs) {
      if (s.end <= b.start || s.start >= b.end) { next.push(s); continue; }
      if (s.start < b.start) next.push({ ...s, end: b.start });
      if (s.end > b.end) next.push({ ...s, start: b.end });
    }
    if (b.mode === 'game') { const g = look(b.game); if (g?.icon) next.push({ start: b.start, end: b.end, origin: b.start, icon: g.icon }); }
    else if (b.mode === 'custom' && b.texHash) next.push({ start: b.start, end: b.end, origin: b.start, texHash: b.texHash });
    segs = next;
  }
  return segs.sort((a, b) => a.start - b.start);
}
