export type Track = { title: string; artist: string; url: string; artwork: string | null };

function albumArt(images: { url: string; width: number }[] = []) {
  const covers = images.filter(image => /^https:\/\/i\.scdn\.co\/image\//.test(image.url));
  // Pick the smallest cover sharp enough for a 2x display.
  covers.sort((a, b) => a.width - b.width);
  return (covers.find(image => image.width >= 88) ?? covers.at(-1))?.url ?? null;
}

export async function lastTrack(request = fetch): Promise<Track | null> {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: token } = process.env;
  if (!id || !secret || !token) return null;
  const auth = await request("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: token }),
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!auth.ok) return null;
  const { access_token } = await auth.json();
  if (!access_token) return null;
  const recent = await request("https://api.spotify.com/v1/me/player/recently-played?limit=1", {
    headers: { Authorization: "Bearer " + access_token },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!recent.ok || recent.status === 204) return null;
  const track = (await recent.json()).items?.[0]?.track;
  if (!track?.name || !track.id || track.is_local || !Array.isArray(track.artists)) return null;
  const artist = track.artists.map((a: { name: string }) => a.name).filter(Boolean).join(", ");
  return artist ? {
    title: track.name,
    artist,
    url: "https://open.spotify.com/track/" + encodeURIComponent(track.id),
    artwork: albumArt(track.album?.images ?? []),
  } : null;
}
