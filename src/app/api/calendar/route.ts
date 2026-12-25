import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ownerContext } from "@/lib/owner-context";
import { book, CalendarError, conflicts } from "@/lib/google-calendar";

type Connection = { email: string; sealed: string };
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const failure = (error: string, status = 400) => reply({ error }, status);
const validEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 320 && /^[^\s@",\\]+@[a-z0-9.-]+$/i.test(value);

function seal(key: Buffer, context: string, token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}
function open(key: Buffer, context: string, sealed: string) {
  const data = Buffer.from(sealed, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString("utf8");
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const local =
    process.env.NODE_ENV === "development" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin ?? "");
  if (
    !origin ||
    (!local && origin !== "https://ajinqya.com") ||
    request.headers.get("x-requested-with") !== "XmlHttpRequest" ||
    request.headers.get("content-type") !== "application/json"
  )
    return failure("Open Workbench to continue", 403);
  try {
    const auth = await ownerContext(request, []);
    if (auth.status !== 200) return failure("Sign in to Workbench to manage calendars", auth.status);
    const client_id = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID?.trim();
    const client_secret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET?.trim();
    const key = Buffer.from(process.env.WORKBENCH_CALENDAR_KEY ?? "", "base64");
    if (!client_id || !client_secret || key.length !== 32)
      return failure("Google Calendar setup is incomplete", 503);
    const body = await request.json().catch(() => null);
    if (!body || !["list", "connect", "disconnect", "find", "book"].includes(body.action))
      return failure("Choose a calendar action");
    const environment = local ? "development" : "production";
    const context = (email: string) => [environment, client_id, email].join(":");
    const options = {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
    } as const;
    async function storage(query: string, method = "GET", record?: Connection) {
      const res = await fetch(
        process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/workbench_calendars?" + query,
        {
          ...options,
          method,
          headers: {
            authorization: request.headers.get("authorization")!,
            apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
            "Content-Type": "application/json",
            Prefer: method === "POST" ? "resolution=merge-duplicates,return=minimal" : "return=minimal",
          },
          body: record ? JSON.stringify({ environment, ...record }) : undefined,
        },
      );
      if (!res.ok) throw new CalendarError("Couldn’t access saved calendars. Try again");
      return res;
    }
    async function read(): Promise<Connection[]> {
      const data = await (
        await storage("environment=eq." + environment + "&select=email,sealed&order=email")
      ).json();
      if (!Array.isArray(data) || data.some((row) => !validEmail(row.email) || !row.sealed)) throw Error();
      return data;
    }
    const list = async () => reply({ accounts: (await read()).map((row) => row.email) });
    if (body.action === "list") return await list();
    if (body.action === "disconnect") {
      if (!validEmail(body.email)) return failure("Choose a calendar");
      await storage(
        "environment=eq." + environment + "&email=eq." + encodeURIComponent(body.email),
        "DELETE",
      );
      return await list();
    }
    async function grant(fields: Record<string, string>, email?: string) {
      const res = await fetch("https://oauth2.googleapis.com/token", {
        ...options,
        method: "POST",
        body: new URLSearchParams({ client_id: client_id!, client_secret: client_secret!, ...fields }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token)
        throw new CalendarError(
          email && data.error === "invalid_grant"
            ? "Reconnect " + email + ". Choose Manage connections to sign in again"
            : "Couldn’t get Google Calendar access. Try again",
        );
      return data;
    }
    const save = (email: string, token: string) =>
      storage("on_conflict=owner_id,environment,email", "POST", {
        email,
        sealed: seal(key, context(email), token),
      });
    if (body.action === "connect") {
      if (typeof body.code !== "string" || !body.code || body.code.length > 4096)
        return failure("Choose a Google account");
      const data = await grant({ grant_type: "authorization_code", code: body.code, redirect_uri: origin });
      const scopes = new Set(String(data.scope).split(" "));
      if (
        !["calendar.freebusy", "calendar.events.owned"].every((s) =>
          scopes.has("https://www.googleapis.com/auth/" + s),
        )
      )
        return failure("Allow both calendar permissions to connect");
      const profile = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        ...options,
        headers: { Authorization: "Bearer " + data.access_token },
      });
      const user = profile.ok && (await profile.json());
      if (!validEmail(user.email) || user.email_verified !== true)
        return failure("Couldn’t confirm this Google account");
      const email = user.email.toLowerCase();
      if (!data.refresh_token) {
        const existing = (await read()).find((row) => row.email === email);
        if (!existing)
          return failure(
            "Google didn’t grant lasting access. Remove Workbench access in your Google account, then connect again",
          );
        await grant(
          { grant_type: "refresh_token", refresh_token: open(key, context(email), existing.sealed) },
          email,
        );
      } else await save(email, data.refresh_token);
      return reply({ accounts: (await read()).map((row) => row.email), email });
    }
    const range = body.range;
    const duration = Date.parse(range?.end) - Date.parse(range?.start);
    if (
      typeof range?.start !== "string" ||
      typeof range.end !== "string" ||
      !(duration > 0 && duration <= 86400000)
    )
      return failure("Choose a date and time");
    const rows = await read();
    if (!rows.length || JSON.stringify(rows.map((row) => row.email)) !== JSON.stringify(body.accounts))
      return failure("Your calendars changed. Reopen Schedule to check again", 409);
    if (
      body.action === "book" &&
      (!rows.some((row) => row.email === body.destination) ||
        typeof body.title !== "string" ||
        !body.title.trim() ||
        body.title.length > 500 ||
        typeof body.id !== "string" ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.id))
    )
      return failure("Choose a to-do and calendar");
    const accounts = await Promise.all(
      rows.map(async ({ email, sealed }) => {
        const data = await grant(
          { grant_type: "refresh_token", refresh_token: open(key, context(email), sealed) },
          email,
        );
        // A renewal must never restore a connection removed on another device.
        if (data.refresh_token) {
          await storage(
            "environment=eq." + environment + "&email=eq." + encodeURIComponent(email),
            "PATCH",
            {
              email,
              sealed: seal(key, context(email), data.refresh_token),
            },
          );
        }
        return {
          email,
          token: data.access_token,
          expires: Date.now() + Number(data.expires_in) * 1000 - 30000,
        };
      }),
    );
    const slot = { start: range.start, end: range.end };
    if (body.action === "find") return reply({ busy: await conflicts(accounts, slot) });
    return reply({ event: await book(accounts, body.destination, body.id, body.title, slot) });
  } catch (e) {
    return failure(
      e instanceof CalendarError
        ? e.message
        : "Couldn’t confirm with Google Calendar. Check your calendar before trying again",
      502,
    );
  }
}
