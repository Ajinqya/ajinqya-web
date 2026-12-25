import type { Range } from "../app/workbench/daily";

const api = "https://www.googleapis.com/calendar/v3/";
export type CalendarAccount = { email: string; token: string; expires: number };
export class CalendarError extends Error {}

async function post(account: CalendarAccount, path: string, body: unknown) {
  if (!(account.expires > Date.now()))
    throw new CalendarError("Reconnect " + account.email + " to continue");
  const response = await fetch(api + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + account.token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new CalendarError(
      response.status === 409
        ? "This to-do already has an event. Check Google Calendar"
        : "Couldn’t confirm with " + account.email + ". Check Google Calendar and reconnect if needed",
    );
  return response.json();
}
export async function conflicts(accounts: CalendarAccount[], range: Range): Promise<Range[]> {
  if (!accounts.length) throw new CalendarError("Connect a calendar first");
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
        throw new CalendarError("Couldn’t check availability for " + account.email);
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
    throw new CalendarError("Choose a calendar and a future time");
  if ((await conflicts(accounts, range)).length)
    throw new CalendarError("That time is taken. Check availability again");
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
    throw new CalendarError("Check Google Calendar before trying again");
  return { ...range, url: result.htmlLink as string };
}
