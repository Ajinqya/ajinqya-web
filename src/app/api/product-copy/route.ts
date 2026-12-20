import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { localRequest } from "@/lib/icon-storage";
import { copyExample } from "@/lib/product-copy";

export async function POST(request: Request) {
  if (!localRequest(request.headers, process.env.NODE_ENV))
    return new Response(null, { status: 404 });

  const length = Number(request.headers.get("content-length"));
  if (!length || length > 24576) return new Response(null, { status: 400 });
  const body = await request.json().catch(() => null);
  const example = body?.action === "approve" && copyExample(body.example);
  if (body?.action !== "list" && (!example || example.before === example.after))
    return new Response(null, { status: 400 });

  const path = join(process.cwd(), "docs/product-copy-examples.jsonl");
  try {
    const previous = existsSync(path) ? readFileSync(path, "utf8") : "";
    const approved = previous
      .split(/\r?\n/)
      .filter((row) => row.trim())
      .map((row) => copyExample(JSON.parse(row)));
    if (approved.includes(null)) return new Response(null, { status: 500 });
    if (body.action === "list") return Response.json({ approved });

    const line = JSON.stringify(example);
    if (!approved.some((item) => JSON.stringify(item) === line)) {
      const separator = previous && !previous.endsWith("\n") ? "\n" : "";
      appendFileSync(path, separator + line + "\n");
    }
    return Response.json({ approved: true });
  } catch {
    return new Response(null, { status: 500 });
  }
}
