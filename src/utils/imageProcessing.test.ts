import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDocumentFilterPixels,
  applyHomographyPoint,
  computeHomography,
  detectDocumentQuadHeuristic,
  estimateWarpedDimensions,
  warpPerspectivePixels,
  type QuadCorners,
} from './imageProcessing';

test('computeHomography maps rectangle corners accurately', () => {
  const src: QuadCorners = [
    { x: 10, y: 20 },
    { x: 110, y: 15 },
    { x: 120, y: 215 },
    { x: 5, y: 210 },
  ];
  const dst: QuadCorners = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 200 },
    { x: 0, y: 200 },
  ];

  const H = computeHomography(src, dst);
  const p0 = applyHomographyPoint(H, 0, 0);
  const p2 = applyHomographyPoint(H, 100, 200);

  assert.ok(Math.abs(p0.x - 10) < 1e-4);
  assert.ok(Math.abs(p0.y - 20) < 1e-4);
  assert.ok(Math.abs(p2.x - 120) < 1e-4);
  assert.ok(Math.abs(p2.y - 215) < 1e-4);
});

test('estimateWarpedDimensions respects aspect ratio and maxDimension', () => {
  const quad: QuadCorners = [
    { x: 0.1, y: 0.1 },
    { x: 0.9, y: 0.1 },
    { x: 0.9, y: 0.9 },
    { x: 0.1, y: 0.9 },
  ];
  const dims = estimateWarpedDimensions(quad, 1000, 2000, 800);
  assert.equal(dims.height, 800);
  assert.equal(dims.width, 400);
});

test('warpPerspectivePixels and applyDocumentFilterPixels produce expected RGBA output', () => {
  const w = 8;
  const h = 8;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < src.length; i += 4) {
    src[i] = 220;
    src[i + 1] = 215;
    src[i + 2] = 210;
    src[i + 3] = 255;
  }
  const warped = warpPerspectivePixels(
    src,
    w,
    h,
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    6,
    6
  );
  assert.equal(warped.length, 6 * 6 * 4);
  assert.equal(warped[3], 255);

  const bw = applyDocumentFilterPixels(warped, 6, 6, {
    filter: 'bw_document',
    brightness: 0,
    contrast: 0,
  });
  assert.equal(bw[0], 255);
  assert.equal(bw[1], 255);
  assert.equal(bw[2], 255);
});

test('detectDocumentQuadHeuristic locates bright document bounds inside dark background', () => {
  const w = 40;
  const h = 40;
  const img = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const insidePaper = x >= 8 && x <= 32 && y >= 6 && y <= 34;
      const val = insidePaper ? 240 : 30;
      img[idx] = val;
      img[idx + 1] = val;
      img[idx + 2] = val;
      img[idx + 3] = 255;
    }
  }
  const quad = detectDocumentQuadHeuristic(img, w, h);
  assert.ok(quad[0].x >= 0.15 && quad[0].x <= 0.3);
  assert.ok(quad[2].x >= 0.7 && quad[2].x <= 0.9);
});
