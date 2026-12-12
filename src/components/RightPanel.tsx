import React from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileImage,
  MessageCircle,
  MonitorCheck,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { getPosterSizeById } from '../templates/mavicStandingTemplate';
import type { ExportResolution, MockupSettings, UploadedArtwork } from '../types/mockup';

interface RightPanelProps {
  artwork: UploadedArtwork | null;
  settings: MockupSettings;
  exportResolution: ExportResolution;
  supportsNativeShare: boolean;
  onChangeResolution: (res: ExportResolution) => void;
  onCopyPng: () => void;
  onSharePng: () => void;
  onDownloadPng: () => void;
  onDownloadJpg: () => void;
  isExporting: boolean;
  copyStatus: { type: 'idle' | 'success' | 'error'; message: string };
}

const RESOLUTION_PRESETS: {
  value: ExportResolution;
  title: string;
  subtitle: string;
  badge: string;
}[] = [
  {
    value: 1600,
    title: '1600 × 1600 px',
    subtitle: 'WhatsApp & Facebook HD',
    badge: 'Recommended',
  },
  {
    value: 2048,
    title: '2048 × 2048 px',
    subtitle: 'Original PSD Full Master',
    badge: 'Max Res',
  },
  {
    value: 1200,
    title: '1200 × 1200 px',
    subtitle: 'Fast Social Sharing',
    badge: 'Compact',
  },
];

export const RightPanel: React.FC<RightPanelProps> = ({
  artwork,
  settings,
  exportResolution,
  supportsNativeShare,
  onChangeResolution,
  onCopyPng,
  onSharePng,
  onDownloadPng,
  onDownloadJpg,
  isExporting,
  copyStatus,
}) => {
  const activeSize = getPosterSizeById(settings.sizeId);

  return (
    <aside className="order-2 flex flex-col gap-4 lg:order-3">
      {/* 1. Output & Clipboard Actions (top on mobile for instant sharing!) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
          <FileImage className="h-4 w-4 text-amber-400" />
          Export & Share
        </h2>

        <div className="space-y-2.5">
          {/* Native Mobile Share (WhatsApp / Facebook App Sheet) */}
          {supportsNativeShare && (
            <button
              type="button"
              onClick={onSharePng}
              disabled={isExporting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-400 disabled:cursor-wait disabled:opacity-60 cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              Share to WhatsApp / Apps
            </button>
          )}

          {/* Copy PNG to Clipboard */}
          <button
            type="button"
            onClick={onCopyPng}
            disabled={isExporting}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-60 cursor-pointer ${
              supportsNativeShare
                ? 'border border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
            }`}
          >
            {copyStatus.type === 'success' ? (
              <>
                <Check className="h-4 w-4 stroke-[2.5]" />
                Copied PNG to Clipboard!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Mockup (PNG)
              </>
            )}
          </button>

          {/* Status Feedback */}
          {copyStatus.type !== 'idle' && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                copyStatus.type === 'success'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/35 bg-red-500/10 text-red-200'
              }`}
            >
              {copyStatus.type === 'success' ? (
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              )}
              <span>{copyStatus.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              onClick={onDownloadPng}
              disabled={isExporting}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download PNG (Lossless)
            </button>

            <button
              type="button"
              onClick={onDownloadJpg}
              disabled={isExporting}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download JPG (High Quality)
            </button>
          </div>
        </div>

        {/* Output Summary */}
        <div className="mt-4 space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3 text-xs">
          <div className="flex justify-between">
            <span className="text-zinc-500">Poster Size</span>
            <span className="font-medium text-zinc-200">{activeSize.label}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Aspect Ratio</span>
            <span className="font-medium text-zinc-200">{activeSize.ratioLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Output Dimensions</span>
            <span className="font-medium text-zinc-200">
              {exportResolution} × {exportResolution} px
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Artwork Status</span>
            <span className={`font-medium ${artwork ? 'text-emerald-400' : 'text-amber-300'}`}>
              {artwork ? 'Loaded' : 'Waiting for paste'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Export Resolution */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
          <MonitorCheck className="h-4 w-4 text-amber-400" />
          Export Resolution
        </h2>

        <div className="space-y-2">
          {RESOLUTION_PRESETS.map((preset) => {
            const active = exportResolution === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => onChangeResolution(preset.value)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-amber-400/90 bg-amber-500/15 text-amber-100'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold">{preset.title}</p>
                  <p className="text-[11px] text-zinc-400">{preset.subtitle}</p>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                    active ? 'bg-amber-400/25 text-amber-200' : 'bg-zinc-900 text-zinc-500'
                  }`}
                >
                  {preset.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Fast Workflow Guide */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-xl">
        <h2 className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
          <ShieldCheck className="h-4 w-4 text-amber-400" />
          WhatsApp Workflow
        </h2>
        <ol className="space-y-1.5 text-xs text-zinc-400">
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-amber-300">
              1
            </span>
            <span>Copy or save poster from ChatGPT</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-amber-300">
              2
            </span>
            <span>Press Ctrl + V or tap Upload Poster</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-amber-300">
              3
            </span>
            <span>Select customer's poster size</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-amber-300">
              4
            </span>
            <span>Copy PNG or Share directly to WhatsApp</span>
          </li>
        </ol>
      </section>
    </aside>
  );
};
