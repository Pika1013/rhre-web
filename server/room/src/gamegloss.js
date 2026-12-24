// チャットの翻訳（v1.43.1）：ゲーム名の辞書。js/gamenames.js（設定の「ゲーム名を日本語で表示」と同じ、作者が書いた一覧）を使い、
// メッセージに出てくるゲーム名を、訳す先の言語の名前で書くよう AI に伝える。日本語へは日本語の名前、ほかの言語へは英語の名前
// （アプリは日本語のほかは英語のゲーム名を出す）。辞書はサーバーが持つ（訳は部屋の人で使い回すので、アプリからは受け取らない）
import { GAME_NAMES_JA } from '../../../js/gamenames.js';

const strip = (s) => s.replace(/\s*[（(][^)）]*[)）]\s*$/u, '').trim(); // 「 (GBA)」などを外す
const EN = new Map(); // 英語（小文字）→ [英語, 日本語]
const JA = new Map(); // 日本語 → [日本語, 英語]
const addEn = (en, ja) => { const k = en.toLowerCase(); if (en && ja && !EN.has(k)) EN.set(k, [en, ja]); };
const addJa = (ja, en) => { if (en && ja && !JA.has(ja)) JA.set(ja, [ja, en]); };
const LIST = Object.entries(GAME_NAMES_JA);
for (const [en, ja] of LIST) { addEn(en, ja); addJa(ja, en); }
// 「 (GBA)」などを外した名前・頭の The を外した名前（同じ名前がいくつかあれば、一覧で先のもの）
for (const [en, ja] of LIST) {
  const be = strip(en), bj = strip(ja);
  addEn(be, bj); addJa(bj, be);
  if (/^the\s/i.test(be)) addEn(be.replace(/^the\s+/i, ''), bj);
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alt = (keys) => keys.sort((a, b) => b.length - a.length).map(esc).join('|');
// 英語は単語の切れ目で、大文字小文字を問わず。日本語は 3 文字以上だけ（「会話」「合図」「侍」などは普通のことばと区別できない）
const EN_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${alt([...EN.keys()].filter((k) => k.length >= 4))})(?![\\p{L}\\p{N}])`, 'giu');
const JA_RE = new RegExp(`(?:${alt([...JA.keys()].filter((k) => [...k].length >= 3))})`, 'gu');

// text に出てくるゲーム名と、to の言語での書き方の組（10 個まで）
export function gameGloss(text, to) {
  const out = new Map();
  const s = String(text || '');
  if (to === 'ja') {
    for (const m of s.matchAll(EN_RE)) { const v = EN.get(m[0].toLowerCase()); if (v) out.set(m[0], v[1]); }
  } else {
    for (const m of s.matchAll(JA_RE)) { const v = JA.get(m[0]); if (v) out.set(m[0], v[1]); }
    for (const m of s.matchAll(EN_RE)) { const v = EN.get(m[0].toLowerCase()); if (v) out.set(m[0], v[0]); }
  }
  return [...out].slice(0, 10);
}
// AI への指示に足す文
export const glossText = (g) => (g.length
  ? ` These are Rhythm Heaven game names. When they refer to the game, write them exactly like this: ${g.map(([a, b]) => `"${a}" → "${b}"`).join(', ')}.`
  : '');
