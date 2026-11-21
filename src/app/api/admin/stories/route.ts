import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createStory, validateStory, type StoryInput } from "@/lib/stories";

export async function POST(req: Request) {
  const input = (await req.json()) as StoryInput;
  const error = validateStory(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const id = createStory(input);
  revalidatePath("/", "layout");
  return NextResponse.json({ id });
}
