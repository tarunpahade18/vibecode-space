import { listGames } from "@/lib/games";
import GamesHome from "./games-home";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const { games, genres, total } = await listGames({ limit: 500 });
    return <GamesHome games={games} genres={genres} total={total} />;
  } catch (error) {
    console.error("Failed to load games home", error);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07070B] px-6 text-center text-white">
        <div>
          <p className="text-sm font-black tracking-[0.3em] text-[#E50914]">VIBECODE SPACE</p>
          <h1 className="mt-3 text-2xl font-bold">The games catalog is not ready yet</h1>
          <p className="mt-2 max-w-md text-sm text-white/50">
            Seed the catalog with <code className="text-white/80">npm run seed:games</code> in the
            backend, then reload this page.
          </p>
        </div>
      </div>
    );
  }
}
