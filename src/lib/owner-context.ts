import type { Entry } from "../app/workbench/store";

// Call only after validating the UUIDs. Never use a service credential here.
export async function ownerContext(
  request: Request,
  selection: { id: string }[],
  send = fetch,
  env = process.env,
  includeWork = false,
): Promise<{ status: number; rows?: Entry[] }> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) return { status: 401 };
  if (!url || !apikey) return { status: 503 };

  const options = {
    headers: { authorization, apikey, "Content-Type": "application/json" },
    redirect: "error", cache: "no-store",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
  } as const;
  const owner = await send(url + "/rest/v1/rpc/is_workbench_owner", {
    ...options, method: "POST", body: "{}",
  });
  if (!owner.ok || await owner.json() !== true) return { status: 403 };
  if (!selection.length) return { status: 200, rows: [] };

  const ids = selection.map(item => item.id).join(",");
  const response = await send(url + "/rest/v1/entries?select=id,revision,updated,body,meta" +
    "&id=in.(" + ids + ")" + (includeWork ? "" : "&or=(meta->>work.is.null,meta->>work.eq.false)"), options);
  if (!response.ok) return { status: 502 };
  return { status: 200, rows: await response.json() };
}
