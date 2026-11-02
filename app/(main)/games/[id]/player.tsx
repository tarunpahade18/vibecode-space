"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameRow } from "@/lib/games";

export default function GamePlayer({ game }: { game: GameRow }) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, [loaded, reloadKey]);

  const reload = useCallback(() => {
    setLoaded(false);
    setSlow(false);
    setReloadKey((key) => key + 1);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col bg-black text-white">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 bg-[#07070B] px-3 sm:px-4">
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
          aria-label="Back to all games"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-5 w-5">
            <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{game.name}</p>
          <p className="truncate text-[10px] font-semibold text-white/40">{game.genre}</p>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
            <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">Fullscreen</span>
        </button>
        <a
          href={game.playUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
            <path d="M14 4h6v6M20 4l-9 9M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="hidden sm:inline">New tab</span>
        </a>
        <button
          type="button"
          onClick={reload}
          aria-label="Reload game"
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
            <path d="M20 11a8 8 0 1 0-2.5 6.5M20 5v6h-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="relative flex-1">
        {!loaded ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#07070B]">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-[#E50914]" />
            <p className="text-xs text-white/40">Loading {game.name}…</p>
          </div>
        ) : null}

        <iframe
          key={`${game.id}-${reloadKey}`}
          ref={frameRef}
          src={game.playUrl}
          title={game.name}
          onLoad={() => setLoaded(true)}
          allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-pointer-lock allow-orientation-lock allow-modals allow-downloads"
          className="h-full w-full border-0 bg-black"
        />

        {!loaded && slow ? (
          <div className="absolute inset-x-4 bottom-5 z-20 rounded-xl border border-white/10 bg-[#111116]/95 p-4 shadow-2xl sm:left-auto sm:right-5 sm:w-[360px]">
            <p className="text-sm font-bold">Still loading?</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              Some studios block their games from being embedded. Open it in a new tab to play.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={reload}
                className="h-10 flex-1 rounded-md bg-white/10 text-xs font-bold text-white hover:bg-white/20"
              >
                Retry
              </button>
              <a
                href={game.playUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 flex-[2] items-center justify-center rounded-md bg-white text-xs font-bold text-black hover:bg-white/85"
              >
                Open in new tab
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
