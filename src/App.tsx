import { useCallback, useEffect, useRef, useState } from 'react';
import { CenterPreview } from './components/CenterPreview';
import { Header } from './components/Header';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { preloadTemplateAssets, renderMockupToCanvas } from './engine/mockupRenderer';
import { MAVIC_STANDING_TEMPLATE, getPosterSizeById } from './templates/mavicStandingTemplate';
import type { ExportResolution, MockupSettings, UploadedArtwork } from './types/mockup';
import {
  canNativeShareFiles,
  canvasToBlob,
  copyCanvasAsPng,
  downloadCanvasAsFile,
  loadImageFile,
  readClipboardImageFile,
  shareCanvasAsFile,
} from './utils/clipboardAndExport';
import { createSamplePosterArtwork } from './utils/sampleArtwork';

const DEFAULT_SETTINGS: MockupSettings = {
  sizeId: '12x18',
  fitMode: 'cover',
  matColor: '#ffffff',
  panX: 0,
  panY: 0,
  zoom: 1,
  rotationDeg: 0,
  showSizeLabel: true,
  showBranding: true,
  studioLighting: true,
};

function getPreviewResolution(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 768;
  }
  return 1024;
}

export function App() {
  const [artwork, setArtwork] = useState<UploadedArtwork | null>(null);
  const [settings, setSettings] = useState<MockupSettings>(DEFAULT_SETTINGS);
  const [exportResolution, setExportResolution] = useState<ExportResolution>(1600);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [generationMs, setGenerationMs] = useState<number | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderJobIdRef = useRef(0);
  const supportsNativeShare = canNativeShareFiles();

  // Preload template assets once on mount
  useEffect(() => {
    preloadTemplateAssets(MAVIC_STANDING_TEMPLATE).catch((err) => {
      setBannerError(err instanceof Error ? err.message : 'Failed to load mockup template assets.');
    });
  }, []);

  const runRender = useCallback(
    async (
      currentArtwork: UploadedArtwork | null,
      currentSettings: MockupSettings,
      targetResolution: ExportResolution,
      showSpinner: boolean,
    ) => {
      const previewCanvas = previewCanvasRef.current;
      if (!previewCanvas) return;

      const jobId = ++renderJobIdRef.current;
      if (showSpinner) {
        setIsGenerating(true);
      }

      const t0 = performance.now();
      try {
        // Yield briefly so spinner paints when explicitly requested
        if (showSpinner) {
          await new Promise((r) => setTimeout(r, 16));
        }

        await renderMockupToCanvas(
          previewCanvas,
          currentArtwork?.image ?? null,
          MAVIC_STANDING_TEMPLATE,
          currentSettings,
          getPreviewResolution(),
        );

        if (jobId !== renderJobIdRef.current) return;

        // Also prepare the high-res export canvas silently for instant Copy/Download
        if (!exportCanvasRef.current) {
          exportCanvasRef.current = document.createElement('canvas');
        }
        await renderMockupToCanvas(
          exportCanvasRef.current,
          currentArtwork?.image ?? null,
          MAVIC_STANDING_TEMPLATE,
          currentSettings,
          targetResolution,
        );

        if (jobId !== renderJobIdRef.current) return;
        setGenerationMs(Math.round(performance.now() - t0));
        setBannerError(null);
      } catch (err) {
        if (jobId === renderJobIdRef.current) {
          setBannerError(err instanceof Error ? err.message : 'Mockup rendering failed.');
        }
      } finally {
        if (jobId === renderJobIdRef.current) {
          setIsGenerating(false);
        }
      }
    },
    [],
  );

  // Automatically re-render whenever artwork, settings, or exportResolution changes
  useEffect(() => {
    const timer = setTimeout(() => {
      runRender(artwork, settings, exportResolution, false);
    }, 35);
    return () => clearTimeout(timer);
  }, [artwork, settings, exportResolution, runRender]);

  const handleImageFile = useCallback(
    async (file: File, sourceType: UploadedArtwork['sourceType']) => {
      try {
        setBannerError(null);
        setCopyStatus({ type: 'idle', message: '' });
        const { dataUrl, image } = await loadImageFile(file);
        const nextArtwork: UploadedArtwork = {
          name: file.name || 'pasted-poster.png',
          width: image.naturalWidth,
          height: image.naturalHeight,
          dataUrl,
          image,
          sourceType,
        };
        const resetFraming: MockupSettings = {
          ...settings,
          panX: 0,
          panY: 0,
          zoom: 1,
          rotationDeg: 0,
        };
        setArtwork(nextArtwork);
        setSettings(resetFraming);
        setIsGenerating(true);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Could not load image.');
      }
    },
    [settings],
  );

  // Global Ctrl + V paste listener
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleImageFile(file, 'paste');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImageFile]);

  const handlePasteButtonClick = async () => {
    setBannerError(null);
    const res = await readClipboardImageFile();
    if ('file' in res) {
      await handleImageFile(res.file, 'paste');
    } else {
      setBannerError(res.error);
    }
  };

  const handleLoadSample = async () => {
    setBannerError(null);
    setCopyStatus({ type: 'idle', message: '' });
    setIsGenerating(true);
    const sample = await createSamplePosterArtwork();
    setArtwork(sample);
    setSettings((prev) => ({
      ...prev,
      panX: 0,
      panY: 0,
      zoom: 1,
      rotationDeg: 0,
    }));
  };

  const handleRemoveArtwork = () => {
    setArtwork(null);
    setCopyStatus({ type: 'idle', message: '' });
    setSettings((prev) => ({
      ...prev,
      panX: 0,
      panY: 0,
      zoom: 1,
      rotationDeg: 0,
    }));
  };

  const handleUpdateSettings = (patch: Partial<MockupSettings>) => {
    setCopyStatus({ type: 'idle', message: '' });
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFraming = () => {
    setSettings((prev) => ({
      ...prev,
      panX: 0,
      panY: 0,
      zoom: 1,
      rotationDeg: 0,
    }));
  };

  const handlePanDelta = (dx: number, dy: number) => {
    setSettings((prev) => ({
      ...prev,
      panX: Math.max(-1, Math.min(1, Number((prev.panX + dx).toFixed(3)))),
      panY: Math.max(-1, Math.min(1, Number((prev.panY + dy).toFixed(3)))),
    }));
  };

  const handleManualGenerate = () => {
    runRender(artwork, settings, exportResolution, true);
  };

  const getFreshExportCanvas = async (): Promise<HTMLCanvasElement> => {
    const c = exportCanvasRef.current ?? document.createElement('canvas');
    exportCanvasRef.current = c;
    if (c.width !== exportResolution || c.height !== exportResolution) {
      await renderMockupToCanvas(
        c,
        artwork?.image ?? null,
        MAVIC_STANDING_TEMPLATE,
        settings,
        exportResolution,
      );
    }
    return c;
  };

  const handleCopyPng = async () => {
    setIsExporting(true);
    setCopyStatus({ type: 'idle', message: '' });
    try {
      // Ensure export canvas exists; if already rendered at exportResolution, copy immediately preserving gesture
      const existing = exportCanvasRef.current;
      if (existing && existing.width === exportResolution && existing.height === exportResolution) {
        const result = await copyCanvasAsPng(existing);
        setCopyStatus({
          type: result.ok ? 'success' : 'error',
          message: result.message,
        });
      } else {
        // Fallback: prepare Blob promise inside ClipboardItem synchronously if possible
        const canvas = exportCanvasRef.current ?? document.createElement('canvas');
        exportCanvasRef.current = canvas;
        const blobPromise = (async () => {
          await renderMockupToCanvas(
            canvas,
            artwork?.image ?? null,
            MAVIC_STANDING_TEMPLATE,
            settings,
            exportResolution,
          );
          return canvasToBlob(canvas, 'image/png');
        })();

        if (window.isSecureContext && navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
            setCopyStatus({
              type: 'success',
              message: 'PNG mockup copied to clipboard! Press Ctrl + V in WhatsApp or Facebook.',
            });
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Clipboard write failed.';
            setCopyStatus({ type: 'error', message: msg });
          }
        } else {
          const result = await copyCanvasAsPng(await getFreshExportCanvas());
          setCopyStatus({
            type: result.ok ? 'success' : 'error',
            message: result.message,
          });
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = async (format: 'png' | 'jpeg') => {
    setIsExporting(true);
    try {
      const canvas = await getFreshExportCanvas();
      const size = getPosterSizeById(settings.sizeId);
      const ext = format === 'png' ? 'png' : 'jpg';
      const filename = `mavic-studio-${size.id}-${exportResolution}px.${ext}`;
      await downloadCanvasAsFile(canvas, format, filename);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSharePng = async () => {
    setIsExporting(true);
    setCopyStatus({ type: 'idle', message: '' });
    try {
      const canvas = await getFreshExportCanvas();
      const size = getPosterSizeById(settings.sizeId);
      const filename = `mavic-studio-${size.id}-${exportResolution}px.png`;
      const result = await shareCanvasAsFile(
        canvas,
        filename,
        `Mavic Studio ${size.label} Poster Mockup`,
      );
      if (result.ok || result.message !== 'Share cancelled.') {
        setCopyStatus({
          type: result.ok ? 'success' : 'error',
          message: result.message,
        });
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
      <Header onLoadSample={handleLoadSample} hasArtwork={Boolean(artwork)} />

      {bannerError && (
        <div className="mx-auto mt-3 w-full max-w-[1680px] px-4 sm:px-6">
          <div className="flex items-center justify-between rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="ml-4 font-semibold text-red-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1680px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[330px_minmax(0,1fr)_300px] xl:grid-cols-[350px_minmax(0,1fr)_320px]">
        <LeftPanel
          artwork={artwork}
          settings={settings}
          onFileSelected={(file, src) => handleImageFile(file, src)}
          onPasteButtonClick={handlePasteButtonClick}
          onRemoveArtwork={handleRemoveArtwork}
          onUpdateSettings={handleUpdateSettings}
          onResetFraming={handleResetFraming}
        />

        <CenterPreview
          canvasRef={previewCanvasRef}
          artwork={artwork}
          settings={settings}
          isGenerating={isGenerating}
          generationMs={generationMs}
          onGenerateClick={handleManualGenerate}
          onFileDropped={(file) => handleImageFile(file, 'drop')}
          onPasteClick={handlePasteButtonClick}
          onSelectSize={(sizeId) => handleUpdateSettings({ sizeId })}
          onPanDelta={handlePanDelta}
        />

        <RightPanel
          artwork={artwork}
          settings={settings}
          exportResolution={exportResolution}
          supportsNativeShare={supportsNativeShare}
          onChangeResolution={setExportResolution}
          onCopyPng={handleCopyPng}
          onSharePng={handleSharePng}
          onDownloadPng={() => handleDownload('png')}
          onDownloadJpg={() => handleDownload('jpeg')}
          isExporting={isExporting}
          copyStatus={copyStatus}
        />
      </div>
    </div>
  );
}

export default App;
