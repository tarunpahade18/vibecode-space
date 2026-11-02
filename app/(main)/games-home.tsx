/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { GameRow } from "@/lib/games";

type Props = {
  games: GameRow[];
  genres: { genre: string; count: number }[];
  total: number;
};

function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function PlayIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M8 5.14v13.72L19 12 8 5.14Z" />
    </svg>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-5 w-5">
      <path
        d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GameCard({ game, wide = false, fluid = false }: { game: GameRow; wide?: boolean; fluid?: boolean }) {
  return (
    <Link
      href={`/games/${game.id}`}
      className={`group relative shrink-0 overflow-hidden rounded-lg bg-white/5 ${
        fluid ? "w-full" : wide ? "w-64 sm:w-72" : "w-44 sm:w-52"
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        {game.image ? (
          <img
            src={game.image}
            alt={game.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:brightness-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-white/10 text-sm font-bold">
            {game.name}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        <div className="absolute bottom-2 left-2 flex translate-y-2 items-center gap-1.5 rounded bg-white px-2.5 py-1.5 text-xs font-bold text-black opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
          <PlayIcon className="h-3 w-3" />
          Play
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{game.name}</p>
          <p className="truncate text-[11px] text-white/45">{game.genre}</p>
        </div>
      </div>
    </Link>
  );
}

function Row({ title, games, href }: { title: string; games: GameRow[]; href?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  if (!games.length) return null;

  const scroll = (direction: number) => {
    scroller.current?.scrollBy({ left: direction * 640, behavior: "smooth" });
  };

  return (
    <section className="group/row mt-8">
      <div className="mb-3 flex items-center justify-between px-4 sm:px-8">
        <h2 className="text-base font-bold text-white sm:text-lg">{title}</h2>
        <div className="flex items-center gap-3">
          {href ? (
            <Link href={href} className="text-xs font-semibold text-white/40 hover:text-white">
              See all
            </Link>
          ) : null}
          <div className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20"
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20"
            >
              <Chevron direction="right" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={scroller}
        className="scrollbar-hide flex gap-3 overflow-x-auto px-4 pb-2 sm:px-8"
      >
        {games.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </section>
  );
}

function Hero({ games }: { games: GameRow[] }) {
  const [index, setIndex] = useState(0);
  const game = games[index % games.length];
  if (!game) return null;

  return (
    <section className="relative h-[66vh] max-h-[720px] min-h-[430px] w-full overflow-hidden">
      <img
        src={game.image}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07070B] via-[#07070B]/45 to-[#07070B]/60" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07070B]/80 via-transparent to-transparent" />

      <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-4 pb-14 sm:px-8 sm:pb-16">
        <div className="mb-3 flex w-fit items-center gap-1.5 rounded bg-[#F5C451] px-2 py-1 text-[10px] font-black tracking-wider text-black">
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3">
            <path d="M12 2s5 4.5 5 9a5 5 0 0 1-10 0c0-1.6.8-3 1.5-4C9 9 10 8 10 8s.5 2 2 2c0-3-1-6 0-8Z" />
          </svg>
          FEATURED
        </div>
        <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-tight text-white sm:text-6xl">
          {game.name}
        </h1>
        <p className="mt-2 text-xs font-semibold text-white/55 sm:text-sm">
          {game.genre} &middot; Free to play
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
          {game.description}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/games/${game.id}`}
            className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-7 text-sm font-bold text-black transition hover:bg-white/85"
          >
            <PlayIcon className="h-4 w-4" />
            Play now
          </Link>
          <Link
            href="#browse"
            className="inline-flex h-12 items-center gap-2 rounded-md bg-white/15 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/25"
          >
            Browse all games
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-1.5">
          {games.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Feature ${item.name}`}
              onClick={() => setIndex(itemIndex)}
              className={`h-1.5 rounded-full transition-all ${
                itemIndex === index % games.length ? "w-6 bg-white" : "w-1.5 bg-white/35"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function GamesHome({ games, genres, total }: Props) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");

  const featured = useMemo(() => games.slice(0, 5), [games]);
  const newReleases = useMemo(() => games.slice(0, 20), [games]);
  const trending = useMemo(
    () => games.filter((_, index) => index % 3 === 1).slice(0, 20),
    [games],
  );
  const topPicks = useMemo(
    () => games.filter((_, index) => index % 5 === 2).slice(0, 20),
    [games],
  );
  const multiplayer = useMemo(
    () => games.filter((game) => game.genre === "MMO & RPG" || game.genre === "Fighting").slice(0, 20),
    [games],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((game) => {
      const matchesGenre = genre === "All" || game.genre === genre;
      if (!matchesGenre) return false;
      if (!q) return true;
      return (
        game.name.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.genre.toLowerCase().includes(q) ||
        game.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [games, genre, query]);

  const genreRows = useMemo(
    () =>
      genres
        .filter((entry) => entry.genre !== "Instant Play")
        .slice(0, 4)
        .map((entry) => ({
          genre: entry.genre,
          games: games.filter((game) => game.genre === entry.genre).slice(0, 20),
        })),
    [games, genres],
  );

  return (
    <div className="min-h-screen w-full bg-[#07070B] text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07070B]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-base font-black tracking-[0.28em] text-[#E50914] sm:text-lg"
          >
            <img src="/logo.svg" alt="Vibecode Space" className="h-7 w-7 rounded-lg" width={28} height={28} />
            VIBECODE SPACE
          </Link>
          <nav className="ml-4 hidden items-center gap-5 text-sm text-white/55 md:flex">
            <Link href="#browse" className="hover:text-white">
              Browse
            </Link>
            <Link href="#new" className="hover:text-white">
              New
            </Link>
          </nav>
          <div className="ml-auto hidden w-64 items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 sm:flex">
            <SearchIcon className="h-4 w-4 text-white/40" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search games…"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
            />
          </div>
          <Link
            href="/build"
            className="ml-auto rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-white/40 hover:text-white sm:ml-0"
          >
            AI Builder
          </Link>
        </div>
      </header>

      <Hero games={featured} />

      <div id="new" className="mx-auto max-w-[1400px] pb-4">
        <Row title="New on Vibecode Space" games={newReleases} href="#browse" />
        <Row title="Trending right now" games={trending} />
        <Row title="Play with friends" games={multiplayer} />
        <Row title="Top picks" games={topPicks} />
        {genreRows.map((row) => (
          <Row key={row.genre} title={row.genre} games={row.games} href="#browse" />
        ))}
      </div>

      <section id="browse" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 pb-20 sm:px-8">
        <div className="mb-5 mt-10 flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black sm:text-3xl">All games</h2>
              <p className="mt-1 text-xs text-white/40">
                {filtered.length} of {total} browser games, curated from phaser.io
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2.5 sm:hidden">
            <SearchIcon className="h-4 w-4 text-white/40" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${total} games…`}
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
            />
          </div>

          <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto pb-1">
            {["All", ...genres.map((entry) => entry.genre)].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setGenre(item)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  genre === item
                    ? "border-white bg-white text-black"
                    : "border-white/12 bg-white/5 text-white/60 hover:border-white/30 hover:text-white"
                }`}
              >
                {item}
                {item !== "All"
                  ? ` · ${genres.find((entry) => entry.genre === item)?.count ?? 0}`
                  : ""}
              </button>
            ))}
          </div>
        </div>

        {filtered.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((game) => (
              <GameCard key={game.id} game={game} fluid />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-24 text-white/40">
            <p className="text-sm">No games match “{query}”.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setGenre("All");
              }}
              className="text-xs font-semibold text-[#E50914]"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <footer className="border-t border-white/10 px-4 py-10 sm:px-8">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-black tracking-[0.28em] text-[#E50914]">VIBECODE SPACE</p>
            <p className="mt-1 text-xs text-white/35">
              {total} browser games. Each game is © its creator.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-white/45">
            <Link href="/build" className="hover:text-white">
              AI Builder
            </Link>
            <Link href="/legal/support" className="hover:text-white">
              Support
            </Link>
            <Link href="/legal/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
