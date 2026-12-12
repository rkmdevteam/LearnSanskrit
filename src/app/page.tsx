import HomeFeed from "@/components/HomeFeed";
import { listGames } from "@/lib/games";
import { listStories } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function Home() {
  const stories = listStories({ visibleOnly: true });
  const games = listGames({ visibleOnly: true });
  return <HomeFeed stories={stories} games={games} />;
}
