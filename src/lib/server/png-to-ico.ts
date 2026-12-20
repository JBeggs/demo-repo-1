/** Build a Windows ICO containing embedded PNG images (Vista+). */
export function pngBuffersToIco(pngs: { size: number; data: Buffer }[]): Buffer {
  if (!pngs.length) throw new Error('ICO requires at least one PNG');
  const count = pngs.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let dataOffset = headerSize + dirEntrySize * count;
  const parts: Buffer[] = [];
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  parts.push(header);
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(dirEntrySize);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[4] = 1;
    entry[6] = 32;
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(dataOffset, 12);
    parts.push(entry);
    dataOffset += data.length;
  }
  for (const { data } of pngs) parts.push(data);
  return Buffer.concat(parts);
}

export function parseIcoEmbeddedPngs(ico: Buffer): { sizes: number[]; validPng: boolean[] } {
  const count = ico.readUInt16LE(4);
  const sizes: number[] = [];
  const validPng: boolean[] = [];
  let off = 6;
  const entries: { size: number; bytes: number; offset: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const w = ico[off] === 0 ? 256 : ico[off];
    const h = ico[off + 1] === 0 ? 256 : ico[off + 1];
    entries.push({
      size: Math.min(w, h),
      bytes: ico.readUInt32LE(off + 8),
      offset: ico.readUInt32LE(off + 12),
    });
    off += 16;
  }
  for (const e of entries) {
    sizes.push(e.size);
    const slice = ico.subarray(e.offset, e.offset + e.bytes);
    validPng.push(slice[0] === 0x89 && slice[1] === 0x50);
  }
  return { sizes, validPng };
}
