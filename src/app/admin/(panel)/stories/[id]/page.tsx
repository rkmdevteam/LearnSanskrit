import { notFound } from "next/navigation";
import StoryEditor from "@/components/admin/StoryEditor";
import { getStoryById, listSections } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function EditStoryPage({ params }: { params: { id: string } }) {
  const story = getStoryById(Number(params.id));
  if (!story) notFound();
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Edit story</h1>
      <StoryEditor sections={listSections()} story={story} />
    </>
  );
}
