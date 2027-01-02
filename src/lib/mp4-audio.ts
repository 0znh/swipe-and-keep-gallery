// Pulls the audio track out of an MP4/MOV file. iOS cannot always decode a whole video file,
// but it decodes a plain AAC stream. Only the index and the audio bytes are read.
export type Extracted =
  | { kind: "aac"; data: Uint8Array<ArrayBuffer> }
  | { kind: "pcm"; channels: Float32Array[]; sampleRate: number };

type Atom = { type: string; start: number; end: number };

const text = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const read = async (file: Blob, start: number, end: number) => new Uint8Array(await file.slice(start, end).arrayBuffer());

function atoms(b: Uint8Array, from: number, to: number): Atom[] {
  const v = view(b), list: Atom[] = [];
  for (let at = from; at + 8 <= to; ) {
    let size = v.getUint32(at), head = 8;
    if (size === 1) { size = Number(v.getBigUint64(at + 8)); head = 16; }
    else if (size === 0) size = to - at;
    if (size < head || at + size > to) break;
    list.push({ type: text(b, at + 4), start: at + head, end: at + size });
    at += size;
  }
  return list;
}
const child = (b: Uint8Array, parent: Atom | undefined, type: string) =>
  parent && atoms(b, parent.start, parent.end).find((a) => a.type === type);

async function findMoov(file: Blob) {
  for (let at = 0; at + 8 <= file.size; ) {
    const head = await read(file, at, at + 16);
    let size = view(head).getUint32(0);
    if (size === 1) size = Number(view(head).getBigUint64(8));
    else if (size === 0) size = file.size - at;
    if (size < 8) return null;
    if (text(head, 4) === "moov") return read(file, at, at + size);
    at += size;
  }
  return null;
}

// AAC settings are in the "esds" box, directly in the entry or inside "wave" (QuickTime).
function aacConfig(b: Uint8Array, from: number, to: number) {
  let esds = atoms(b, from, to).find((a) => a.type === "esds");
  if (!esds) esds = child(b, atoms(b, from, to).find((a) => a.type === "wave"), "esds");
  if (!esds) return null;
  let at = esds.start + 4;
  const descriptor = () => { const tag = b[at++]; while (b[at++] & 0x80); return tag; };
  if (descriptor() !== 0x03) return null;
  const flags = b[at + 2];
  at += 3;
  if (flags & 0x80) at += 2;
  if (flags & 0x40) at += b[at] + 1;
  if (flags & 0x20) at += 2;
  if (descriptor() !== 0x04 || (b[at] !== 0x40 && b[at] !== 0x67)) return null;
  at += 13;
  if (descriptor() !== 0x05) return null;
  let bit = at * 8;
  const take = (n: number) => { let x = 0; while (n--) { x = (x << 1) | ((b[bit >> 3] >> (7 - (bit & 7))) & 1); bit++; } return x; };
  let type = take(5);
  const rate = take(4), channels = take(4);
  if (type === 5 || type === 29) { take(4); type = take(5); } // HE-AAC: describe the core stream
  return type >= 1 && type <= 4 && rate < 13 && channels >= 1 && channels <= 7 ? { type, rate, channels } : null;
}

// Position and number of samples of every chunk of a track.
function chunks(b: Uint8Array, stbl: Atom) {
  const v = view(b);
  const stco = child(b, stbl, "stco"), offsets = stco ?? child(b, stbl, "co64"), stsc = child(b, stbl, "stsc");
  if (!offsets || !stsc) return [];
  const runs = Array.from({ length: v.getUint32(stsc.start + 4) }, (_, i) => ({
    first: v.getUint32(stsc.start + 8 + 12 * i), samples: v.getUint32(stsc.start + 12 + 12 * i),
  }));
  let run = 0;
  return Array.from({ length: v.getUint32(offsets.start + 4) }, (_, i) => {
    while (run + 1 < runs.length && runs[run + 1].first <= i + 1) run++;
    return {
      offset: stco ? v.getUint32(offsets.start + 8 + 4 * i) : Number(v.getBigUint64(offsets.start + 8 + 8 * i)),
      samples: runs[run]?.samples ?? 0,
    };
  });
}

async function aac(file: Blob, b: Uint8Array, stbl: Atom, config: { type: number; rate: number; channels: number }): Promise<Extracted | null> {
  const v = view(b), stsz = child(b, stbl, "stsz");
  if (!stsz) return null;
  const fixed = v.getUint32(stsz.start + 4), count = v.getUint32(stsz.start + 8);
  const sizeOf = (i: number) => fixed || v.getUint32(stsz.start + 12 + 4 * i);
  let total = 0;
  for (let i = 0; i < count; i++) total += sizeOf(i) + 7;
  if (!count || total > file.size + 7 * count) return null;
  const data = new Uint8Array(total);
  let sample = 0, out = 0;
  for (const chunk of chunks(b, stbl)) {
    const n = Math.min(chunk.samples, count - sample);
    let bytes = 0;
    for (let i = 0; i < n; i++) bytes += sizeOf(sample + i);
    const block = await read(file, chunk.offset, chunk.offset + bytes);
    if (block.length !== bytes) return null;
    for (let i = 0, at = 0; i < n; i++, sample++) {
      const size = sizeOf(sample), length = size + 7;
      data.set([0xff, 0xf1, ((config.type - 1) << 6) | (config.rate << 2) | (config.channels >> 2),
        ((config.channels & 3) << 6) | (length >> 11), (length >> 3) & 0xff, ((length & 7) << 5) | 0x1f, 0xfc], out);
      data.set(block.subarray(at, at + size), out + 7);
      at += size;
      out += length;
    }
  }
  return sample === count ? { kind: "aac", data } : null;
}

// Uncompressed sound, found in some .mov files.
async function pcm(file: Blob, b: Uint8Array, stbl: Atom, entry: Atom & { version: number }): Promise<Extracted | null> {
  const v = view(b), at = entry.start;
  const v2 = entry.version === 2;
  const channels = v2 ? v.getUint32(at + 40) : v.getUint16(at + 16);
  const bits = v2 ? v.getUint32(at + 48) : v.getUint16(at + 18);
  const sampleRate = v2 ? v.getFloat64(at + 32) : v.getUint32(at + 24) >>> 16;
  const flags = v2 ? v.getUint32(at + 52) : 0;
  const float = !!(flags & 1), little = entry.type === "sowt" || (v2 && !(flags & 2));
  if (!channels || ![16, 32].includes(bits) || (float && bits !== 32)) return null;
  if (![8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000].includes(sampleRate)) return null;
  const width = bits / 8, frame = channels * width;
  const list = chunks(b, stbl);
  const frames = list.reduce((sum, c) => sum + c.samples, 0);
  if (!frames || frames * frame > file.size) return null;
  const out = Array.from({ length: Math.min(2, channels) }, () => new Float32Array(frames));
  let done = 0;
  for (const chunk of list) {
    const block = view(await read(file, chunk.offset, chunk.offset + chunk.samples * frame));
    if (block.byteLength !== chunk.samples * frame) return null;
    for (let i = 0; i < chunk.samples; i++, done++) {
      out.forEach((channel, c) => {
        const p = i * frame + c * width;
        channel[done] = float ? block.getFloat32(p, little)
          : bits === 16 ? block.getInt16(p, little) / 32768 : block.getInt32(p, little) / 2147483648;
      });
    }
  }
  return { kind: "pcm", channels: out, sampleRate };
}

/** Returns null when the file is not an MP4/MOV we understand. */
export async function extractAudio(file: Blob): Promise<Extracted | null> {
  try {
    const b = await findMoov(file);
    if (!b) return null;
    const moov = atoms(b, 0, b.length)[0];
    for (const trak of atoms(b, moov.start, moov.end).filter((a) => a.type === "trak")) {
      const mdia = child(b, trak, "mdia"), hdlr = child(b, mdia, "hdlr");
      if (!hdlr || text(b, hdlr.start + 8) !== "soun") continue;
      const stbl = child(b, child(b, mdia, "minf"), "stbl"), stsd = child(b, stbl, "stsd");
      if (!stbl || !stsd) continue;
      const entry = atoms(b, stsd.start + 8, stsd.end)[0];
      if (!entry) continue;
      const version = view(b).getUint16(entry.start + 8);
      let result: Extracted | null = null;
      if (entry.type === "mp4a") {
        const config = aacConfig(b, entry.start + (version === 2 ? 64 : version === 1 ? 44 : 28), entry.end);
        if (config) result = await aac(file, b, stbl, config);
      } else if (["sowt", "twos", "lpcm"].includes(entry.type)) {
        result = await pcm(file, b, stbl, { ...entry, version });
      }
      // Newer iPhones add a second, spatial track: keep looking if this one is unreadable.
      if (result) return result;
    }
    return null;
  } catch {
    return null;
  }
}
