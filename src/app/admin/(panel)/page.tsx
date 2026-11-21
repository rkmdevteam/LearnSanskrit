import Link from "next/link";
import StoriesTable from "@/components/admin/StoriesTable";
import { listSections, listStories } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function Dashboard() {
  const stories = listStories();
  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Stories</h1>
        <Link
          href="/admin/stories/new"
          className="rounded-lg bg-[#e58b43] px-4 py-2 text-sm font-semibold text-white"
        >
          + New story
        </Link>
      </div>
      <StoriesTable stories={stories} sections={listSections()} />
    </>
  );
}
