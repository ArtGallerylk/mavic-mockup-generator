import type { Point2D, Quad2D } from '../types/mockup';

export type Matrix3x3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

/**
 * Solves an 8x8 linear system Ax = b using Gaussian elimination with partial pivoting.
 */
function solveLinear8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = r;
      }
    }
    if (maxRow !== col) {
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
    }

    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) {
      throw new Error('Singular matrix in perspective homography');
    }

    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

/**
 * Computes the 3x3 planar projective homography mapping `src` quad to `dst` quad.
 */
export function computeHomography(src: Quad2D, dst: Quad2D): Matrix3x3 {
  const srcPts: Point2D[] = [src.tl, src.tr, src.br, src.bl];
  const dstPts: Point2D[] = [dst.tl, dst.tr, dst.br, dst.bl];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [sx, sy] = srcPts[i];
    const [dx, dy] = dstPts[i];
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const h = solveLinear8(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomography(H: Matrix3x3, [x, y]: Point2D): Point2D {
  const w = H[6] * x + H[7] * y + H[8];
  return [
    (H[0] * x + H[1] * y + H[2]) / w,
    (H[3] * x + H[4] * y + H[5]) / w,
  ];
}

export function invertMatrix3x3(m: Matrix3x3): Matrix3x3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const H = -(a * f - c * d);
  const I = a * e - b * d;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) {
    throw new Error('Non-invertible homography');
  }
  const invDet = 1 / det;
  return [
    A * invDet, D * invDet, G * invDet,
    B * invDet, E * invDet, H * invDet,
    C * invDet, F * invDet, I * invDet,
  ];
}

interface EdgeLine {
  nx: number;
  ny: number;
  c: number;
}

/**
 * Precomputes inward-pointing normalized edge lines for a clockwise convex quad [tl, tr, br, bl].
 * Signed distance > 0 means inside the quad (in destination pixels).
 */
function buildInwardEdgeLines(quad: Quad2D): EdgeLine[] {
  const pts: Point2D[] = [quad.tl, quad.tr, quad.br, quad.bl];
  const lines: EdgeLine[] = [];
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 4];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    // Clockwise in screen coords (y down): inward normal is (-dy, dx)
    const nx = -dy / len;
    const ny = dx / len;
    const c = -(nx * x1 + ny * y1);
    lines.push({ nx, ny, c });
  }
  return lines;
}

export interface WarpOptions {
  /** Apply subtle studio top-spotlight & left-falloff shading matching the PSD lighting */
  studioLighting?: boolean;
}

/**
 * Warps `srcCanvas` onto `dstCtx` filling `dstQuad` using exact inverse projective homography
 * with bilinear filtering and subpixel edge anti-aliasing.
 */
export function drawPerspectiveQuad(
  dstCtx: CanvasRenderingContext2D,
  srcCanvas: HTMLCanvasElement,
  dstQuad: Quad2D,
  options: WarpOptions = {}
): void {
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) return;

  const srcData = srcCtx.getImageData(0, 0, sw, sh).data;

  const dstW = dstCtx.canvas.width;
  const dstH = dstCtx.canvas.height;

  const xs = [dstQuad.tl[0], dstQuad.tr[0], dstQuad.br[0], dstQuad.bl[0]];
  const ys = [dstQuad.tl[1], dstQuad.tr[1], dstQuad.br[1], dstQuad.bl[1]];

  const minX = Math.max(0, Math.floor(Math.min(...xs)) - 2);
  const maxX = Math.min(dstW - 1, Math.ceil(Math.max(...xs)) + 2);
  const minY = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  const maxY = Math.min(dstH - 1, Math.ceil(Math.max(...ys)) + 2);

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  if (boxW <= 0 || boxH <= 0) return;

  const srcQuad: Quad2D = {
    tl: [0, 0],
    tr: [sw - 1, 0],
    br: [sw - 1, sh - 1],
    bl: [0, sh - 1],
  };

  const H = computeHomography(srcQuad, dstQuad);
  const Hinv = invertMatrix3x3(H);
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = Hinv;

  const edgeLines = buildInwardEdgeLines(dstQuad);
  const dstImg = dstCtx.getImageData(minX, minY, boxW, boxH);
  const dstData = dstImg.data;
  const applyLighting = options.studioLighting ?? false;

  const maxU = sw - 1;
  const maxV = sh - 1;

  for (let row = 0; row < boxH; row++) {
    const gy = minY + row + 0.5;
    let d0 = edgeLines[0].nx * (minX + 0.5) + edgeLines[0].ny * gy + edgeLines[0].c;
    let d1 = edgeLines[1].nx * (minX + 0.5) + edgeLines[1].ny * gy + edgeLines[1].c;
    let d2 = edgeLines[2].nx * (minX + 0.5) + edgeLines[2].ny * gy + edgeLines[2].c;
    let d3 = edgeLines[3].nx * (minX + 0.5) + edgeLines[3].ny * gy + edgeLines[3].c;

    const nx0 = edgeLines[0].nx;
    const nx1 = edgeLines[1].nx;
    const nx2 = edgeLines[2].nx;
    const nx3 = edgeLines[3].nx;

    let rowU = m0 * (minX + 0.5) + m1 * gy + m2;
    let rowV = m3 * (minX + 0.5) + m4 * gy + m5;
    let rowW = m6 * (minX + 0.5) + m7 * gy + m8;

    let outIdx = row * boxW * 4;

    for (let col = 0; col < boxW; col++) {
      const minDist = Math.min(d0, d1, d2, d3);

      if (minDist > -0.75) {
        const invW = 1 / rowW;
        let u = rowU * invW;
        let v = rowV * invW;

        if (u < 0) u = 0;
        else if (u > maxU) u = maxU;
        if (v < 0) v = 0;
        else if (v > maxV) v = maxV;

        const u0 = u | 0;
        const v0 = v | 0;
        const u1 = u0 < maxU ? u0 + 1 : maxU;
        const v1 = v0 < maxV ? v0 + 1 : maxV;
        const fu = u - u0;
        const fv = v - v0;

        const i00 = (v0 * sw + u0) * 4;
        const i10 = (v0 * sw + u1) * 4;
        const i01 = (v1 * sw + u0) * 4;
        const i11 = (v1 * sw + u1) * 4;

        const w00 = (1 - fu) * (1 - fv);
        const w10 = fu * (1 - fv);
        const w01 = (1 - fu) * fv;
        const w11 = fu * fv;

        let r = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        let g = srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11;
        let b = srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11;
        const srcA = (srcData[i00 + 3] * w00 + srcData[i10 + 3] * w10 + srcData[i01 + 3] * w01 + srcData[i11 + 3] * w11) / 255;

        if (applyLighting) {
          // Subtle studio spotlight falloff: slightly warmer/brighter near upper-center-right, gentle vignette near bottom-left
          const nu = u / (maxU || 1);
          const nv = v / (maxV || 1);
          const light = 0.96 + 0.055 * (1 - nv * 0.7) * (0.4 + 0.6 * nu);
          r = r * light;
          g = g * light;
          b = b * light;
          if (r > 255) r = 255;
          if (g > 255) g = 255;
          if (b > 255) b = 255;
        }

        // Smooth coverage across edge [-0.75, +0.75]
        let cov = 1;
        if (minDist < 0.75) {
          cov = (minDist + 0.75) / 1.5;
        }
        const alpha = cov * srcA;

        if (alpha >= 0.999) {
          dstData[outIdx] = r + 0.5;
          dstData[outIdx + 1] = g + 0.5;
          dstData[outIdx + 2] = b + 0.5;
          dstData[outIdx + 3] = 255;
        } else if (alpha > 0.001) {
          const invA = 1 - alpha;
          dstData[outIdx] = r * alpha + dstData[outIdx] * invA;
          dstData[outIdx + 1] = g * alpha + dstData[outIdx + 1] * invA;
          dstData[outIdx + 2] = b * alpha + dstData[outIdx + 2] * invA;
          dstData[outIdx + 3] = Math.max(dstData[outIdx + 3], alpha * 255);
        }
      }

      d0 += nx0;
      d1 += nx1;
      d2 += nx2;
      d3 += nx3;
      rowU += m0;
      rowV += m3;
      rowW += m6;
      outIdx += 4;
    }
  }

  dstCtx.putImageData(dstImg, minX, minY);
}
