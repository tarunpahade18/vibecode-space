import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameById } from "@/lib/games";
import GamePlayer from "./player";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const game = await getGameById(id).catch(() => null);
  if (!game) return { title: "Game not found · Vibecode Space" };
  return {
    title: `${game.name} · Vibecode Space`,
    description: game.description,
    openGraph: {
      title: game.name,
      description: game.description,
      images: game.image ? [game.image] : undefined,
    },
  };
}

export default async function GamePage({ params }: PageProps) {
  const { id } = await params;
  const game = await getGameById(id).catch(() => null);

  if (!game) notFound();

  return <GamePlayer game={game} />;
}
