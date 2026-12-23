import type { ReactNode } from "react";
import d from "./daily.module.css";

// Render only the small formatting vocabulary used by search. Model output can
// link to an approved source by number, never to a model-supplied URL.
export function Answer({
  text,
  titles,
  visit,
}: {
  text: string;
  titles: string[];
  visit: (index: number) => void;
}) {
  function citations(value: string) {
    return value.split(/(\[\d+\])/g).map((part, i) => {
      if (i % 2 === 0) return part;
      const number = Number(part.slice(1, -1));
      const title = titles[number - 1];
      return title ? (
        <button
          type="button"
          className={d.citation}
          key={i}
          aria-label={"Open source " + number + ", " + title}
          title={title}
          onClick={() => visit(number - 1)}
        >
          {number}
        </button>
      ) : (
        part
      );
    });
  }
  function inline(value: string) {
    return value
      .split(/(\*\*[^*\n]+\*\*)/g)
      .map((part, i) =>
        i % 2 ? <strong key={i}>{citations(part.slice(2, -2))}</strong> : citations(part),
      );
  }
  const blocks: ReactNode[] = [];
  const lines = text.trim().split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const heading = line.match(/^#{1,6}\s+(.+)/);
    if (heading) {
      blocks.push(<h4 key={i}>{inline(heading[1])}</h4>);
      continue;
    }
    const numbered = /^\d+[.)]\s+/;
    const bullet = /^[-*•+]\s+/;
    if (numbered.test(line) || bullet.test(line)) {
      const List = numbered.test(line) ? "ol" : "ul";
      const marker = List === "ol" ? numbered : bullet;
      const items = [];
      while (true) {
        items.push(<li key={i}>{inline(lines[i].trim().replace(marker, ""))}</li>);
        if (i + 1 >= lines.length || !marker.test(lines[i + 1].trim())) break;
        i++;
      }
      blocks.push(<List key={i}>{items}</List>);
    } else {
      blocks.push(<p key={i}>{inline(line)}</p>);
    }
  }
  return <div className={d.answer}>{blocks}</div>;
}
