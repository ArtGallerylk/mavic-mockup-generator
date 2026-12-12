import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  Loader2,
  Move,
  Sparkles,
  Upload,
  UploadCloud,
} from 'lucide-react';
import { POSTER_SIZES, getPosterSizeById } from '../templates/mavicStandingTemplate';
import type { MockupSettings, PosterSizeId, UploadedArtwork } from '../types/mockup';

interface CenterPreviewProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  artwork: UploadedArtwork | null;
  settings: MockupSettings;
  isGenerating: boolean;
  generationMs: number | null;
  onGenerateClick: () => void;
  onFileDropped: (file: File) => void;
  onPasteClick: () => void;
  onSelectSize: (sizeId: PosterSizeId) => void;
  onPanDelta: (dx: number, dy: number) => void;
}

export const CenterPreview: React.FC<CenterPreviewProps> = ({
  canvasRef,
  artwork,
  settings,
  isGenerating,
  generationMs,
  onGenerateClick,
  onFileDropped,
  onPasteClick,
  onSelectSize,
  onPanDelta,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const mobileFileInputRef = useRef<HTMLInputElement | null>(null);
  const activeSize = getPosterSizeById(settings.sizeId);

  // Use drag-to-pan for mouse pointers only so touch users can scroll the page naturally on mobile
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!artwork || e.pointerType !== 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current || !artwork || e.pointerType !== 'mouse') return;
    const dx = (e.clientX - dragStartRef.current.x) / 180;
    const dy = (e.clientY - dragStartRef.current.y) / 180;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    onPanDelta(dx, dy);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleMobileBrowse = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileDropped(file);
    }
    e.target.value = '';
  };

  return (
    <main className="order-1 flex flex-col gap-3 lg:order-2">
      {/* Mobile Quick Upload & Paste Bar (visible on phones & tablets) */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <input
          ref={mobileFileInputRef}
          type="file"
          accept="image/*"
          onChange={handleMobileBrowse}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => mobileFileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-200 active:scale-[0.98] cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          {artwork ? 'Change Photo' : 'Upload Poster'}
        </button>
        <button
          type="button"
          onClick={onPasteClick}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-zinc-200 active:scale-[0.98] cursor-pointer"
        >
          <ClipboardPaste className="h-4 w-4 text-amber-400" />
          Paste Image
        </button>
      </div>

      {/* Stage Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-800/90 bg-[#111115] px-3.5 py-2.5 shadow-xl sm:px-4 sm:py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-zinc-100 sm:text-sm">
              Live 3D Stage
            </span>
            <span className="rounded-md border border-zinc-700/80 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              {activeSize.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {generationMs !== null && !isGenerating && (
            <span className="hidden text-[11px] text-zinc-500 sm:inline">
              Rendered in {generationMs}ms
            </span>
          )}
          <button
            type="button"
            onClick={onGenerateClick}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:from-amber-400 hover:to-yellow-400 disabled:cursor-wait disabled:opacity-70 sm:px-4 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Mockup
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Canvas Preview Container */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) {
            onFileDropped(file);
          }
        }}
        className={`relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-[#070709] p-2.5 shadow-2xl transition sm:p-5 ${
          isDragOver ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-zinc-800/90'
        }`}
      >
        <div className="relative flex w-full max-w-[740px] items-center justify-center lg:max-h-[74vh]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`aspect-square w-full max-w-[72vh] rounded-xl object-contain shadow-[0_24px_70px_rgba(0,0,0,0.85)] lg:max-h-[72vh] ${
              artwork ? 'lg:cursor-grab lg:active:cursor-grabbing' : ''
            }`}
          />

          {/* Loading Overlay */}
          {isGenerating && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/55 backdrop-blur-[2px]">
              <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-zinc-950/90 px-4 py-3 shadow-2xl sm:px-5">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-zinc-100">
                    Rendering 3D Perspective Mockup
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Applying homography, shadows & branding...
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Drag Over Hint */}
          {isDragOver && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-400 bg-black/70 backdrop-blur-xs">
              <UploadCloud className="mb-2 h-10 w-10 text-amber-400" />
              <p className="text-sm font-semibold text-amber-200">
                Drop Poster Artwork to Generate Mockup
              </p>
            </div>
          )}
        </div>

        {/* Bottom hint pill (desktop only) */}
        {artwork && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-1.5 rounded-full border border-zinc-800/90 bg-zinc-950/85 px-3 py-1 text-[11px] text-zinc-400 backdrop-blur-sm lg:flex">
            <Move className="h-3 w-3 text-amber-400" />
            Drag on preview to adjust framing
          </div>
        )}
      </div>

      {/* Mobile Horizontal Quick Size Strip */}
      <div className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-2.5 lg:hidden">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
            Quick Size Select
          </span>
          <span className="text-[10px] text-zinc-500">Swipe for more</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {POSTER_SIZES.map((size) => {
            const active = settings.sizeId === size.id;
            return (
              <button
                key={size.id}
                type="button"
                onClick={() => onSelectSize(size.id)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                }`}
              >
                {size.shortLabel}"
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
};
