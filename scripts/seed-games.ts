import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { upsertGames } from "../lib/games";

async function loadEnv() {
  const path = resolve(process.cwd(), ".env");
  if (!existsSync(path)) return;
  const raw = await readFile(path, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, value] = match;
    if (!process.env[key]) {
      process.env[key] = value.replace(/^["']|["']$/g, "");
    }
  }
}

type CatalogGame = {
  id: string;
  name: string;
  title: string;
  description: string;
  genre: string;
  tags: string[];
  image: string;
  playUrl: string;
  newsUrl: string;
  publishedAt: string;
};

async function main() {
  await loadEnv();

  const catalogPath =
    process.argv[2] ||
    resolve(process.cwd(), "..", "VibecodeAI", "src", "lib", "phaserGames.json");

  if (!existsSync(catalogPath)) {
    throw new Error(
      `Catalog not found at ${catalogPath}. Run the scraper in VibecodeAI first.`,
    );
  }

  const catalog = JSON.parse(await readFile(catalogPath, "utf8")) as {
    games: CatalogGame[];
  };

  const games = catalog.games.filter((game) => game.playUrl);
  console.log(`Seeding ${games.length} games into Neon…`);

  await upsertGames(games);

  console.log("Done. Games catalog is live at /api/mobile/games");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
