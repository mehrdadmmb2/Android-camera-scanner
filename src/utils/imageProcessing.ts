export interface Point2D {
  x: number; // normalized [0..1] or pixel coordinate depending on function
  y: number;
}

export type QuadCorners = [Point2D, Point2D, Point2D, Point2D]; // TL, TR, BR, BL

export type DocumentFilterType =
  | 'original'
  | 'magic_color'
  | 'bw_document'
  | 'grayscale'
  | 'sharpen';

export interface EditAdjustments {
  filter: DocumentFilterType;
  brightness: number; // -50 to +50
  contrast: number; // -50 to +50
  rotationDeg: number; // 0, 90, 180, 270
}

/**
 * Solves an 8x8 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-10) {
      throw new Error('Degenerate perspective quad');
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) {
      M[col][c] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor !== 0) {
        for (let c = col; c <= n; c++) {
          M[r][c] -= factor * M[col][c];
        }
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes a 3x3 homography matrix mapping dst points -> src points (for inverse warping).
 * Each corner pair maps dstCorners[i] -> srcCorners[i].
 */
export function computeHomography(
  srcCorners: QuadCorners,
  dstCorners: QuadCorners
): number[] {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = srcCorners[i].x;
    const sy = srcCorners[i].y;
    const dx = dstCorners[i].x;
    const dy = dstCorners[i].y;

    A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
    b.push(sx);
    A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
    b.push(sy);
  }

  const h = solveLinearSystem8(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomographyPoint(H: number[], x: number, y: number): Point2D {
  const denom = H[6] * x + H[7] * y + H[8];
  if (Math.abs(denom) < 1e-8) {
    return { x: 0, y: 0 };
  }
  return {
    x: (H[0] * x + H[1] * y + H[2]) / denom,
    y: (H[3] * x + H[4] * y + H[5]) / denom,
  };
}

/**
 * Estimates reasonable output pixel dimensions from a normalized quad on an image of size (srcW, srcH).
 */
export function estimateWarpedDimensions(
  normalizedQuad: QuadCorners,
  srcW: number,
  srcH: number,
  maxDimension = 1200
): { width: number; height: number } {
  const pts = normalizedQuad.map((p) => ({ x: p.x * srcW, y: p.y * srcH }));
  const dist = (a: Point2D, b: Point2D) => Math.hypot(a.x - b.x, a.y - b.y);
  const topW = dist(pts[0], pts[1]);
  const bottomW = dist(pts[3], pts[2]);
  const leftH = dist(pts[0], pts[3]);
  const rightH = dist(pts[1], pts[2]);

  let w = Math.max(120, Math.round((topW + bottomW) / 2));
  let h = Math.max(120, Math.round((leftH + rightH) / 2));

  const scale = Math.min(1, maxDimension / Math.max(w, h));
  w = Math.max(64, Math.round(w * scale));
  h = Math.max(64, Math.round(h * scale));
  return { width: w, height: h };
}

/**
 * Performs bilinear perspective warp on raw RGBA ImageData arrays.
 */
export function warpPerspectivePixels(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  normalizedQuad: QuadCorners,
  dstW: number,
  dstH: number
): Uint8ClampedArray {
  const srcPts: QuadCorners = [
    { x: normalizedQuad[0].x * srcW, y: normalizedQuad[0].y * srcH },
    { x: normalizedQuad[1].x * srcW, y: normalizedQuad[1].y * srcH },
    { x: normalizedQuad[2].x * srcW, y: normalizedQuad[2].y * srcH },
    { x: normalizedQuad[3].x * srcW, y: normalizedQuad[3].y * srcH },
  ];
  const dstPts: QuadCorners = [
    { x: 0, y: 0 },
    { x: dstW - 1, y: 0 },
    { x: dstW - 1, y: dstH - 1 },
    { x: 0, y: dstH - 1 },
  ];

  // Inverse homography maps dst (rect) -> src (skewed quad)
  const H = computeHomography(srcPts, dstPts);
  const out = new Uint8ClampedArray(dstW * dstH * 4);

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const denom = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / denom;
      const sy = (H[3] * x + H[4] * y + H[5]) / denom;

      const dstIdx = (y * dstW + x) * 4;
      const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
      const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
      const x1 = Math.min(srcW - 1, x0 + 1);
      const y1 = Math.min(srcH - 1, y0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      const fy = Math.max(0, Math.min(1, sy - y0));

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      out[dstIdx] = Math.round(
        srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11
      );
      out[dstIdx + 1] = Math.round(
        srcData[i00 + 1] * w00 +
          srcData[i10 + 1] * w10 +
          srcData[i01 + 1] * w01 +
          srcData[i11 + 1] * w11
      );
      out[dstIdx + 2] = Math.round(
        srcData[i00 + 2] * w00 +
          srcData[i10 + 2] * w10 +
          srcData[i01 + 2] * w01 +
          srcData[i11 + 2] * w11
      );
      out[dstIdx + 3] = 255;
    }
  }
  return out;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Applies CamScanner-style document filters + brightness & contrast on RGBA pixels.
 */
export function applyDocumentFilterPixels(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  adjustments: Omit<EditAdjustments, 'rotationDeg'>
): Uint8ClampedArray {
  const { filter, brightness, contrast } = adjustments;
  const out = new Uint8ClampedArray(srcData.length);
  const contrastFactor = (259 * (contrast * 2.2 + 255)) / (255 * (259 - contrast * 2.2));
  const brightOffset = brightness * 2.0;

  // First pass: color / tone transform
  for (let i = 0; i < srcData.length; i += 4) {
    let r = srcData[i];
    let g = srcData[i + 1];
    let b = srcData[i + 2];

    if (filter === 'magic_color') {
      // Brighten paper whites, deepen dark ink, and slightly boost saturation
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const gain = luma > 135 ? 1.24 : 0.86;
      const mean = (r + g + b) / 3;
      const sat = 1.22;
      r = clampByte((mean + (r - mean) * sat) * gain + (luma > 160 ? 18 : -10));
      g = clampByte((mean + (g - mean) * sat) * gain + (luma > 160 ? 18 : -10));
      b = clampByte((mean + (b - mean) * sat) * gain + (luma > 160 ? 18 : -10));
    } else if (filter === 'grayscale') {
      const gray = clampByte(0.299 * r + 0.587 * g + 0.114 * b);
      r = gray;
      g = gray;
      b = gray;
    } else if (filter === 'bw_document') {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      // High-contrast crisp document binarization with smooth anti-aliased transition
      const normalized = (gray - 138) * 3.8 + 128;
      const bw = clampByte(normalized);
      r = bw;
      g = bw;
      b = bw;
    }

    // Apply user brightness & contrast
    if (brightness !== 0 || contrast !== 0) {
      r = clampByte(contrastFactor * (r + brightOffset - 128) + 128);
      g = clampByte(contrastFactor * (g + brightOffset - 128) + 128);
      b = clampByte(contrastFactor * (b + brightOffset - 128) + 128);
    }

    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = 255;
  }

  // Optional 3x3 unsharp mask for 'sharpen'
  if (filter === 'sharpen' && width > 2 && height > 2) {
    const copy = new Uint8ClampedArray(out);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        const up = ((y - 1) * width + x) * 4;
        const dn = ((y + 1) * width + x) * 4;
        const lf = (y * width + (x - 1)) * 4;
        const rt = (y * width + (x + 1)) * 4;
        for (let c = 0; c < 3; c++) {
          const val =
            5 * copy[idx + c] -
            copy[up + c] -
            copy[dn + c] -
            copy[lf + c] -
            copy[rt + c];
          out[idx + c] = clampByte(val);
        }
      }
    }
  }

  return out;
}

/**
 * Heuristic bright-paper boundary detector for auto-snap in the simulator.
 * Scans inward from each edge looking for sustained high-luminance paper region.
 */
export function detectDocumentQuadHeuristic(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): QuadCorners {
  const isBright = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    return lum > 155;
  };

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let brightCount = 0;

  const step = Math.max(2, Math.floor(Math.min(width, height) / 90));
  for (let y = step; y < height - step; y += step) {
    for (let x = step; x < width - step; x += step) {
      if (isBright(x, y)) {
        brightCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (brightCount < 16 || maxX - minX < width * 0.2 || maxY - minY < height * 0.2) {
    return [
      { x: 0.08, y: 0.08 },
      { x: 0.92, y: 0.08 },
      { x: 0.92, y: 0.92 },
      { x: 0.08, y: 0.92 },
    ];
  }

  // Refine each corner by finding the closest bright pixel to the image corners
  const findCorner = (tx: number, ty: number) => {
    let bestX = minX;
    let bestY = minY;
    let bestScore = Infinity;
    for (let y = minY; y <= maxY; y += step) {
      for (let x = minX; x <= maxX; x += step) {
        if (isBright(x, y)) {
          const d = Math.hypot(x - tx, y - ty);
          if (d < bestScore) {
            bestScore = d;
            bestX = x;
            bestY = y;
          }
        }
      }
    }
    return {
      x: Math.max(0.02, Math.min(0.98, bestX / width)),
      y: Math.max(0.02, Math.min(0.98, bestY / height)),
    };
  };

  return [
    findCorner(0, 0),
    findCorner(width, 0),
    findCorner(width, height),
    findCorner(0, height),
  ];
}
