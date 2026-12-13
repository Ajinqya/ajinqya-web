"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import styles from "./homepage.module.css";
import type { Track } from "@/lib/spotify";
import type { Game } from "@/app/api/last-game/route";
import { Icon } from "./ui/icon";

function useActivity<T>(endpoint: string, interval: number) {
  const [item, setItem] = useState<T | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function update() {
      if (document.hidden) return;
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (response.ok) setItem(await response.json());
      } catch {
        // Keep the last successful result while offline.
      }
    }
    void update();
    const timer = setInterval(update, interval);
    document.addEventListener("visibilitychange", update);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [endpoint, interval]);
  return item;
}

function Cover({ src }: { src: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return null;
  return <Image src={src} alt="" width={44} height={44} unoptimized onError={() => setFailed(src)} />;
}

export function LastGame({ fallback, plain }: { plain?: boolean; fallback: string | null }) {
  const game = useActivity<Game>("/api/last-game", 30_000);

  if (plain) return game || fallback ? <div><dt>Last on PS5</dt><dd>{game?.title ?? fallback}</dd></div> : null;
  return <div className={styles.music}>
    <dt id="last-game"><Icon name="game" size="sm" />Last on PS5</dt>
    <dd className={styles.game}>
      <Cover src={game?.artwork ?? null} />
      <span className={styles.track}>
        <span>{game?.title ?? fallback ?? "No recent game available"}</span>
        {game && <span>Last seen <time dateTime={game.observedAt}>
          {new Date(game.observedAt).toLocaleString("en-GB", {
            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
          })}
        </time></span>}
      </span>
    </dd>
  </div>;
}

export function LastTrack({ plain }: { plain?: boolean }) {
  const track = useActivity<Track>("/api/last-track", 120_000);
  if (!track) return null;
  if (plain) return <div><dt>Last on Spotify</dt><dd><a href={track.url}>{track.title} · {track.artist}</a></dd></div>;
  return <div className={styles.music}>
    <dt><Icon name="audio-lines" size="sm" />Last on Spotify</dt>
    <dd>
      <a href={track.url} title={`${track.title} · ${track.artist}`}>
        <Cover src={track.artwork} />
        <span className={styles.track}>
          <span>{track.title}</span>
          <span>{track.artist}</span>
        </span>
      </a>
    </dd>
  </div>;
}
