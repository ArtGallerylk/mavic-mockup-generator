import { drawPerspectiveQuad } from './homography';
import {
  computeTemplateGeometry,
  getPosterSizeById,
} from '../templates/mavicStandingTemplate';
import type { MockupSettings, MockupTemplateMeta, PosterSizeId } from '../types/mockup';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

const SIZE_PNG_POSITIONS: Partial<Record<PosterSizeId, { left: number; top: number }>> = {
  '4x6': { left: 195, top: 742 },
  '6x8': { left: 200, top: 742 },
  '8x10': { left: 176, top: 742 },
  '8x12': { left: 179, top: 742 },
  '10x12': { left: 152, top: 742 },
  '10x15': { left: 149, top: 742 },
  '12x15': { left: 152, top: 742 },
  '12x18': { left: 152, top: 742 },
  '16x24': { left: 126, top: 742 },
};

export function loadImageAsset(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load template asset: ${src}`));
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

export async function preloadTemplateAssets(template: MockupTemplateMeta): Promise<void> {
  const base = template.basePath;
  await Promise.all([
    loadImageAsset(`${base}/bg-studio.png`),
    loadImageAsset(`${base}/ply-mount-shadow.png`),
    loadImageAsset(`${base}/table-shadow.png`),
    loadImageAsset(`${base}/vignette-left.png`),
    loadImageAsset(`${base}/${template.branding.logo.file}`),
    loadImageAsset(`${base}/${template.branding.whatsapp.file}`),
    loadImageAsset(`${base}/${template.branding.phone.file}`),
  ]);
}

/**
 * Progressively downscales an image in <= 2x steps to avoid aliasing on fine poster text/lines.
 */
function createRotatedAndFilteredSource(
  img: HTMLImageElement,
  rotationDeg: 0 | 90 | 180 | 270,
  targetDrawW: number,
  targetDrawH: number,
): HTMLCanvasElement {
  const swap = rotationDeg === 90 || rotationDeg === 270;
  let curW = swap ? img.naturalHeight : img.naturalWidth;
  let curH = swap ? img.naturalWidth : img.naturalHeight;

  let curCanvas = document.createElement('canvas');
  curCanvas.width = curW;
  curCanvas.height = curH;
  const ctx = curCanvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  ctx.translate(curW / 2, curH / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();

  // Step-down mipmap by 0.5x until within 1.8x of target size
  while (curW > targetDrawW * 1.8 && curH > targetDrawH * 1.8 && curW > 64 && curH > 64) {
    const nextW = Math.max(Math.round(curW * 0.5), Math.round(targetDrawW));
    const nextH = Math.max(Math.round(curH * 0.5), Math.round(targetDrawH));
    const next = document.createElement('canvas');
    next.width = nextW;
    next.height = nextH;
    const nctx = next.getContext('2d')!;
    nctx.imageSmoothingEnabled = true;
    nctx.imageSmoothingQuality = 'high';
    nctx.drawImage(curCanvas, 0, 0, nextW, nextH);
    curCanvas = next;
    curW = nextW;
    curH = nextH;
  }

  return curCanvas;
}

/**
 * Prepares the poster artwork fitted accurately (without stretching or distortion)
 * to the selected poster aspect ratio at crisp texel resolution.
 */
function prepareArtworkCanvas(
  img: HTMLImageElement,
  aspectRatio: number,
  outputSize: number,
  settings: MockupSettings,
): HTMLCanvasElement {
  const baseH = Math.max(600, Math.round(1540 * (outputSize / 2048)));
  const targetH = baseH;
  const targetW = Math.max(400, Math.round(baseH * aspectRatio));

  const swap = settings.rotationDeg === 90 || settings.rotationDeg === 270;
  const srcW = swap ? img.naturalHeight : img.naturalWidth;
  const srcH = swap ? img.naturalWidth : img.naturalHeight;

  const baseScale =
    settings.fitMode === 'cover'
      ? Math.max(targetW / srcW, targetH / srcH)
      : Math.min(targetW / srcW, targetH / srcH);

  const scale = baseScale * settings.zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;

  const filteredSrc = createRotatedAndFilteredSource(
    img,
    settings.rotationDeg,
    drawW,
    drawH,
  );

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = settings.fitMode === 'contain' ? settings.matColor : '#121215';
  ctx.fillRect(0, 0, targetW, targetH);

  const excessW = drawW - targetW;
  const excessH = drawH - targetH;

  // Pan range moves across overflow in cover mode, or subtle frame offset when smaller
  const maxShiftX = Math.max(Math.abs(excessW) / 2, targetW * 0.15);
  const maxShiftY = Math.max(Math.abs(excessH) / 2, targetH * 0.15);

  const dx = (targetW - drawW) / 2 + settings.panX * (excessW > 0 ? excessW / 2 : maxShiftX * 0.35);
  const dy = (targetH - drawH) / 2 + settings.panY * (excessH > 0 ? excessH / 2 : maxShiftY * 0.35);

  ctx.drawImage(filteredSrc, dx, dy, drawW, drawH);

  return out;
}

/**
 * Generates a refined dark-studio empty frame placeholder when no artwork is uploaded yet.
 */
function createEmptyFramePlaceholder(aspectRatio: number, outputSize: number, sizeLabel: string): HTMLCanvasElement {
  const h = Math.max(500, Math.round(1400 * (outputSize / 2048)));
  const w = Math.max(350, Math.round(h * aspectRatio));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1c1c21');
  grad.addColorStop(0.5, '#141418');
  grad.addColorStop(1, '#0d0d10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle inner gold-tinted hairline frame guide
  const pad = Math.round(w * 0.055);
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.28)';
  ctx.lineWidth = Math.max(2, Math.round(w * 0.003));
  ctx.setLineDash([Math.round(w * 0.02), Math.round(w * 0.015)]);
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(212, 168, 83, 0.85)';
  ctx.font = `600 ${Math.round(w * 0.042)}px Poppins, sans-serif`;
  ctx.fillText('MAVIC STUDIO', w / 2, h * 0.41);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = `300 ${Math.round(w * 0.062)}px Poppins, sans-serif`;
  ctx.fillText('PASTE POSTER', w / 2, h * 0.49);

  ctx.fillStyle = 'rgba(161, 161, 170, 0.85)';
  ctx.font = `400 ${Math.round(w * 0.032)}px Poppins, sans-serif`;
  ctx.fillText('Press Ctrl + V or Drop Image', w / 2, h * 0.565);

  ctx.fillStyle = 'rgba(212, 168, 83, 0.65)';
  ctx.font = `500 ${Math.round(w * 0.03)}px Poppins, sans-serif`;
  ctx.fillText(sizeLabel.toUpperCase(), w / 2, h * 0.63);

  return c;
}

/**
 * Creates the crisp white 3D ply-mount side edge surface texture with realistic studio edge shading.
 */
function createSideEdgeTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#fafafa');
  grad.addColorStop(0.95, '#f0efec');
  grad.addColorStop(1, '#e5e3de');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);

  // Very subtle outer depth edge falloff
  const hGrad = ctx.createLinearGradient(0, 0, 32, 0);
  hGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.85, 'rgba(0,0,0,0)');
  hGrad.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 32, 256);
  return c;
}

const sideEdgeTextureCanvas = typeof document !== 'undefined' ? createSideEdgeTexture() : null;

export async function renderMockupToCanvas(
  canvas: HTMLCanvasElement,
  artworkImg: HTMLImageElement | null,
  template: MockupTemplateMeta,
  settings: MockupSettings,
  outputSize: number,
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const base = template.basePath;
  const sizeOption = getPosterSizeById(settings.sizeId);
  const s = outputSize / template.canvasWidth;

  const [
    bgStudio,
    plyShadow,
    tableShadow,
    vignetteLeft,
    logoImg,
    whatsappImg,
    phoneImg,
  ] = await Promise.all([
    loadImageAsset(`${base}/bg-studio.png`),
    loadImageAsset(`${base}/ply-mount-shadow.png`),
    loadImageAsset(`${base}/table-shadow.png`),
    loadImageAsset(`${base}/vignette-left.png`),
    loadImageAsset(`${base}/${template.branding.logo.file}`),
    loadImageAsset(`${base}/${template.branding.whatsapp.file}`),
    loadImageAsset(`${base}/${template.branding.phone.file}`),
  ]);

  let sizeLabelImg: HTMLImageElement | null = null;
  if (settings.showSizeLabel && sizeOption.sizeAsset) {
    sizeLabelImg = await loadImageAsset(`${base}/${sizeOption.sizeAsset}`);
  }

  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Dark studio backdrop + circular wooden pedestal
  ctx.drawImage(bgStudio, 0, 0, outputSize, outputSize);

  const geom = computeTemplateGeometry(template, sizeOption, outputSize);

  // 2. Ply Mount ambient cast shadow (horizontally scaled proportionally to frame width)
  ctx.save();
  const pivotX = geom.bottomMidX;
  ctx.translate(pivotX, 0);
  ctx.scale(geom.shadowScaleX, 1);
  ctx.translate(-template.pedestalCenterX * s, 0);
  ctx.drawImage(plyShadow, 0, 0, outputSize, outputSize);
  ctx.restore();

  // 3. Subtle contact shadow directly beneath the standing frame base on the pedestal
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(geom.photoQuad.bl[0] - 4 * s, geom.photoQuad.bl[1] + 2 * s);
  ctx.lineTo(geom.sideEdgeQuad.br[0] + 4 * s, geom.sideEdgeQuad.br[1] + 2 * s);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = Math.max(2, 7 * s);
  ctx.lineCap = 'round';
  ctx.filter = `blur(${Math.max(1, 3.5 * s)}px)`;
  ctx.stroke();
  ctx.restore();

  // 4. 3D White Side-Edge Thickness (Border)
  if (sideEdgeTextureCanvas) {
    drawPerspectiveQuad(ctx, sideEdgeTextureCanvas, geom.sideEdgeQuad, {
      studioLighting: false,
    });
  }

  // 5. Poster Artwork (change the Photo) via exact inverse projective homography
  const artCanvas = artworkImg
    ? prepareArtworkCanvas(artworkImg, sizeOption.aspectRatio, outputSize, settings)
    : createEmptyFramePlaceholder(sizeOption.aspectRatio, outputSize, sizeOption.label);

  drawPerspectiveQuad(ctx, artCanvas, geom.photoQuad, {
    studioLighting: settings.studioLighting,
  });

  // 6. Table overlay shadow (Group/Shadow layer at 0.749 overlay)
  ctx.save();
  ctx.globalAlpha = template.tableShadowOpacity;
  ctx.globalCompositeOperation = 'overlay';
  ctx.translate(pivotX, 0);
  ctx.scale(geom.shadowScaleX, 1);
  ctx.translate(-template.pedestalCenterX * s, 0);
  ctx.drawImage(tableShadow, 0, 0, outputSize, outputSize);
  ctx.restore();

  // 7. Left room vignette (Group 7)
  ctx.drawImage(vignetteLeft, 0, 0, outputSize, outputSize);

  // 8. Automatic Size Label (Group 8)
  if (settings.showSizeLabel) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${template.sizeLabelStyle.shadowAlpha})`;
    ctx.shadowBlur = template.sizeLabelStyle.shadowBlur * s;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    const pos = SIZE_PNG_POSITIONS[sizeOption.id];
    if (sizeLabelImg && pos) {
      ctx.drawImage(
        sizeLabelImg,
        pos.left * s,
        pos.top * s,
        sizeLabelImg.naturalWidth * s,
        sizeLabelImg.naturalHeight * s,
      );
    } else {
      // Exact Poppins Light rendering for 20 x 30 (matching PSD Group 8 typography & placement)
      const cx = template.sizeLabelStyle.centerX * s;
      const y1 = template.sizeLabelStyle.baselineY * s;
      const y2 = (template.sizeLabelStyle.baselineY + template.sizeLabelStyle.lineHeight) * s;
      ctx.fillStyle = '#ffffff';
      ctx.font = `300 ${template.sizeLabelStyle.fontSize * s}px Poppins, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('SIZE', cx, y1);
      ctx.fillText(`${sizeOption.widthIn} X ${sizeOption.heightIn}`, cx, y2);
    }
    ctx.restore();
  }

  // 9. Mavic Studio Branding & Contact Details (Logo + WhatsApp + Phone Numbers)
  if (settings.showBranding) {
    const { logo, whatsapp, phone } = template.branding;
    ctx.drawImage(logoImg, logo.left * s, logo.top * s, logo.width * s, logo.height * s);
    ctx.drawImage(whatsappImg, whatsapp.left * s, whatsapp.top * s, whatsapp.width * s, whatsapp.height * s);
    ctx.drawImage(phoneImg, phone.left * s, phone.top * s, phone.width * s, phone.height * s);
  }
}
