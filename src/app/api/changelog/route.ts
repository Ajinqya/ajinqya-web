import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseChanges, projects } from "@/lib/changelog";
import { ownerContext } from "@/lib/owner-context";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (process.env.NODE_ENV !== "development") {
    const { status } = await ownerContext(request, []);
    if (status !== 200) return new Response(null, { status, headers });
  }

  const logs = await Promise.all(Object.entries(projects).map(async ([file, project]) => {
    const source = await readFile(join(process.cwd(), "docs/changes", file + ".md"), "utf8");
    return parseChanges(source, project);
  }));
  return Response.json(logs.flat().sort((a, b) => b.date.localeCompare(a.date)), { headers });
}
