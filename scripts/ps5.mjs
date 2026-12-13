function artwork({ assets, application_id: app }) {
  const image = assets?.large_image;
  if (!image) return null;
  if (image.startsWith("mp:external/")) return "https://media.discordapp.net/" + image.slice(3);
  if (/^\d+$/.test(app) && /^\d+$/.test(image)) {
    return `https://cdn.discordapp.com/app-assets/${app}/${image}.png?size=128`;
  }
  return null;
}

export function ps5Game(presence, userId) {
  if (!userId || presence.user?.id !== userId) return null;
  const game = presence.activities?.find(a => a.type === 0 && a.platform === "ps5");
  if (!game?.name?.trim()) return null;
  return { title: game.name.trim(), artwork: artwork(game) };
}
