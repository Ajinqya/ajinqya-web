import { readFile } from "node:fs/promises";

export type Game = { title: string; artwork: string | null; observedAt: string };

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const { title, artwork, observedAt }: Game = JSON.parse(
      await readFile(".workbench/last-game.json", "utf8")
    );
    return Response.json({ title, artwork, observedAt }, { headers });
  } catch {
    return Response.json(null, { headers });
  }
}
