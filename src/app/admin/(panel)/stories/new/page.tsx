import StoryEditor from "@/components/admin/StoryEditor";
import { listSections } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function NewStoryPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">New story</h1>
      <StoryEditor sections={listSections()} />
    </>
  );
}
