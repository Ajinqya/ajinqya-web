import Link from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Navbar({ children, actions, label = "Primary navigation", className }: {
  children: React.ReactNode;
  actions: React.ReactNode;
  label?: string;
  className?: string;
}) {
  return <header className={cn("wb-navbar", className)}>
    <Link href="/" className="wb-nav-brand" aria-label="Ajinqya home">
      <span className="wb-nav-mark" aria-hidden="true">A</span><span>Ajinqya</span>
    </Link>
    <nav className="wb-nav-links" aria-label={label}>{children}</nav>
    <div className="wb-nav-actions">{actions}</div>
  </header>;
}
