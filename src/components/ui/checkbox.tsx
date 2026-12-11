"use client";

import { Checkbox as Primitive } from "radix-ui";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

export interface CheckboxProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  id?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

export function Checkbox({ className, ...props }: CheckboxProps & { className?: string }) {
  return <Primitive.Root className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-control border border-input bg-card text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:border-primary data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-50", className)} {...props}><Primitive.Indicator><HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className="size-4" /></Primitive.Indicator></Primitive.Root>;
}
