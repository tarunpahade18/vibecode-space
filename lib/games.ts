import { neon } from "@neondatabase/serverless";

export type GameRow = {
  id: string;
  name: string;
  title: string;
  description: string;
  genre: string;
  tags: string[];
  image: string;
  playUrl: string;
  newsUrl: string;
  publishedAt: string | null;
};

const globalForGames = globalThis as unknown as {
  gamesSchemaReady?: Promise<void>;
};

function sql() {
  const url = process.env.GAMES_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS games (
    id text PRIMARY KEY,
    name text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    genre text NOT NULL,
    tags text[] NOT NULL DEFAULT '{}',
    image text NOT NULL DEFAULT '',
    play_url text NOT NULL DEFAULT '',
    news_url text NOT NULL DEFAULT '',
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS games_genre_idx ON games (genre);
  CREATE INDEX IF NOT EXISTS games_published_idx ON games (published_at DESC);
`;

export function ensureGamesSchema(): Promise<void> {
  if (!globalForGames.gamesSchemaReady) {
    const query = sql();
    globalForGames.gamesSchemaReady = (async () => {
      for (const statement of CREATE_TABLE.split(";").map((s) => s.trim()).filter(Boolean)) {
        await query.query(statement);
      }
    })().catch((error) => {
      globalForGames.gamesSchemaReady = undefined;
      throw error;
    });
  }
  return globalForGames.gamesSchemaReady;
}

export async function listGames(options: {
  query?: string;
  genre?: string;
  limit?: number;
  offset?: number;
}): Promise<{ games: GameRow[]; total: number; genres: { genre: string; count: number }[] }> {
  await ensureGamesSchema();
  const query = sql();
  const limit = Math.min(Math.max(options.limit ?? 60, 1), 500);
  const offset = Math.max(options.offset ?? 0, 0);
  const term = options.query?.trim() ? `%${options.query.trim()}%` : null;
  const genre = options.genre?.trim() || null;

  const games = await query.query(
    `SELECT id, name, title, description, genre, tags, image,
            play_url AS "playUrl", news_url AS "newsUrl",
            published_at AS "publishedAt"
       FROM games
      WHERE ($1::text IS NULL OR name ILIKE $1 OR title ILIKE $1 OR description ILIKE $1)
        AND ($2::text IS NULL OR genre = $2)
      ORDER BY published_at DESC NULLS LAST, name ASC
      LIMIT $3 OFFSET $4`,
    [term, genre, limit, offset],
  );

  const totals = await query.query(
    `SELECT count(*)::int AS total FROM games
      WHERE ($1::text IS NULL OR name ILIKE $1 OR title ILIKE $1 OR description ILIKE $1)
        AND ($2::text IS NULL OR genre = $2)`,
    [term, genre],
  );

  const genres = await query.query(
    `SELECT genre, count(*)::int AS count FROM games GROUP BY genre ORDER BY count DESC`,
  );

  return {
    games: games as unknown as GameRow[],
    total: Number(totals[0]?.total ?? 0),
    genres: genres as unknown as { genre: string; count: number }[],
  };
}

export async function getGameById(id: string): Promise<GameRow | null> {
  await ensureGamesSchema();
  const query = sql();
  const rows = await query.query(
    `SELECT id, name, title, description, genre, tags, image,
            play_url AS "playUrl", news_url AS "newsUrl",
            published_at AS "publishedAt"
       FROM games
      WHERE id = $1
      LIMIT 1`,
    [id],
  );
  return (rows[0] as unknown as GameRow) ?? null;
}

export async function upsertGames(
  games: (Omit<GameRow, "publishedAt"> & { publishedAt: string })[],
) {
  await ensureGamesSchema();
  const query = sql();
  const payload = JSON.stringify(
    games.map((game) => ({
      id: game.id,
      name: game.name,
      title: game.title,
      description: game.description,
      genre: game.genre,
      tags: game.tags,
      image: game.image,
      play_url: game.playUrl,
      news_url: game.newsUrl,
      published_at: game.publishedAt || null,
    })),
  );

  return query.query(
    `INSERT INTO games (id, name, title, description, genre, tags, image, play_url, news_url, published_at)
     SELECT id, name, title, description, genre, tags, image, play_url, news_url, published_at
       FROM jsonb_to_recordset($1::jsonb) AS x(
         id text, name text, title text, description text, genre text, tags text[],
         image text, play_url text, news_url text, published_at timestamptz
       )
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       title = EXCLUDED.title,
       description = EXCLUDED.description,
       genre = EXCLUDED.genre,
       tags = EXCLUDED.tags,
       image = EXCLUDED.image,
       play_url = EXCLUDED.play_url,
       news_url = EXCLUDED.news_url,
       published_at = EXCLUDED.published_at,
       updated_at = now()`,
    [payload],
  );
}
