export interface ClipboardCopyResult {
  ok: boolean;
  message: string;
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg',
  quality = 0.94,
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to encode ${mimeType} image.`));
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined,
    );
  });
}

/**
 * Copies the actual rendered PNG image bytes to the system clipboard (compatible with WhatsApp & Facebook).
 */
export async function copyCanvasAsPng(canvas: HTMLCanvasElement): Promise<ClipboardCopyResult> {
  if (!window.isSecureContext) {
    return {
      ok: false,
      message: 'Clipboard image copy requires HTTPS or localhost. Use Download PNG instead.',
    };
  }

  if (!navigator.clipboard || typeof navigator.clipboard.write !== 'function' || typeof ClipboardItem === 'undefined') {
    return {
      ok: false,
      message: 'This browser does not support ClipboardItem image writing. Please use Chrome or Edge, or Download PNG.',
    };
  }

  try {
    // Passing a Promise<Blob> directly inside ClipboardItem preserves user gesture activation in Chrome/Edge
    const blobPromise = canvasToBlob(canvas, 'image/png');
    try {
      const item = new ClipboardItem({ 'image/png': blobPromise });
      await navigator.clipboard.write([item]);
    } catch (innerErr) {
      // Fallback for environments expecting resolved Blob
      if (innerErr instanceof TypeError) {
        const blob = await blobPromise;
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      } else {
        throw innerErr;
      }
    }

    return {
      ok: true,
      message: 'PNG mockup copied to clipboard! Press Ctrl + V in WhatsApp or Facebook.',
    };
  } catch (err) {
    const e = err as DOMException | Error;
    if (e.name === 'NotAllowedError') {
      return {
        ok: false,
        message: 'Clipboard permission was denied. Allow clipboard access in your browser address bar and try again.',
      };
    }
    return {
      ok: false,
      message: e.message || 'Could not copy PNG to clipboard. Try Download PNG instead.',
    };
  }
}

export async function downloadCanvasAsFile(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpeg',
  filename: string,
): Promise<void> {
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await canvasToBlob(canvas, mime, 0.94);
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function canNativeShareFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array([0])], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function shareCanvasAsFile(
  canvas: HTMLCanvasElement,
  filename: string,
  title: string,
): Promise<ClipboardCopyResult> {
  if (!canNativeShareFiles()) {
    return {
      ok: false,
      message: 'Direct app sharing is not supported in this browser. Use Copy Mockup or Download.',
    };
  }
  try {
    const blob = await canvasToBlob(canvas, 'image/png');
    const file = new File([blob], filename, { type: 'image/png' });
    await navigator.share({
      files: [file],
      title,
    });
    return { ok: true, message: 'Mockup shared!' };
  } catch (err) {
    const e = err as DOMException | Error;
    if (e.name === 'AbortError') {
      return { ok: false, message: 'Share cancelled.' };
    }
    return { ok: false, message: e.message || 'Could not share mockup.' };
  }
}

export async function readClipboardImageFile(): Promise<{ file: File } | { error: string }> {
  if (!window.isSecureContext) {
    return { error: 'Clipboard read requires localhost or HTTPS. Press Ctrl + V directly on the page instead.' };
  }
  if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
    return { error: 'Use Ctrl + V to paste directly, or drag & drop your image.' };
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imageType = item.types.find((t) => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        const ext = imageType.split('/')[1] || 'png';
        const file = new File([blob], `pasted-poster.${ext}`, { type: imageType });
        return { file };
      }
    }
    return { error: 'No image found on your clipboard. Copy an image from ChatGPT first, then press Ctrl + V.' };
  } catch (err) {
    const e = err as DOMException | Error;
    if (e.name === 'NotAllowedError') {
      return { error: 'Clipboard permission denied. Use Ctrl + V directly or allow clipboard permission.' };
    }
    return { error: e.message || 'Unable to read clipboard. Press Ctrl + V directly.' };
  }
}

export function loadImageFile(file: File): Promise<{ dataUrl: string; image: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => resolve({ dataUrl, image: img });
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
