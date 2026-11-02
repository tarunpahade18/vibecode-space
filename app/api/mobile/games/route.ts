import { NextRequest, NextResponse } from "next/server";
import { listGames } from "@/lib/games";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const limit = Number(params.get("limit") ?? 60);
  const offset = Number(params.get("offset") ?? 0);

  try {
    const result = await listGames({
      query: params.get("q") ?? undefined,
      genre: params.get("genre") ?? undefined,
      limit: Number.isFinite(limit) ? limit : 60,
      offset: Number.isFinite(offset) ? offset : 0,
    });

    return NextResponse.json(
      {
        source: "https://phaser.io/games",
        ...result,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      },
    );
  } catch (error) {
    console.error("games catalog error", error);
    return NextResponse.json({ error: "Failed to load games" }, { status: 500 });
  }
}
