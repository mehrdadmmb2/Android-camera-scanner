import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive, crc32 } from './zipBuilder';
import { buildPdfFromJpegs } from './pdfBuilder';

test('crc32 produces standard IEEE 802.3 checksum', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(crc32(bytes), 0xcbf43926);
});

test('buildZipArchive emits valid PKZIP headers and entry count', () => {
  const zip = buildZipArchive([
    { path: 'docscanner-compose/build.gradle.kts', content: 'plugins { id("com.android.library") }' },
    { path: 'docscanner-compose/README.md', content: '# DocScanner Compose' },
  ]);

  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  // Local file header signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);

  // End of central directory at end of buffer (22 bytes)
  const eocdOffset = zip.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);
});

test('buildPdfFromJpegs creates multi-page PDF structure with xref and EOF', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdf = buildPdfFromJpegs([
    { jpegBytes: fakeJpeg, widthPx: 800, heightPx: 1100 },
    { jpegBytes: fakeJpeg, widthPx: 1200, heightPx: 900 },
  ]);

  const text = new TextDecoder('latin1').decode(pdf);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('/Count 2'));
  assert.ok(text.includes('/Filter /DCTDecode'));
  assert.ok(text.includes('xref\n0 9\n'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});
