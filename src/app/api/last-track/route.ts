import { lastTrack } from "@/lib/spotify";

// Share one lookup across visitors, including when Spotify is unavailable.
let cached: ReturnType<typeof lastTrack> | undefined;
let expires = 0;

export async function GET() {
  if (!cached || Date.now() >= expires) {
    expires = Date.now() + 120_000;
    cached = lastTrack().catch(() => null);
  }
  return Response.json(await cached, { headers: { "Cache-Control": "no-store" } });
}
