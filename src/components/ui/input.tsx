import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input {...props} data-slot="input" className={cn("w-full rounded-md border border-input bg-background px-3 py-2 font-sans text-sm font-[var(--font-weight-body)] text-foreground placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50", className)} />;
}
