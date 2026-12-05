// .mp4・.mov などの動画のファイルから、音声だけの .m4a を作る（みんなで編集で、部屋の曲を送るとき。v1.23.1）。
// 音は作り直さない。音声のトラックの箱（trak）と音のデータだけを、映像を抜いて組み直す。
// 音声のトラックの中身（edts・stsd など）はそのまま写すので、どのブラウザで読んでも、元の動画から読んだ音とまったく同じになる
// （曲と効果音のタイミングも変わらない）。
// 映像の無いファイル・音声の無いファイル・分割された形（moof のある fragmented MP4）・読めない形のときは null（そのまま送る）。

export function extractMp4Audio(bytes) {
  try {
    return extract(bytes);
  } catch (_) {
    return null;
  }
}

// 箱（box）を順に読む：{ type, start（箱の頭）, head（中身の頭）, end }
function boxes(dv, from, to) {
  const out = [];
  let p = from;
  while (p + 8 <= to) {
    let size = dv.getUint32(p);
    const type = String.fromCharCode(dv.getUint8(p + 4), dv.getUint8(p + 5), dv.getUint8(p + 6), dv.getUint8(p + 7));
    let head = p + 8;
    if (size === 1) {
      const hi = dv.getUint32(p + 8), lo = dv.getUint32(p + 12);
      size = hi * 2 ** 32 + lo;
      head = p + 16;
    } else if (size === 0) {
      size = to - p;
    }
    if (size < head - p || p + size > to) throw new Error('box');
    out.push({ type, start: p, head, end: p + size });
    p += size;
  }
  return out;
}
const child = (dv, box, type) => boxes(dv, box.head, box.end).find((b) => b.type === type) || null;

function extract(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const top = boxes(dv, 0, bytes.byteLength);
  if (top.some((b) => b.type === 'moof')) return null; // 分割された形は組み直さない
  const moov = top.find((b) => b.type === 'moov');
  if (!moov) return null;
  const mv = boxes(dv, moov.head, moov.end);
  const mvhd = mv.find((b) => b.type === 'mvhd');
  const traks = mv.filter((b) => b.type === 'trak');
  const handlerOf = (trak) => {
    const hdlr = child(dv, child(dv, trak, 'mdia') || { head: 0, end: 0 }, 'hdlr');
    if (!hdlr) return '';
    const p = hdlr.head + 8; // version・flags（4）と pre_defined（4）のあと
    return String.fromCharCode(dv.getUint8(p), dv.getUint8(p + 1), dv.getUint8(p + 2), dv.getUint8(p + 3));
  };
  const audio = traks.find((t) => handlerOf(t) === 'soun');
  if (!mvhd || !audio) return null;
  if (!traks.some((t) => handlerOf(t) === 'vide')) return null; // もともと音声だけなら、そのまま送る

  const stbl = child(dv, child(dv, child(dv, audio, 'mdia'), 'minf'), 'stbl');
  if (!stbl) return null;
  const st = boxes(dv, stbl.head, stbl.end);
  const stsz = st.find((b) => b.type === 'stsz');
  const stsc = st.find((b) => b.type === 'stsc');
  const stco = st.find((b) => b.type === 'stco' || b.type === 'co64');
  if (!stsz || !stsc || !stco) return null; // stz2（小さい形の大きさ表）などは扱わない

  // 音のかたまり（chunk）ごとの、元の場所と大きさ
  const wide = stco.type === 'co64';
  const nChunks = dv.getUint32(stco.head + 4);
  const offsets = new Array(nChunks);
  for (let i = 0; i < nChunks; i++) {
    const p = stco.head + 8 + i * (wide ? 8 : 4);
    offsets[i] = wide ? dv.getUint32(p) * 2 ** 32 + dv.getUint32(p + 4) : dv.getUint32(p);
  }
  const fixedSize = dv.getUint32(stsz.head + 4);
  const nSamples = dv.getUint32(stsz.head + 8);
  const sampleSize = (i) => (fixedSize || dv.getUint32(stsz.head + 12 + i * 4));
  const nRuns = dv.getUint32(stsc.head + 4);
  const runs = [];
  for (let i = 0; i < nRuns; i++) {
    const p = stsc.head + 8 + i * 12;
    runs.push({ first: dv.getUint32(p), per: dv.getUint32(p + 4) });
  }
  if (!runs.length) return null;
  const sizes = new Array(nChunks);
  let sample = 0, r = 0, total = 0;
  for (let c = 0; c < nChunks; c++) {
    while (r + 1 < runs.length && runs[r + 1].first <= c + 1) r++;
    let s = 0;
    for (let k = 0; k < runs[r].per && sample < nSamples; k++) s += sampleSize(sample++);
    sizes[c] = s;
    if (offsets[c] + s > bytes.byteLength) return null;
    total += s;
  }

  // 新しいファイル：ftyp ＋ moov（mvhd と音声のトラックだけ）＋ mdat（音のデータだけ）
  const brands = ['M4A ', 'mp42', 'isom'];
  const ftypLen = 16 + brands.length * 4;
  const mvhdLen = mvhd.end - mvhd.start;
  const trakLen = audio.end - audio.start;
  const moovLen = 8 + mvhdLen + trakLen;
  const mdatHead = total + 8 > 0xffffffff ? 16 : 8;
  const outLen = ftypLen + moovLen + mdatHead + total;
  const out = new Uint8Array(outLen);
  const ov = new DataView(out.buffer);
  const tag = (p, s) => { for (let i = 0; i < 4; i++) out[p + i] = s.charCodeAt(i); };
  let p = 0;
  ov.setUint32(p, ftypLen); tag(p + 4, 'ftyp'); tag(p + 8, 'M4A '); ov.setUint32(p + 12, 0);
  brands.forEach((b, i) => tag(p + 16 + i * 4, b));
  p += ftypLen;
  ov.setUint32(p, moovLen); tag(p + 4, 'moov');
  out.set(bytes.subarray(mvhd.start, mvhd.end), p + 8);
  const trakAt = p + 8 + mvhdLen;
  out.set(bytes.subarray(audio.start, audio.end), trakAt);
  p += moovLen;
  if (mdatHead === 16) { ov.setUint32(p, 1); tag(p + 4, 'mdat'); ov.setUint32(p + 8, Math.floor((total + 16) / 2 ** 32)); ov.setUint32(p + 12, (total + 16) >>> 0); }
  else { ov.setUint32(p, total + 8); tag(p + 4, 'mdat'); }
  const dataAt = p + mdatHead;
  // 音のデータを写し、写したトラックの stco・co64 を新しい場所に書き換える（表の大きさは変えない）
  const stcoAt = trakAt + (stco.head - audio.start);
  let q = dataAt;
  for (let c = 0; c < nChunks; c++) {
    out.set(bytes.subarray(offsets[c], offsets[c] + sizes[c]), q);
    const e = stcoAt + 8 + c * (wide ? 8 : 4);
    if (wide) { ov.setUint32(e, Math.floor(q / 2 ** 32)); ov.setUint32(e + 4, q >>> 0); }
    else { if (q > 0xffffffff) return null; ov.setUint32(e, q); }
    q += sizes[c];
  }
  return out;
}
