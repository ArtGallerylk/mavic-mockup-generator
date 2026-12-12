export type PosterSizeId =
  | '4x6'
  | '6x8'
  | '8x10'
  | '8x12'
  | '10x12'
  | '10x15'
  | '12x15'
  | '12x18'
  | '16x24'
  | '20x30';

export interface PosterSizeOption {
  id: PosterSizeId;
  widthIn: number;
  heightIn: number;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  aspectRatio: number;
  sizeAsset?: string;
}

export type FitMode = 'cover' | 'contain';

export type MatColor = '#ffffff' | '#111113' | '#f3efe6';

export type ExportResolution = 1200 | 1600 | 2048;

export type Point2D = [number, number];

export interface Quad2D {
  tl: Point2D;
  tr: Point2D;
  br: Point2D;
  bl: Point2D;
}

export interface MockupSettings {
  sizeId: PosterSizeId;
  fitMode: FitMode;
  matColor: MatColor;
  panX: number; // -1 to 1
  panY: number; // -1 to 1
  zoom: number; // 1 to 2.5
  rotationDeg: 0 | 90 | 180 | 270;
  showSizeLabel: boolean;
  showBranding: boolean;
  studioLighting: boolean;
}

export interface UploadedArtwork {
  name: string;
  width: number;
  height: number;
  dataUrl: string;
  image: HTMLImageElement;
  sourceType: 'paste' | 'drop' | 'upload' | 'sample';
}

export interface MockupTemplateMeta {
  id: string;
  name: string;
  description: string;
  basePath: string;
  canvasWidth: number;
  canvasHeight: number;
  smartObjectWidth: number;
  smartObjectHeight: number;
  /** Full 4:5 smart object corners [TL, TR, BR, BL] on the 2048x2048 canvas */
  smartObjectQuad: Quad2D;
  /** Reference 2:3 photo corners from Mavic Studio Mockup.psd */
  ref2x3Quad: Quad2D;
  /** 3D ply-mount side edge offset vectors at top-right and bottom-right */
  edgeOffsetTop: Point2D;
  edgeOffsetBottom: Point2D;
  tableShadowOpacity: number;
  pedestalCenterX: number;
  branding: {
    logo: { file: string; left: number; top: number; width: number; height: number };
    whatsapp: { file: string; left: number; top: number; width: number; height: number };
    phone: { file: string; left: number; top: number; width: number; height: number };
  };
  sizeLabelStyle: {
    centerX: number;
    baselineY: number;
    fontSize: number;
    lineHeight: number;
    shadowBlur: number;
    shadowAlpha: number;
  };
}
