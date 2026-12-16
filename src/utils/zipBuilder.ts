export interface ZipEntryInput {
  path: string;
  content: string | Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16LE(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value & 0xffff, true);
}

function writeUint32LE(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

/**
 * Creates a standard PKZIP archive (STORE mode, UTF-8 filenames) with valid CRC-32 checksums.
 */
export function buildZipArchive(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const cleanPath = entry.path.replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanPath);
    const dataBytes =
      typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
    const checksum = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lhView = new DataView(localHeader.buffer);
    writeUint32LE(lhView, 0, 0x04034b50); // Local file header signature
    writeUint16LE(lhView, 4, 20); // Version needed (2.0)
    writeUint16LE(lhView, 6, 0x0800); // UTF-8 filename flag
    writeUint16LE(lhView, 8, 0); // Compression method: 0 (STORE)
    writeUint16LE(lhView, 10, dosTime);
    writeUint16LE(lhView, 12, dosDate);
    writeUint32LE(lhView, 14, checksum);
    writeUint32LE(lhView, 18, dataBytes.length);
    writeUint32LE(lhView, 22, dataBytes.length);
    writeUint16LE(lhView, 26, nameBytes.length);
    writeUint16LE(lhView, 28, 0); // Extra field length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const chView = new DataView(centralHeader.buffer);
    writeUint32LE(chView, 0, 0x02014b50); // Central directory signature
    writeUint16LE(chView, 4, 20); // Version made by
    writeUint16LE(chView, 6, 20); // Version needed
    writeUint16LE(chView, 8, 0x0800); // UTF-8 flag
    writeUint16LE(chView, 10, 0); // Compression: STORE
    writeUint16LE(chView, 12, dosTime);
    writeUint16LE(chView, 14, dosDate);
    writeUint32LE(chView, 16, checksum);
    writeUint32LE(chView, 20, dataBytes.length);
    writeUint32LE(chView, 24, dataBytes.length);
    writeUint16LE(chView, 28, nameBytes.length);
    writeUint16LE(chView, 30, 0); // Extra length
    writeUint16LE(chView, 32, 0); // Comment length
    writeUint16LE(chView, 34, 0); // Disk number start
    writeUint16LE(chView, 36, 0); // Internal attrs
    writeUint32LE(chView, 38, 0); // External attrs
    writeUint32LE(chView, 42, offset); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  writeUint32LE(eocdView, 0, 0x06054b50); // End of central directory signature
  writeUint16LE(eocdView, 4, 0);
  writeUint16LE(eocdView, 6, 0);
  writeUint16LE(eocdView, 8, entries.length);
  writeUint16LE(eocdView, 10, entries.length);
  writeUint32LE(eocdView, 12, centralSize);
  writeUint32LE(eocdView, 16, offset);
  writeUint16LE(eocdView, 20, 0);

  const totalSize = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const chunk of localChunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  output.set(eocd, cursor);
  return output;
}
