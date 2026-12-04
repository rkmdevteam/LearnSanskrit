import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createGame, validateGame, type GameInput } from "@/lib/games";

export async function POST(req: Request) {
  const input = (await req.json()) as GameInput;
  const error = validateGame(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const id = createGame(input);
  revalidatePath("/", "layout");
  return NextResponse.json({ id });
}
