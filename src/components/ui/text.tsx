import * as React from "react";
import { cn } from "@/lib/utils";
import type { TypeSize } from "@/lib/design-system";

export type TextTone = "primary" | "secondary" | "accent" | "on-action";
export type TextVariant = "display" | "heading" | "body" | "label" | "caption" | "code";

export function Text({ as = "span", tone, variant = "body", role, size, weight, leading, className, style, ...props }: React.ComponentPropsWithoutRef<"span"> & {
  as?: "span" | "p" | "h1" | "h2" | "h3" | "strong" | "small" | "code" | "output";
  tone?: TextTone;
  variant?: TextVariant;
  role?: "title" | "text";
  size?: TypeSize;
  weight?: "light" | "regular" | "semibold" | "bold";
  leading?: "tight" | "normal" | "relaxed";
}) {
  const resolvedRole = role ?? (variant === "heading" || variant === "display" ? "title" : "text");
  const resolvedSize = size ?? ({ display: "2xl", heading: "xl", body: "md", label: "sm", caption: "xs", code: "sm" } as const)[variant];
  const recipe = `${resolvedRole}-${resolvedSize}`;
  const fallbackSize = { xs: "0.75rem", sm: "0.875rem", md: "1rem", lg: "1.25rem", xl: "1.5rem", "2xl": "2rem" }[resolvedSize];
  return React.createElement(as, { ...props, className: cn("wb-text", className), "data-tone": tone, "data-variant": variant, "data-type-role": resolvedRole, "data-type-size": resolvedSize,
    style: {
      fontFamily: variant === "code" ? "var(--font-mono)" : `var(--${recipe}-family, var(--font-${resolvedRole === "title" ? "serif" : "sans"}))`,
      "--wb-type-desktop": `var(--${recipe}-size, ${fallbackSize})`,
      "--wb-type-tablet": `var(--${recipe}-size-tablet, var(--${recipe}-size, ${fallbackSize}))`,
      "--wb-type-mobile": `var(--${recipe}-size-mobile, var(--${recipe}-size, ${fallbackSize}))`,
      fontSize: "var(--wb-current-type-size, var(--wb-type-desktop))",
      fontWeight: weight ? `var(--type-weight-${weight})` : variant === "label" || variant === "caption" ? "var(--font-weight-label)" : `var(--${recipe}-weight, var(--font-weight-${resolvedRole === "title" ? "heading" : "body"}))`,
      lineHeight: leading ? `var(--type-leading-${leading})` : `var(--${recipe}-line-height, ${resolvedRole === "title" ? 1.2 : 1.55})`,
      letterSpacing: `var(--${recipe}-letter-spacing, 0em)`,
      color: tone ? `var(--text-${tone})` : `var(--${recipe}-color, var(--text-primary))`,
      ...style,
    } });
}
