import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-[var(--font-weight-label)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_.wb-icon]:pointer-events-none [&_.wb-icon]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[var(--primary-hover,var(--primary))] active:bg-[var(--primary-pressed,var(--primary))]",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-[var(--destructive-hover,var(--destructive))] active:bg-[var(--destructive-pressed,var(--destructive))]",
        outline:
          "border border-input bg-background hover:bg-[var(--bg-control-hover)] active:bg-[var(--bg-control-pressed)]",
        secondary:
          "bg-[var(--bg-control,var(--secondary))] text-secondary-foreground hover:bg-[var(--bg-control-hover,var(--secondary))] active:bg-[var(--bg-control-pressed,var(--secondary))]",
        ghost: "hover:bg-[var(--bg-control-hover)] active:bg-[var(--bg-control-pressed)]",
        link: "text-[var(--text-brand-strong,var(--primary))] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      data-slot="button"
      data-size={size ?? "default"}
      {...props}
    />
  );
}

export { Button, buttonVariants };
