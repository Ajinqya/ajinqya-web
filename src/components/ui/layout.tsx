import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export function Stack({ gap = 4, className, style, ...props }: React.ComponentPropsWithoutRef<"div"> & { gap?: number }) {
  return <div {...props} className={cn("wb-stack", className)} style={{ ...style, "--stack-gap": `${gap}` } as React.CSSProperties} />;
}

export function Container({ asChild = false, className, ...props }: React.ComponentPropsWithoutRef<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return <Comp {...props} className={cn("wb-container", className)} />;
}
