import React from 'react';
import { Clipboard, Sparkles } from 'lucide-react';

interface HeaderProps {
  onLoadSample: () => void;
  hasArtwork: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onLoadSample, hasArtwork }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#0c0c0f]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-zinc-900/90 p-1.5 shadow-inner">
            <img
              src={`${import.meta.env.BASE_URL}templates/mavic-standing/branding-logo.png`}
              alt="Mavic Studio"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-wider text-zinc-100 sm:text-lg">
                MAVIC STUDIO
              </h1>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-amber-300">
                3D MOCKUP STUDIO
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Standing Ply-Mount Poster Mockup Generator
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs text-zinc-300 md:flex">
            <Clipboard className="h-3.5 w-3.5 text-amber-400" />
            <span>Copy in ChatGPT</span>
            <span className="text-zinc-600">→</span>
            <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
              Ctrl + V
            </kbd>
            <span className="text-zinc-600">→</span>
            <span>Copy PNG to WhatsApp</span>
          </div>

          {!hasArtwork && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/50 hover:bg-zinc-800 hover:text-amber-200 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Try Sample Poster
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
