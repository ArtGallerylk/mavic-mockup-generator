import type { UploadedArtwork } from '../types/mockup';

/**
 * Creates a clean, editorial sample poster artwork locally via Canvas
 * so users can test the 3D mockup pipeline immediately with one click.
 */
export async function createSamplePosterArtwork(): Promise<UploadedArtwork> {
  const w = 1024;
  const h = 1536; // 2:3 ChatGPT poster aspect ratio
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Rich editorial gradient background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#141c24');
  bg.addColorStop(0.45, '#1f2b37');
  bg.addColorStop(1, '#0d1117');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm sunset / botanical minimalist geometric art
  const sun = ctx.createRadialGradient(w * 0.5, h * 0.41, 20, w * 0.5, h * 0.41, 310);
  sun.addColorStop(0, '#f4c675');
  sun.addColorStop(0.55, '#d68245');
  sun.addColorStop(1, 'rgba(214, 130, 69, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.41, 310, 0, Math.PI * 2);
  ctx.fill();

  // Horizon mountain silhouettes
  ctx.fillStyle = '#18222c';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.lineTo(w * 0.26, h * 0.51);
  ctx.lineTo(w * 0.54, h * 0.64);
  ctx.lineTo(w * 0.82, h * 0.47);
  ctx.lineTo(w, h * 0.59);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0e141b';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.lineTo(w * 0.38, h * 0.61);
  ctx.lineTo(w * 0.72, h * 0.73);
  ctx.lineTo(w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Crisp inner cream gallery frame border
  ctx.strokeStyle = 'rgba(244, 236, 220, 0.85)';
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, w - 112, h - 112);

  // Typography
  ctx.fillStyle = '#f5efe6';
  ctx.textAlign = 'center';
  ctx.font = '300 34px Poppins, sans-serif';
  ctx.fillText('LIMITED EDITION PRINT', w / 2, 165);

  ctx.font = '600 92px Poppins, sans-serif';
  ctx.fillText('HORIZON', w / 2, h * 0.845);

  ctx.fillStyle = '#e5b96b';
  ctx.font = '400 28px Poppins, sans-serif';
  ctx.fillText('GOLDEN HOUR • FINE ART SERIES', w / 2, h * 0.895);

  const dataUrl = c.toDataURL('image/png');
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });

  return {
    name: 'sample-horizon-poster.png',
    width: w,
    height: h,
    dataUrl,
    image,
    sourceType: 'sample',
  };
}
