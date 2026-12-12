import { applyHomography, computeHomography } from '../engine/homography';
import type { MockupTemplateMeta, Point2D, PosterSizeId, PosterSizeOption, Quad2D } from '../types/mockup';

export const POSTER_SIZES: PosterSizeOption[] = [
  {
    id: '4x6',
    widthIn: 4,
    heightIn: 6,
    label: '4 × 6 inches',
    shortLabel: '4 × 6',
    ratioLabel: '2:3',
    aspectRatio: 4 / 6,
    sizeAsset: 'size-4x6.png',
  },
  {
    id: '6x8',
    widthIn: 6,
    heightIn: 8,
    label: '6 × 8 inches',
    shortLabel: '6 × 8',
    ratioLabel: '3:4',
    aspectRatio: 6 / 8,
    sizeAsset: 'size-6x8.png',
  },
  {
    id: '8x10',
    widthIn: 8,
    heightIn: 10,
    label: '8 × 10 inches',
    shortLabel: '8 × 10',
    ratioLabel: '4:5',
    aspectRatio: 8 / 10,
    sizeAsset: 'size-8x10.png',
  },
  {
    id: '8x12',
    widthIn: 8,
    heightIn: 12,
    label: '8 × 12 inches',
    shortLabel: '8 × 12',
    ratioLabel: '2:3',
    aspectRatio: 8 / 12,
    sizeAsset: 'size-8x12.png',
  },
  {
    id: '10x12',
    widthIn: 10,
    heightIn: 12,
    label: '10 × 12 inches',
    shortLabel: '10 × 12',
    ratioLabel: '5:6',
    aspectRatio: 10 / 12,
    sizeAsset: 'size-10x12.png',
  },
  {
    id: '10x15',
    widthIn: 10,
    heightIn: 15,
    label: '10 × 15 inches',
    shortLabel: '10 × 15',
    ratioLabel: '2:3',
    aspectRatio: 10 / 15,
    sizeAsset: 'size-10x15.png',
  },
  {
    id: '12x15',
    widthIn: 12,
    heightIn: 15,
    label: '12 × 15 inches',
    shortLabel: '12 × 15',
    ratioLabel: '4:5',
    aspectRatio: 12 / 15,
    sizeAsset: 'size-12x15.png',
  },
  {
    id: '12x18',
    widthIn: 12,
    heightIn: 18,
    label: '12 × 18 inches',
    shortLabel: '12 × 18',
    ratioLabel: '2:3',
    aspectRatio: 12 / 18,
    sizeAsset: 'size-12x18.png',
  },
  {
    id: '16x24',
    widthIn: 16,
    heightIn: 24,
    label: '16 × 24 inches',
    shortLabel: '16 × 24',
    ratioLabel: '2:3',
    aspectRatio: 16 / 24,
    sizeAsset: 'size-16x24.png',
  },
  {
    id: '20x30',
    widthIn: 20,
    heightIn: 30,
    label: '20 × 30 inches',
    shortLabel: '20 × 30',
    ratioLabel: '2:3',
    aspectRatio: 20 / 30,
  },
];

export function getPosterSizeById(id: PosterSizeId): PosterSizeOption {
  return POSTER_SIZES.find((s) => s.id === id) ?? POSTER_SIZES[7]; // default 12x18
}

/**
 * Reusable template metadata extracted directly from `Mavic Studio Mockup.psd`
 */
export const MAVIC_STANDING_TEMPLATE: MockupTemplateMeta = {
  id: 'mavic-standing-ply-mount',
  name: 'Mavic Standing Frame (Pedestal)',
  description: 'Original Mavic Studio 3D standing ply-mount frame on wooden pedestal with studio spotlight',
  basePath: `${import.meta.env.BASE_URL}templates/mavic-standing`,
  canvasWidth: 2048,
  canvasHeight: 2048,
  smartObjectWidth: 988,
  smartObjectHeight: 1234,
  smartObjectQuad: {
    tl: [673.6714774879872, 200.9154629269692],
    tr: [1775.2694500493947, 184.6656455312518],
    br: [1752.51970569539, 1718.9213538385593],
    bl: [647.6717696548394, 1631.1723399016844],
  },
  ref2x3Quad: {
    tl: [760.4569501144728, 199.63527894160626],
    tr: [1676.6237688253143, 186.1207810223242],
    br: [1653.5546024575822, 1711.061367011413],
    bl: [734.6880093119539, 1638.0833264522591],
  },
  edgeOffsetTop: [21, -12],
  edgeOffsetBottom: [22, -1],
  tableShadowOpacity: 0.7490196078431373,
  pedestalCenterX: 1194,
  branding: {
    logo: { file: 'branding-logo.png', left: 113, top: 1762, width: 255, height: 226 },
    whatsapp: { file: 'branding-whatsapp.png', left: 1144, top: 1931, width: 68, height: 68 },
    phone: { file: 'branding-phone.png', left: 1248, top: 1941, width: 736, height: 54 },
  },
  sizeLabelStyle: {
    centerX: 380,
    baselineY: 855.7712906710194,
    fontSize: 159.72,
    lineHeight: 191.66,
    shadowBlur: 73,
    shadowAlpha: 0.64,
  },
};

const smartObjectHomography = computeHomography(
  {
    tl: [0, 0],
    tr: [MAVIC_STANDING_TEMPLATE.smartObjectWidth, 0],
    br: [MAVIC_STANDING_TEMPLATE.smartObjectWidth, MAVIC_STANDING_TEMPLATE.smartObjectHeight],
    bl: [0, MAVIC_STANDING_TEMPLATE.smartObjectHeight],
  },
  MAVIC_STANDING_TEMPLATE.smartObjectQuad,
);

export interface ComputedFrameGeometry {
  photoQuad: Quad2D;
  sideEdgeQuad: Quad2D;
  shadowScaleX: number;
  bottomMidX: number;
}

function scalePoint(pt: Point2D, s: number): Point2D {
  return [pt[0] * s, pt[1] * s];
}

/**
 * Calculates the exact 3D perspective front-face quad and 3D side-edge quad
 * for any poster aspect ratio, anchored cleanly on the wooden pedestal.
 */
export function computeTemplateGeometry(
  template: MockupTemplateMeta,
  sizeOption: PosterSizeOption,
  outputSize: number,
): ComputedFrameGeometry {
  const soW = template.smartObjectWidth;
  const soH = template.smartObjectHeight;
  const maxRatio = soW / soH;

  let u0 = 0;
  let u1 = soW;
  let v0 = 0;
  let v1 = soH;

  if (sizeOption.aspectRatio <= maxRatio) {
    const w = soH * sizeOption.aspectRatio;
    u0 = (soW - w) / 2;
    u1 = (soW + w) / 2;
  } else {
    // Wider ratios (e.g. 10x12 = 5:6) fill full smart-object width and rest bottom-anchored on pedestal
    const h = soW / sizeOption.aspectRatio;
    v0 = soH - h;
    v1 = soH;
  }

  const s = outputSize / template.canvasWidth;

  const tl = scalePoint(applyHomography(smartObjectHomography, [u0, v0]), s);
  const tr = scalePoint(applyHomography(smartObjectHomography, [u1, v0]), s);
  const br = scalePoint(applyHomography(smartObjectHomography, [u1, v1]), s);
  const bl = scalePoint(applyHomography(smartObjectHomography, [u0, v1]), s);

  const trBack: Point2D = [
    tr[0] + template.edgeOffsetTop[0] * s,
    tr[1] + template.edgeOffsetTop[1] * s,
  ];
  const brBack: Point2D = [
    br[0] + template.edgeOffsetBottom[0] * s,
    br[1] + template.edgeOffsetBottom[1] * s,
  ];

  const refBottomWidth = (template.ref2x3Quad.br[0] - template.ref2x3Quad.bl[0]) * s;
  const curBottomWidth = br[0] - bl[0];

  return {
    photoQuad: { tl, tr, br, bl },
    sideEdgeQuad: { tl: tr, tr: trBack, br: brBack, bl: br },
    shadowScaleX: curBottomWidth / refBottomWidth,
    bottomMidX: (bl[0] + br[0]) / 2,
  };
}
