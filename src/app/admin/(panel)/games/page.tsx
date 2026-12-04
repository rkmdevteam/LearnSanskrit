import Link from "next/link";
import GamesTable from "@/components/admin/GamesTable";
import { listGameSections, listGames } from "@/lib/games";

export const dynamic = "force-dynamic";

export default function GamesPage() {
  const games = listGames();
  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Games</h1>
        <Link
          href="/admin/games/new"
          className="rounded-lg bg-[#e58b43] px-4 py-2 text-sm font-semibold text-white"
        >
          + New game
        </Link>
      </div>
      <GamesTable games={games} sections={listGameSections()} />
    </>
  );
}
