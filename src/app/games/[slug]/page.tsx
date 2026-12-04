import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import GamePlayer from "@/components/GamePlayer";
import { getGameBySlug } from "@/lib/games";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

async function findGame(slug: string) {
  const game = getGameBySlug(slug);
  if (!game) return undefined;
  if (game.visible) return game;
  const isAdmin = await verifySessionToken(cookies().get(SESSION_COOKIE)?.value);
  return isAdmin ? game : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await findGame(params.slug);
  return { title: game ? `${game.title} | Read Along` : "Game not found" };
}

export default async function GamePage({ params }: Props) {
  const game = await findGame(params.slug);
  if (!game) notFound();
  return <GamePlayer game={game} />;
}
