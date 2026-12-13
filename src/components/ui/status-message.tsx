import type { Sentiment } from "@/lib/color-foundations";
import { Icon } from "@/components/ui/icon";

export function StatusMessage({ sentiment, children }: { sentiment: Sentiment; children: React.ReactNode }) {
  return <div className="wb-status-message" role="status" data-sentiment={sentiment} style={{
    background: sentiment === "neutral" ? "var(--muted)" : `var(--bg-${sentiment}-weakest)`,
    color: sentiment === "neutral" ? "var(--foreground)" : `var(--text-${sentiment}-strong)`,
    borderColor: sentiment === "neutral" ? "var(--rule)" : `var(--border-${sentiment}-weak)`,
  }}>{(sentiment === "positive" || sentiment === "negative") && <Icon name={sentiment === "positive" ? "check" : "close"} style={{ color: `var(--icon-${sentiment}-strong)` }} />}<span>{children}</span></div>;
}
