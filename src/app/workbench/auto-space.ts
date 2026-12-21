import type { Entry } from "./store";

type Embed = (text: string) => Promise<Float32Array>;
const anchors = [
  [
    "Team sprint planning, customer feedback and product release for our company.",
    "Review the video editor timeline, screen recording and tutorial exports with the product team.",
    "Hiring candidates, recruiting interviews and team onboarding.",
  ],
  [
    "My private journal, family, exercise, travel, hobbies and errands.",
    "Writing for my website and building personal side projects.",
    "Design inspiration, books, music and ideas to explore in my free time.",
  ],
];

function samples(items: Entry[], work: boolean) {
  return items
    .filter(
      (e) =>
        !e.meta?.draft &&
        !e.meta?.replyTo &&
        !e.meta?.autoSpace &&
        !!e.meta?.work === work &&
        e.body.trim().split(/\s+/).length >= 4,
    )
    .sort((a, b) => b.updated.localeCompare(a.updated))
    .slice(0, 4)
    .map((e) => e.body.slice(0, 500));
}

function similarity(a: Float32Array, b: Float32Array) {
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}

export async function classifyCapture(
  text: string,
  items: Entry[],
  embed: Embed,
  timeout = 1200,
) {
  // Explicit names also work in URLs and filenames. Never fetch shared links.
  const input = text.replace(/[_-]/g, " ").trim();
  if (/\b(clueso|talent desk)\b/i.test(input)) return true;
  if (/\b(workbench|ajinqya\.com)\b/i.test(input)) return false;
  const fallback =
    /\b(our team|our customers?|client feedback|sprint planning|standup|hiring pipeline|candidate interview|customer demo|sales call|product team)\b|\b(slack\.com|linear\.app|atlassian\.net)\b/i.test(
      input,
    );
  const content = input.replace(/https?:\/\/\S+/gi, " ").trim();
  if (!content || fallback) return fallback;

  const deadline = performance.now() + timeout;
  async function compare() {
    const vector = await embed(content.slice(0, 800));
    const scores = [0, 0];
    for (const group of [0, 1]) {
      const examples = [...anchors[group], ...samples(items, group === 0)];
      for (const example of examples) {
        if (performance.now() >= deadline) return fallback;
        scores[group] = Math.max(
          scores[group],
          similarity(vector, await embed(example)),
        );
      }
    }
    return scores[0] >= 0.32 && scores[0] > scores[1] + 0.045;
  }

  // A slow first model download must never block sending.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      compare(),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(fallback), timeout);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export async function localEmbedding(text: string) {
  const { embed } = await import("./embedding");
  return embed(text);
}
