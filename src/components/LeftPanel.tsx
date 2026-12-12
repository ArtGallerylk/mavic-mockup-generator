import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  ImagePlus,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { POSTER_SIZES } from '../templates/mavicStandingTemplate';
import type {
  FitMode,
  MatColor,
  MockupSettings,
  PosterSizeId,
  UploadedArtwork,
} from '../types/mockup';

interface LeftPanelProps {
  artwork: UploadedArtwork | null;
  settings: MockupSettings;
  onFileSelected: (file: File, source: 'drop' | 'upload') => void;
  onPasteButtonClick: () => void;
  onRemoveArtwork: () => void;
  onUpdateSettings: (patch: Partial<MockupSettings>) => void;
  onResetFraming: () => void;
}

const MAT_COLORS: { color: MatColor; label: string }[] = [
  { color: '#ffffff', label: 'Pure White' },
  { color: '#f3efe6', label: 'Warm Cream' },
  { color: '#111113', label: 'Matte Black' },
];

export const LeftPanel: React.FC<LeftPanelProps> = ({
  artwork,
  settings,
  onFileSelected,
  onPasteButtonClick,
  onRemoveArtwork,
  onUpdateSettings,
  onResetFraming,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelected(file, 'drop');
    }
  };

  const handleBrowse = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file, 'upload');
    }
    e.target.value = '';
  };

  const rotateArtwork90 = () => {
    const next = ((settings.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270;
    onUpdateSettings({ rotationDeg: next });
  };

  return (
    <aside className="order-3 flex flex-col gap-4 lg:order-1">
      {/* 1. Image Input Card */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            <ImagePlus className="h-4 w-4 text-amber-400" />
            1. Poster Artwork
          </h2>
          <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
            Ctrl + V anywhere
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleBrowse}
          className="hidden"
        />

        {!artwork ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
              isDragging
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-zinc-700/80 bg-zinc-950/60 hover:border-amber-500/50 hover:bg-zinc-900/70'
            }`}
          >
            <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-amber-400 transition group-hover:scale-105 group-hover:border-amber-500/40">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-zinc-100">
              Paste, Drop, or Browse Poster
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              PNG, JPG, WebP supported locally
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="flex items-center gap-3">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-700/80 bg-zinc-900">
                <img
                  src={artwork.dataUrl}
                  alt={artwork.name}
                  className="h-full w-full object-contain"
                  style={{ transform: `rotate(${settings.rotationDeg}deg)` }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-100" title={artwork.name}>
                  {artwork.name}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {artwork.width} × {artwork.height} px
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-200 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={rotateArtwork90}
                    title="Rotate 90°"
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-200 cursor-pointer"
                  >
                    <RotateCw className="h-3 w-3" />
                    90°
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveArtwork}
                    title="Remove uploaded artwork"
                    className="inline-flex items-center gap-1 rounded-md border border-red-900/60 bg-red-950/30 px-2 py-1 text-[11px] font-medium text-red-300 transition hover:border-red-500/60 hover:bg-red-950/60 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onPasteButtonClick}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20 cursor-pointer"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Paste Image
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Browse File
          </button>
        </div>
      </section>

      {/* 2. Poster Size Selector (10 sizes, NO prices) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            2. Poster Size
          </h2>
          <span className="text-[11px] text-zinc-400">Inches</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {POSTER_SIZES.map((size) => {
            const active = settings.sizeId === size.id;
            return (
              <button
                key={size.id}
                type="button"
                onClick={() => onUpdateSettings({ sizeId: size.id as PosterSizeId })}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-amber-400/90 bg-amber-500/15 text-amber-100 shadow-[0_0_0_1px_rgba(251,191,36,0.2)]'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <span className="text-xs font-semibold">{size.shortLabel}"</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    active ? 'bg-amber-400/20 text-amber-300' : 'bg-zinc-900 text-zinc-500'
                  }`}
                >
                  {size.ratioLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Framing & Mockup Settings */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            3. Framing & Settings
          </h2>
          <button
            type="button"
            onClick={onResetFraming}
            className="text-[11px] text-zinc-400 underline-offset-2 hover:text-amber-300 hover:underline cursor-pointer"
          >
            Reset crop
          </button>
        </div>

        {/* Fit Mode */}
        <div className="mb-3">
          <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
            Proportion Fit (No Stretch)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'cover', label: 'Fill Frame', icon: Maximize2 },
                { id: 'contain', label: 'Full Artwork', icon: Minimize2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = settings.fitMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ fitMode: id as FitMode })}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mat Background when Full Artwork (Contain) is selected */}
        {settings.fitMode === 'contain' && (
          <div className="mb-3">
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Border Fill Color
            </label>
            <div className="flex gap-2">
              {MAT_COLORS.map((m) => (
                <button
                  key={m.color}
                  type="button"
                  onClick={() => onUpdateSettings({ matColor: m.color })}
                  title={m.label}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition cursor-pointer ${
                    settings.matColor === m.color
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-zinc-600"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.label.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Zoom & Pan */}
        <div className="space-y-2.5 border-t border-zinc-800/80 pt-3">
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
              <span>Artwork Zoom</span>
              <span className="font-mono text-zinc-300">{settings.zoom.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={1}
              max={2.2}
              step={0.02}
              value={settings.zoom}
              onChange={(e) => onUpdateSettings({ zoom: parseFloat(e.target.value) })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                <span>Pan X</span>
                <span className="font-mono text-zinc-300">{Math.round(settings.panX * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={settings.panX}
                onChange={(e) => onUpdateSettings({ panX: parseFloat(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                <span>Pan Y</span>
                <span className="font-mono text-zinc-300">{Math.round(settings.panY * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={settings.panY}
                onChange={(e) => onUpdateSettings({ panY: parseFloat(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Scene Toggles */}
        <div className="mt-3 space-y-2 border-t border-zinc-800/80 pt-3">
          {[
            {
              key: 'showSizeLabel' as const,
              label: 'Show Size Label on Mockup',
              checked: settings.showSizeLabel,
            },
            {
              key: 'showBranding' as const,
              label: 'Mavic Studio Branding & Contact',
              checked: settings.showBranding,
            },
            {
              key: 'studioLighting' as const,
              label: 'Natural Spotlight Shading',
              checked: settings.studioLighting,
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between rounded-lg px-1 py-1 text-xs text-zinc-300 hover:text-zinc-100"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-amber-400 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </section>
    </aside>
  );
};
