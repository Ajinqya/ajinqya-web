export const avatarColours = {
  skin: { Honey: "#df925e", Almond: "#ffd3b2", Apricot: "#f6a572", Clay: "#bb6846", Umber: "#9f563a", Cocoa: "#814537" },
  ground: { Peach: "#ffb8a7", Mustard: "#efb734", Oat: "#ffedc4", Sage: "#b7cfb3", Sky: "#accfee", Lilac: "#d3c4e9" },
  ink: { Black: "#19171b", Espresso: "#493029", Auburn: "#883e28", Gold: "#c28544", Silver: "#888384" },
  fabric: { Charcoal: "#333139", Navy: "#27395b", Moss: "#456659", Rust: "#ae4f39", Rose: "#d689aa", Ash: "#54606e", Slate: "#8893a1", Cream: "#f7edd8" }
} as const;

function names<T extends object>(palette: T) {
  return Object.keys(palette) as (keyof T & string)[];
}

export const choices = {
  skin: names(avatarColours.skin),
  face: ["Oval", "Broad", "Soft", "Long", "Taper"],
  nose: ["Bent", "Small", "Wide", "Long"],
  mouth: ["Smile", "Grin", "Calm"],
  presentation: ["Natural", "Masculine", "Feminine"],
  hair: ["Flick", "Crop", "Round", "Coils", "Bob", "Knot", "Wave", "Bare", "Buzz",
    "Part", "Flow", "Cascade", "Curls", "Sweep", "Tied", "Quiff"],
  ink: names(avatarColours.ink),
  beard: ["None", "Stubble", "Moustache", "Goatee", "Beard", "Full"],
  glasses: ["None", "Round", "Square", "Shades"],
  shirt: ["Crew", "Collar", "Hood"],
  fabric: names(avatarColours.fabric),
  ground: names(avatarColours.ground),
} as const;

export type GridRecipe = { [K in keyof typeof choices]: (typeof choices)[K][number] };

export const starter: GridRecipe = {
  skin: "Honey", face: "Broad", nose: "Bent", mouth: "Smile", presentation: "Natural",
  hair: "Flow", ink: "Black", beard: "Beard", glasses: "Square", shirt: "Crew",
  fabric: "Charcoal", ground: "Sage",
};

const keys = names(choices);

// A study recipe supplies choices only. No SVG, seed, photo or notes enter Workbench.
export function readRecipe(value: unknown): GridRecipe | null {
  if (!value || typeof value !== "object" || !("version" in value) || value.version !== 3) return null;
  const data = value as Record<string, unknown>;
  const result = {} as Record<keyof GridRecipe, string>;
  for (const key of keys) {
    const option = data[key];
    const allowed: readonly string[] = choices[key];
    if (typeof option !== "string" || !allowed.includes(option)) return null;
    result[key] = option;
  }
  return result as GridRecipe;
}

export function shuffle(current: GridRecipe): GridRecipe {
  return Object.fromEntries(keys.map(key => {
    if (key === "presentation") return [key, current.presentation];
    const options = choices[key];
    return [key, options[Math.floor(Math.random() * options.length)]];
  })) as GridRecipe;
}

export function gridAvatarSrc(recipe: GridRecipe = starter) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(gridPortrait(recipe));
}

// Four viewBox units equal one sidebar pixel. Overlap rectangular tiles to
// form hairlines, beard cutouts and expressions without any drawn curves.
export function gridPortrait(r: GridRecipe) {
  const ink = avatarColours.ink[r.ink], skin = avatarColours.skin[r.skin], cloth = avatarColours.fabric[r.fabric];
  const black = "#18171c", shade = "#76271e";
  const tile = (x: number, y: number, w: number, h: number, radius: number, fill: string, opacity = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" opacity="${opacity}"/>`;
  const pair = (x: number, y: number, w: number, h: number, ...rest: [number, string, number?]) => tile(x, y, w, h, ...rest) + tile(112 - x - w, y, w, h, ...rest);
  const cap = (x: number, y: number, w: number, h: number, radius = 8) => tile(x, y, w, h, radius, ink);
  const locks = (x: number, y: number, w: number, h: number, radius = 8) => pair(x, y, w, h, radius, ink);
  const back: Partial<Record<GridRecipe["hair"], string>> = {
    Flow: cap(16, 12, 80, 84, 20) + locks(12, 56, 16, 36),
    Cascade: cap(16, 12, 80, 84, 20) + locks(12, 28, 20, 24) + locks(8, 48, 24, 28) + locks(12, 72, 24, 24),
    Bob: cap(20, 12, 72, 72, 16),
    Knot: cap(40, 4, 32, 20, 10),
    Tied: cap(16, 40, 24, 52, 12)
  };
  const crown = {
    Bare: "",
    Buzz: cap(28, 16, 56, 12, 6),
    Crop: cap(24, 12, 64, 20) + locks(24, 20, 8, 28, 4),
    Round: cap(20, 12, 72, 24, 12) + locks(20, 24, 12, 24, 6),
    Part: cap(48, 14, 16, 10, 4) + locks(24, 12, 32, 20, 10) + locks(24, 24, 12, 20, 6),
    Flow: cap(48, 14, 16, 10, 4) + locks(20, 12, 36, 20, 10) + locks(20, 24, 12, 20, 6),
    Bob: cap(20, 12, 72, 20) + cap(20, 20, 32, 16) + locks(20, 20, 12, 24, 4),
    Cascade: cap(20, 12, 32, 24) + cap(44, 8, 28, 20) + cap(68, 16, 24, 20),
    Coils: cap(16, 16, 80, 16) + locks(20, 12, 24, 24) + cap(44, 8, 24, 24) + locks(12, 28, 20, 20),
    Curls: cap(24, 16, 64, 16) + locks(28, 12, 16, 16) + cap(48, 8, 16, 16) + locks(24, 24, 12, 16, 6),
    Sweep: cap(24, 16, 28, 20) + cap(36, 8, 52, 20) + cap(76, 20, 12, 24, 6),
    Flick: cap(24, 20, 64, 12, 4) + cap(24, 12, 16, 16, 4) + cap(44, 8, 20, 20, 4) + cap(68, 12, 20, 16, 4),
    Quiff: cap(24, 16, 56, 12, 6) + cap(32, 8, 60, 24, 12) + cap(24, 20, 12, 24, 4),
    Wave: cap(24, 16, 32, 20) + cap(40, 12, 36, 20) + cap(64, 8, 28, 20),
    Knot: cap(24, 14, 64, 14, 6) + locks(24, 20, 12, 16, 6),
    Tied: cap(20, 16, 68, 12, 6) + cap(20, 20, 20, 24)
  };
  const [width, height, radius] = {
    Oval: [56, 66, 20], Broad: [60, 64, 12], Soft: [60, 64, 24],
    Long: [52, 68, 16], Taper: [52, 66, 20]
  }[r.face];
  const bold = r.presentation === "Masculine", soft = r.presentation === "Feminine";
  const left = (112 - width) / 2;
  const jaw = radius + (soft ? 4 : bold ? -4 : 0);
  const framed = r.glasses !== "None", sunglasses = r.glasses === "Shades";
  const lensRadius = r.glasses === "Round" ? 10 : 5;
  const lens = pair(28, 43, 24, 18, lensRadius, black)
    + pair(32, 47, 16, 10, lensRadius - 2, sunglasses ? "#31404d" : "#fff8ed", sunglasses ? 1 : .95)
    + tile(48, 48, 16, 4, 1, black) + pair(24, 48, 8, 4, 1, black);
  const nose = { Bent: [8, 12], Small: [8, 8], Wide: [12, 8], Long: [8, 16] }[r.nose];
  // Keep the jaw readable where loose hair and facial hair touch.
  const whiskers = back[r.hair] && r.ink === "Black" ? "#393036" : ink;
  const beard = {
    None: "",
    Stubble: tile(left + 2, 64, width - 4, height - 48, 10, ink, .32),
    Moustache: locks(40, 64, 16, 6, 3),
    Goatee: cap(40, 64, 32, 24) + tile(44, 68, 24, 10, 5, skin),
    Beard: tile(left, 64, width, 24, 12, whiskers) + pair(left, 58, 8, 20, 4, whiskers) + tile(42, 68, 28, 12, 6, skin),
    Full: tile(24, 64, 64, 32, 12, whiskers) + pair(24, 56, 8, 28, 4, whiskers) + tile(40, 68, 32, 12, 6, skin)
  };
  const y = ["Beard", "Full", "Goatee", "Moustache"].includes(r.beard) ? 0 : -3;
  const mouth = {
    Calm: tile(50, 72 + y, 12, 3, 1, black),
    Grin: tile(46, 70 + y, 20, 6, 3, "#fff9eb"),
    Smile: tile(48, 73 + y, 16, 3, 1, black) + pair(46, 70 + y, 4, 5, 2, black)
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
<title>Grid portrait</title>
${tile(0, 0, 112, 112, 12, avatarColours.ground[r.ground])}
${back[r.hair] ?? ""}
${r.shirt === "Hood" ? tile(20, 84, 72, 20, 10, cloth) : ""}
${tile(16, 92, 80, 20, 8, cloth)}
${tile(16, 100, 80, 12, 0, cloth)}
${tile(44, 76, 24, 24, 6, skin)}
${tile(44, 76, 24, 16, 4, shade, .45)}
${r.shirt === "Collar" ? pair(36, 90, 18, 12, 3, "#fff8eb") : ""}
${r.shirt === "Hood" ? pair(38, 96, 4, 12, 2, black, .7) : ""}
${pair(left - 8, 48, 16, 16, 6, skin)}
${pair(left - 4, 52, 8, 6, 3, shade, .45)}
${tile(left, 16, width, height, jaw, skin)}
${r.face === "Taper" ? tile(26, 24, 60, 32, 12, skin) : ""}
${crown[r.hair]}
${pair(34, 37, 14, bold ? 6 : soft ? 2 : 4, 2, ink)}
${framed ? lens : ""}
${sunglasses ? pair(36, 48, 6, 3, 1, "#bfdce2") : pair(38, 48, 5, 8, 2, black)}
${tile((112 - nose[0]) / 2, 64 - nose[1], nose[0], nose[1], 3, shade, .5)}
${beard[r.beard]}
${mouth[r.mouth]}
</svg>`;
}
