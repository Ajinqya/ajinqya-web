import type { CSSProperties } from "react";
import { webMotion } from "@/lib/workbench-foundations";
import type { Metadata } from "next";
import localFont from "next/font/local";

import { FocusBody } from "@/components/pointer-focus";
import { ThemeProvider } from "@/components/theme-provider";
import { brandCss, starterPalettes } from "@/lib/brand";
import { starterSystem, systemCss } from "@/lib/design-system";

import "./globals.css";
import "./workbench.css";

const aileron = localFont({
  src: [
    { path: "../../public/fonts/aileron/Aileron-Thin.otf", weight: "200", style: "normal" },
    { path: "../../public/fonts/aileron/Aileron-Light.otf", weight: "300", style: "normal" },
    { path: "../../public/fonts/aileron/Aileron-LightItalic.otf", weight: "300", style: "italic" },
    { path: "../../public/fonts/aileron/Aileron-Regular.otf", weight: "400", style: "normal" },
    { path: "../../public/fonts/aileron/Aileron-Italic.otf", weight: "400", style: "italic" },
    { path: "../../public/fonts/aileron/Aileron-SemiBold.otf", weight: "600", style: "normal" },
    { path: "../../public/fonts/aileron/Aileron-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-aileron",
  display: "swap",
  preload: false,
});

const aspekta = localFont({
  src: "../../public/fonts/aspekta/AspektaVF.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-aspekta",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  description:
    "A living archive of Ajinkya’s work, software, writing, music, experiments, and references.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={webMotion as CSSProperties} className={`${aspekta.variable} ${aileron.variable}`} suppressHydrationWarning>
      <head><style>{brandCss() + systemCss(starterSystem, starterPalettes)}</style></head>
      <FocusBody>
        <ThemeProvider>{children}</ThemeProvider>
      </FocusBody>
    </html>
  );
}
