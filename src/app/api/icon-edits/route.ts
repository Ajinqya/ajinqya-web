import { drawing, iconNames } from "@/lib/icon-drawings";
import { localRequest, saveDrawing, type IconEdit } from "@/lib/icon-storage";
import { initialFrame, resultPath, sizes, validFrame } from "@/lib/icon-transforms";

export async function POST(request: Request) {
  if (!localRequest(request.headers, process.env.NODE_ENV))
    return new Response(null, { status: 404 });

  const invalid = () => new Response("Invalid icon adjustment.", { status: 400 });
  const conflict = () => new Response("The drawing changed. Reload before applying.", { status: 409 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 16384) return invalid();
  const body = await request.json().catch(() => null);
  if (!body || !iconNames.includes(body.name) || !sizes.includes(body.size)
    || !validFrame(body.frame) || typeof body.reason !== "string"
    || !body.reason.trim() || body.reason.length > 500) return invalid();

  const { name, size, frame } = body;
  const before = drawing(name, size);
  const reference = drawing(name, frame.from);
  if (body.before?.path !== before.path || body.before?.grid !== before.grid
    || body.reference?.path !== reference.path || body.reference?.grid !== reference.grid)
    return conflict();
  if (reference.path.split("M").length !== frame.parts.length + 1) return invalid();
  const after = resultPath(reference, size, frame);
  if (!after || body.after !== after || after === resultPath(before, size, initialFrame(before, size))) return invalid();

  const edit: IconEdit = { name, size, frame, before, reference, after, reason: body.reason.trim() };
  try {
    if (!saveDrawing(process.cwd(), edit)) return conflict();
    return Response.json({ saved: true });
  } catch {
    return new Response("Could not update the local library. Check file access and retry.", { status: 500 });
  }
}
