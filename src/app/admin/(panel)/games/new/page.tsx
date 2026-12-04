import GameEditor from "@/components/admin/GameEditor";
import { listGameSections } from "@/lib/games";

export const dynamic = "force-dynamic";

export default function NewGamePage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">New game</h1>
      <GameEditor sections={listGameSections()} />
    </>
  );
}
