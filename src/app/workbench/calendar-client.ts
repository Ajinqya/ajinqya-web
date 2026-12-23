import type { Range } from "./daily";

export type CalendarAccount = { email: string; token: string; expires: number };
type TokenResponse = { access_token?: string; expires_in: number };
type GoogleWindow = Window & {
  google?: {
    accounts: {
      oauth2: {
        initTokenClient: (options: {
          client_id: string;
          scope: string;
          prompt: string;
          include_granted_scopes: boolean;
          callback: (reply: TokenResponse) => void;
          error_callback: () => void;
        }) => { requestAccessToken: () => void };
      };
    };
  };
};
export const googleClient = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID;
const api = "https://www.googleapis.com/calendar/v3/";
const identity = () => (window as GoogleWindow).google?.accounts.oauth2;
let loading: Promise<void> | undefined;
export function loadCalendar() {
  if (identity()) return Promise.resolve();
  return (loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      reject(Error("Couldn’t load Google Calendar"));
    };
    document.head.appendChild(script);
  }));
}
export async function connectCalendar(): Promise<CalendarAccount> {
  const oauth = identity();
  if (!oauth || !googleClient) throw Error("Calendar isn’t configured");
  const grant = await new Promise<TokenResponse>((resolve, reject) => {
    const cancel = () => reject(Error("Couldn’t connect. Allow pop-ups and try again"));
    oauth
      .initTokenClient({
        client_id: googleClient,
        prompt: "select_account",
        include_granted_scopes: false,
        scope:
          "email https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.owned",
        callback: (r) => (r.access_token ? resolve(r) : cancel()),
        error_callback: cancel,
      })
      .requestAccessToken();
  });
  const token = grant.access_token!;
  const profile = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    redirect: "error",
  });
  const email = profile.ok && (await profile.json()).email;
  if (typeof email !== "string" || !email) throw Error("Couldn’t identify this calendar");
  return { email, token, expires: Date.now() + Number(grant.expires_in) * 1000 - 30000 };
}

async function post(account: CalendarAccount, path: string, body: unknown) {
  if (!(account.expires > Date.now())) throw Error("Reconnect " + account.email + " to continue");
  const response = await fetch(api + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + account.token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "This to-do already has an event. Check Google Calendar"
        : "Couldn’t confirm with " + account.email + ". Check Google Calendar and reconnect if needed",
    );
  return response.json();
}
export async function conflicts(accounts: CalendarAccount[], range: Range): Promise<Range[]> {
  if (!accounts.length) throw Error("Connect a calendar first");
  const results = await Promise.all(
    accounts.map(async (account) => {
      const data = await post(account, "freeBusy", {
        timeMin: range.start,
        timeMax: range.end,
        items: [{ id: "primary" }],
      });
      const result = data?.calendars?.primary ?? data?.calendars?.[account.email];
      if (
        result?.errors?.length ||
        !Array.isArray(result?.busy) ||
        !result.busy.every((b: Range) => Date.parse(b.start) < Date.parse(b.end))
      )
        throw Error("Couldn’t check availability for " + account.email);
      return result.busy as Range[];
    }),
  );
  return results.flat();
}
export async function book(
  accounts: CalendarAccount[],
  destination: string,
  id: string,
  title: string,
  range: Range,
) {
  const target = accounts.find((a) => a.email === destination);
  if (
    !target ||
    !(Date.parse(range.start) > Date.now()) ||
    !(Date.parse(range.end) > Date.parse(range.start))
  )
    throw Error("Choose a calendar and a future time");
  if ((await conflicts(accounts, range)).length)
    throw Error("That time is taken. Check availability again");
  // A repeat after an uncertain response uses the same event ID on this calendar.
  const result = await post(target, "calendars/primary/events", {
    id: id.replaceAll("-", ""),
    summary: title,
    start: { dateTime: range.start },
    end: { dateTime: range.end },
  });
  if (
    typeof result.htmlLink !== "string" ||
    !/^https:\/\/(?:www|calendar)\.google\.com\//.test(result.htmlLink)
  )
    throw Error("Check Google Calendar before trying again");
  return { ...range, url: result.htmlLink as string };
}
