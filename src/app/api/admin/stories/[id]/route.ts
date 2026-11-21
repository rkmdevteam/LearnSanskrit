import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  deleteStory,
  getStoryById,
  patchStory,
  updateStory,
  validateStory,
  type StoryInput,
} from "@/lib/stories";

type Ctx = { params: { id: string } };

const notFound = () => NextResponse.json({ error: "Story not found" }, { status: 404 });

export async function PUT(req: Request, { params }: Ctx) {
  const id = Number(params.id);
  if (!getStoryById(id)) return notFound();
  const input = (await req.json()) as StoryInput;
  const error = validateStory(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  updateStory(id, input);
  revalidatePath("/", "layout");
  return NextResponse.json({ id });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const body = (await req.json()) as { section?: string; visible?: boolean };
  if (!patchStory(Number(params.id), body)) {
    return NextResponse.json({ error: "Nothing updated" }, { status: 400 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!deleteStory(Number(params.id))) return notFound();
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
