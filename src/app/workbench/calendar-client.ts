import { cloud } from "./store";
import type { Range, Todo } from "./daily";

type GoogleWindow = Window & {
  google?: {
    accounts: {
      oauth2: {
        initCodeClient: (options: {
          client_id: string;
          scope: string;
          select_account: boolean;
          ux_mode: "popup";
          include_granted_scopes: boolean;
          callback: (reply: { code?: string }) => void;
          error_callback: () => void;
        }) => { requestCode: () => void };
      };
    };
  };
};
export const googleClient = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID;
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
export async function connectCalendar(): Promise<string> {
  const oauth = identity();
  if (!oauth || !googleClient) throw Error("Calendar isn’t configured");
  return new Promise<string>((resolve, reject) => {
    const cancel = () => reject(Error("Couldn’t connect. Allow pop-ups and try again"));
    oauth
      .initCodeClient({
        client_id: googleClient,
        select_account: true,
        ux_mode: "popup",
        include_granted_scopes: false,
        scope:
          "email https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.owned",
        callback: (r) => (r.code ? resolve(r.code) : cancel()),
        error_callback: cancel,
      })
      .requestCode();
  });
}

type Result = {
  list: { accounts: string[] };
  connect: { accounts: string[]; email: string };
  disconnect: { accounts: string[] };
  find: { busy: Range[] };
  book: { event: NonNullable<Todo["event"]> };
};
export async function calendar<T extends keyof Result>(
  action: T,
  details: object = {},
): Promise<Result[T]> {
  const token = (await cloud?.auth.getSession())?.data.session?.access_token;
  if (!token) throw Error("Sign in to Workbench to manage calendars");
  const response = await fetch("/api/calendar", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XmlHttpRequest",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ ...details, action }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Couldn’t check Google Calendar");
  if (action === "connect" || action === "disconnect" || action === "book")
    window.dispatchEvent(new Event("workbench:calendars"));
  return result;
}
