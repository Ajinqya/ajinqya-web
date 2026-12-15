"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Desk } from "./desk";
import { useAppearance } from "./appearance";
import { Button, ButtonRules } from "./button";
import { cloud, listEntries, local, type Entry } from "./store";
import styles from "./workspace.module.css";

export function Workspace() {
  const [state, setState] = useState("Loading…");
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let version = 0;
    async function open(signedIn: boolean) {
      const attempt = ++version;
      setEntries(null);
      setState("Loading…");
      try {
        if (!local) {
          if (!cloud) return setState("Sign-in isn’t configured yet.");
          if (!signedIn) return setState("Private workspace");
          const { data, error } = await cloud.rpc("is_workbench_owner");
          if (attempt !== version) return;
          if (error) throw error;
          if (!data) return setState("This account doesn’t have access.");
        }
        const items = await listEntries();
        if (attempt === version) {
          setState("Ready");
          setEntries(items);
        }
      } catch {
        if (attempt === version)
          setState(
            "Couldn’t open Workbench. Check your connection and reload.",
          );
      }
    }
    if (local || !cloud) void open(false);
    let current: string | null | undefined;
    const subscription = cloud?.auth.onAuthStateChange((_, session) => {
      const id = session?.user.id ?? null;
      if (id === current) return;
      current = id;
      void open(!!id);
    });
    return () => {
      version++;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);

  async function login() {
    if (!cloud) return;
    const { error } = await cloud.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + "/workbench",
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) setState("Sign-in failed. Please try again.");
  }

  async function logout() {
    if (
      document.querySelector("form[data-dirty=true]") &&
      !confirm("Discard unsaved changes and sign out?")
    )
      return;
    try {
      sessionStorage.removeItem("workbench:recovery");
    } catch {}
    const result = await cloud?.auth.signOut({ scope: "local" });
    if (result?.error)
      window.alert("Couldn’t sign out. Please reconnect and retry.");
  }

  if (entries)
    return <Desk initial={entries} onLogout={cloud ? logout : undefined} />;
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
  const theme = useAppearance(false);
  return (
    <main className={styles.shell + " " + styles.login} style={theme.style}>
      <ButtonRules changes={theme.components} />
      <h1>Workbench</h1>
      <p role="status">{state}</p>
      {cloud && state === "Private workspace" && (
        <Button variant="solid" size="lg" onClick={login}>
          Continue with Google
        </Button>
      )}
      {cloud && state !== "Private workspace" && state !== "Loading…" && (
        <Button onClick={logout}>Sign out</Button>
      )}
      <Link href="/">ajinqya.com</Link>
    </main>
  );
}
