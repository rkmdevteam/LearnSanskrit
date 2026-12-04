import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  deleteGame,
  getGameById,
  patchGame,
  updateGame,
  validateGame,
  type GameInput,
} from "@/lib/games";

type Ctx = { params: { id: string } };

const notFound = () => NextResponse.json({ error: "Game not found" }, { status: 404 });

export async function PUT(req: Request, { params }: Ctx) {
  const id = Number(params.id);
  if (!getGameById(id)) return notFound();
  const input = (await req.json()) as GameInput;
  const error = validateGame(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  updateGame(id, input);
  revalidatePath("/", "layout");
  return NextResponse.json({ id });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const body = (await req.json()) as { section?: string; visible?: boolean };
  if (!patchGame(Number(params.id), body)) {
    return NextResponse.json({ error: "Nothing updated" }, { status: 400 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!deleteGame(Number(params.id))) return notFound();
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
