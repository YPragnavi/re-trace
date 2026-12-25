import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
const styles = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium disabled:opacity-50",
  {
    variants: { variant: { default: "primary", outline: "outlineBtn" } },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  variant,
  asChild,
  className,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof styles> & { asChild?: boolean }) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={styles({ variant, className })} {...props} />;
}
