import { cva } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "default" | "neutral" | "positive" | "warning" | "negative";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-none", {
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground",
      neutral: "bg-muted text-muted-foreground",
      positive: "bg-success-soft text-success",
      warning: "bg-warning-soft text-warning",
      negative: "bg-destructive/10 text-destructive",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "default", className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
