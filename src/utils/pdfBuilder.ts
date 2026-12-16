export interface PdfImagePage {
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

export function base64ToUint8Array(base64OrDataUrl: string): Uint8Array {
  const commaIdx = base64OrDataUrl.indexOf(',');
  const rawBase64 = commaIdx >= 0 ? base64OrDataUrl.slice(commaIdx + 1) : base64OrDataUrl;
  const binary = atob(rawBase64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a standard multi-page PDF 1.4 document embedding JPEG images
 * fitted to A4 portrait/landscape pages with accurate cross-reference byte offsets.
 */
export function buildPdfFromJpegs(pages: PdfImagePage[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Cannot generate a PDF with zero pages.');
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0 is always free
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  // Header
  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..N-1):
  //   pageObj = 3 + i * 3
  //   contentObj = 3 + i * 3 + 1
  //   imageObj = 3 + i * 3 + 2
  const pageRefs: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    pageRefs.push(`${3 + i * 3} 0 R`);
  }

  // Object 1: Catalog
  offsets[1] = byteLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets[2] = byteLength;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs.join(' ')} ] /Count ${pages.length} >>\nendobj\n`);

  // Page objects
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const pageObjId = 3 + i * 3;
    const contentObjId = pageObjId + 1;
    const imageObjId = pageObjId + 2;

    // A4 points: 595.28 x 841.89 (choose orientation matching image)
    const isLandscape = p.widthPx > p.heightPx;
    const pageW = isLandscape ? 841.89 : 595.28;
    const pageH = isLandscape ? 595.28 : 841.89;
    const margin = 18;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const scale = Math.min(maxW / p.widthPx, maxH / p.heightPx);
    const drawW = +(p.widthPx * scale).toFixed(2);
    const drawH = +(p.heightPx * scale).toFixed(2);
    const x = +((pageW - drawW) / 2).toFixed(2);
    const y = +((pageH - drawH) / 2).toFixed(2);

    const contentStream = `q\n${drawW} 0 0 ${drawH} ${x} ${y} cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);

    // Page object
    offsets[pageObjId] = byteLength;
    pushStr(
      `${pageObjId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
        `/Resources << /XObject << /Im0 ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\n` +
        `endobj\n`
    );

    // Content stream object
    offsets[contentObjId] = byteLength;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`
    );
    pushBytes(contentBytes);
    pushStr('\nendstream\nendobj\n');

    // Image XObject (DCTDecode JPEG)
    offsets[imageObjId] = byteLength;
    pushStr(
      `${imageObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${p.widthPx} /Height ${p.heightPx} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\n` +
        `stream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = byteLength;
  const totalObjects = 2 + pages.length * 3 + 1;
  pushStr(`xref\n0 ${totalObjects}\n`);
  pushStr('0000000000 65535 f \n');
  for (let objId = 1; objId < totalObjects; objId++) {
    const offStr = String(offsets[objId]).padStart(10, '0');
    pushStr(`${offStr} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const result = new Uint8Array(byteLength);
  let pos = 0;
  for (const c of chunks) {
    result.set(c, pos);
    pos += c.length;
  }
  return result;
}
