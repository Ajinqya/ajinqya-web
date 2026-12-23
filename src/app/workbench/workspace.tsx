"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { browserCaptureSearch, loginDestination, sharedLink } from "./thoughts";
import { QuickCapture } from "./quick-capture";
import { BrowserCapture } from "./browser-capture";
import { Desk } from "./desk";
import { clearLuna } from "./luna-client";
import { disconnectContext } from "./context-share";
import { useAppearance } from "./appearance";
import { Button, ButtonRules } from "./button";
import { cloud, listEntries, local, type Entry } from "./store";
import styles from "./workspace.module.css";

const signedOut = "Sign in to open your workspace";
const signInFailed = "Couldn't sign you in. Reload Workbench and try again";

export function Workspace({openAIConfigured}: {openAIConfigured: boolean}) {
  const [state, setState] = useState("Loading…");
  const [owner, setOwner] = useState<string>();
  const [capture, setCapture] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let version = 0;
    async function open(signedIn: string | null) {
      const attempt = ++version;
      setEntries(null);
      setCapture(null);
      setState("Loading…");
      try {
        if (!local) {
          if (!cloud) return setState("Sign-in isn’t configured yet.");
          if (!signedIn) {
            const origin = location.ancestorOrigins?.[0];
            if (location.search === browserCaptureSearch && location.hash === "#quick" &&
                origin?.startsWith("chrome-extension://"))
              parent.postMessage("workbench-sign-in", origin);
            return setState(signedOut);
          }
          const { data, error } = await cloud.rpc("is_workbench_owner");
          if (attempt !== version) return;
          if (error) throw error;
          if (!data)
            return setState(
              "This account doesn’t have access. Sign out and try another Google account",
            );
        }
        try {
          const destination = loginDestination(sessionStorage.getItem("workbench:after-login") ?? "");
          sessionStorage.removeItem("workbench:after-login");
          if (destination && !location.hash && location.search !== browserCaptureSearch)
            history.replaceState(history.state, "", destination);
        } catch {
          // Storage restrictions should never block sign-in.
        }
        // Saving one reference needs owner access, but no archive download.
        if (location.search === browserCaptureSearch) {
          setCapture(location.hash === "#quick" ? "#quick" : sharedLink(location.hash) ?? "");
          return;
        }
        const items = await listEntries();
        if (attempt === version) {
          setState("Ready");
          setOwner(signedIn ?? undefined);
          setEntries(items);
        }
      } catch {
        if (attempt === version)
          setState(
            "Couldn’t open Workbench. Check your connection and reload.",
          );
      }
    }
    if (local || !cloud) void open(null);
    let current: string | null | undefined;
    const subscription = cloud?.auth.onAuthStateChange((_, session) => {
      const id = session?.user.id ?? null;
      if (id === current) return;
      if (current) clearLuna(current);
      current = id;
      void open(id);
    });
    return () => {
      version++;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);

  async function login() {
    if (!cloud) return;
    try {
      const destination = loginDestination(
        (location.search === browserCaptureSearch ? browserCaptureSearch : "") + location.hash,
      );
      if (destination)
        sessionStorage.setItem("workbench:after-login", destination);
      else sessionStorage.removeItem("workbench:after-login");
    } catch {
      // The user can share again once signed in.
    }
    const { error } = await cloud.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + "/workbench",
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) setState(signInFailed);
  }

  async function logout() {
    if (
      document.querySelector("form[data-dirty=true]") &&
      !confirm("Discard unsaved changes and sign out?")
    )
      return;
    try {
      sessionStorage.removeItem("workbench:recovery");
      sessionStorage.removeItem("workbench:after-login");
    } catch {}
    await disconnectContext().catch(() => window.alert(
      "Couldn't confirm that sharing stopped. Stop the local dev server to disconnect",
    ));
    const result = await cloud?.auth.signOut({ scope: "local" });
    if (result?.error)
      window.alert("Couldn't sign out. Check your connection and try again");
  }

  if (capture === "#quick") return <QuickCapture />;
  if (capture !== null) return <BrowserCapture link={capture} />;
  if (entries)
    return <Desk key={owner} owner={owner} initial={entries} openAIConfigured={openAIConfigured} onLogout={cloud ? logout : undefined} />;
  return <SignIn state={state} login={login} logout={logout} />;
}

function SignIn({
  state,
  login,
  logout,
}: {
  state: string;
  login: () => void;
  logout: () => void;
}) {
  const theme = useAppearance();
  const canSignIn = state === signedOut || state === signInFailed;
  return (
    <main className={styles.shell + " " + styles.login} style={theme.style}>
      <ButtonRules changes={theme.components} />
      <title>Workbench</title>
      <h1>Workbench</h1>
      <p className="text-pretty" role="status">
        {state}
      </p>
      {cloud && canSignIn && (
        <Button variant="solid" size="lg" onClick={login}>
          Continue with Google
        </Button>
      )}
      {cloud && !canSignIn && state !== "Loading…" && (
        <Button onClick={logout}>Sign out</Button>
      )}
      <Link href="/">ajinqya.com</Link>
    </main>
  );
}
