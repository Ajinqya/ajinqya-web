const formats = new Map([
  ["audio/webm", "webm"],
  ["audio/mp4", "mp4"],
  ["audio/ogg", "ogg"],
]);

function result(status: number, text = "") {
  return Response.json(
    { text },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization))
    return result(401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const groq = process.env.GROQ_API_KEY;
  if (!url || !key || !groq) return result(503);

  const type = request.headers.get("content-type")?.split(";")[0].trim();
  const extension = type && formats.get(type);
  if (!extension) return result(415);
  const limit = 4_000_000;
  if (Number(request.headers.get("content-length")) > limit) return result(413);

  try {
    // Supabase validates the caller's JWT and checks the same owner as the desk.
    const owner = await fetch(url + "/rest/v1/rpc/is_workbench_owner", {
      method: "POST",
      headers: {
        apikey: key,
        authorization,
        "Content-Type": "application/json",
      },
      body: "{}",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
    });
    if (owner.status === 401 || owner.status === 403)
      return result(owner.status);
    if (!owner.ok) return result(502);
    if ((await owner.json()) !== true) return result(403);

    const audio = await request.blob();
    if (!audio.size) return result(400);
    if (audio.size > limit) return result(413);
    const form = new FormData();
    form.set("file", audio, "dictation." + extension);
    form.set("model", "whisper-large-v3");
    form.set("response_format", "json");
    const response = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + groq },
        body: form,
        redirect: "error",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]),
      },
    );
    if (response.status === 429) return result(429);
    if (response.status === 400) return result(422);
    if (!response.ok) return result(502);
    const { text } = await response.json();
    return typeof text === "string" && text.trim()
      ? result(200, text.trim())
      : result(422);
  } catch {
    return result(502);
  }
}
