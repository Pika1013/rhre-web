// チャットの翻訳（v1.43.0）：メッセージの言語を見分ける（訳すかどうかに使う）・訳した文を少しだけ斜めにする。訳すのは部屋のサーバー（Cloudflare の AI）

// 文の言語を見分ける（チャットの短い文向けの、簡単な見分け方）。見分けられなければ null
const WORDS = {
  en: 'the and is are you i it to of this that what my me we im i\'m dont don\'t can do not so just have with for was be your how please thanks thank yes hi hello lol sorry see will',
  es: 'el la los las que de y es en un una por para con muy pero como qué sí hola gracias yo tu tú está estoy eres soy también bien',
  fr: 'le la les de des et est un une je tu il pas que qui pour avec ce c\'est oui non merci bonjour salut très mais ça suis es on',
  de: 'der die das und ist ich du nicht ein eine mit zu auf es wir ja nein danke hallo sehr aber wie was bin bist auch noch',
};
const WORD_SETS = Object.fromEntries(Object.entries(WORDS).map(([l, s]) => [l, new Set(s.split(' '))]));
export function guessLang(text) {
  const s = String(text || '').replace(/https?:\/\/\S+/g, ' ');
  if (/[\u3040-\u30ff]/.test(s)) return 'ja'; // ひらがな・カタカナ
  if (/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/.test(s)) return 'ko';
  const han = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  if (han) return han >= 5 ? 'zh-Hant' : null; // 漢字だけの短い文は、日本語か中国語か分からない
  const words = s.toLowerCase().match(/[a-zà-öø-ÿß']+/g) || [];
  // 短すぎるもの（ok・gg・lol など。訳しても同じ）と、笑いの www は訳さない
  if (words.join('').length < 4 || /^w+$/.test(words.join(''))) return null;
  const score = { en: 0, es: 0, fr: 0, de: 0 };
  for (const w of words) for (const l of Object.keys(score)) if (WORD_SETS[l].has(w)) score[l] += 1;
  if (/[ñ¿¡]/i.test(s)) score.es += 2;
  if (/[çœàèùâêîôûëï]/i.test(s)) score.fr += 2;
  if (/[äöüß]/i.test(s)) score.de += 2;
  if (/[áíóú]/i.test(s)) score.es += 1;
  if (/é/i.test(s)) { score.fr += 1; score.es += 0.5; }
  let best = 'en';
  for (const l of ['es', 'fr', 'de']) if (score[l] > score[best]) best = l;
  return best;
}

// 訳した文を少しだけ斜めにする（7°）。ブラウザの斜体（font-style: italic）は傾きが強く、ゆるい角度を指定してもまっすぐになるので、
// 文字（英語などは単語）を 1 つずつ小さな箱（.sl）に入れて CSS で傾ける。句読点・小さい字・ーは前の字と、開きかっこは次の字と同じ箱にして、
// 行の頭や終わりに来ないようにする。空白はそのまま（そこで行を折り返す）
const SL_CJK = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/u;
const SL_NO_START = /[、。，．・：；！？!?,.)\]）」』】〉》〕｝"”’ーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ…‥〜～]/u;
const SL_NO_END = /[（(\[「『【〈《〔｛"“‘]/u;
export function slantTokens(text) {
  const ch = [...String(text ?? '')];
  const out = [];
  let i = 0;
  while (i < ch.length) {
    if (/\s/u.test(ch[i])) {
      let s = '';
      while (i < ch.length && /\s/u.test(ch[i])) s += ch[i++];
      out.push([s, false]);
      continue;
    }
    let s = '';
    while (i < ch.length && SL_NO_END.test(ch[i])) s += ch[i++];
    if (i < ch.length && SL_CJK.test(ch[i])) s += ch[i++];
    else while (i < ch.length && !/\s/u.test(ch[i]) && !SL_CJK.test(ch[i])) s += ch[i++];
    while (i < ch.length && SL_NO_START.test(ch[i])) s += ch[i++];
    if (!s) s = ch[i++];
    out.push([s, true]);
  }
  return out;
}
export function slantInto(el, text) {
  el.textContent = '';
  for (const [s, box] of slantTokens(text)) {
    if (!box) { el.appendChild(document.createTextNode(s)); continue; }
    const sp = document.createElement('span');
    sp.className = 'sl';
    sp.textContent = s;
    el.appendChild(sp);
  }
}
