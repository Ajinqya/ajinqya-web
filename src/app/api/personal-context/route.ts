import { localRequest } from "@/lib/icon-storage";
import { ownerContext } from "@/lib/owner-context";
import { snapshot, validSelection } from "@/lib/personal-context";
import { contextSession } from "@/lib/context-socket";

const runtimeState = globalThis as typeof globalThis & {
  personalContext?: ReturnType<typeof contextSession>;
};

export async function POST(request: Request) {
  if (!localRequest(request.headers, process.env.NODE_ENV))
    return new Response(null, { status: 404 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 8192) return new Response(null, { status: 400 });
  const body = await request.json().catch(() => null);
  const session = runtimeState.personalContext ??= contextSession(process.cwd());
  const status = (code?: string) => Response.json({ expires: session.status(), code }, {
    headers: { "Cache-Control": "no-store" },
  });
  if (body?.action === "status") return status();
  if (body?.action === "stop") {
    session.stop();
    return status();
  }
  if (body?.action !== "share" || !validSelection(body.selection) ||
    typeof body.collection !== "string" || !body.collection.trim() || body.collection.length > 200)
    return new Response(null, { status: 400 });

  const version = session.version();
  try {
    const result = await ownerContext(request, body.selection);
    if (!result.rows) return new Response(null, { status: result.status });
    const data = snapshot(result.rows, body.selection, body.collection);
    if (!data) return new Response(null, { status: 409 });
    return status(await session.share(data, version));
  } catch {
    return new Response(null, { status: 503 });
  }
}
