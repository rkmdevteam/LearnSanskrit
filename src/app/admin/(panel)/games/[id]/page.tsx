import { notFound } from "next/navigation";
import GameEditor from "@/components/admin/GameEditor";
import { getGameById, listGameSections } from "@/lib/games";

export const dynamic = "force-dynamic";

export default function EditGamePage({ params }: { params: { id: string } }) {
  const game = getGameById(Number(params.id));
  if (!game) notFound();
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Edit game</h1>
      <GameEditor sections={listGameSections()} game={game} />
    </>
  );
}
