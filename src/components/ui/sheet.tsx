"use client";

import type { ReactNode } from "react";
import { Dialog as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

export interface SheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function Sheet(props: SheetProps) {
  return <Primitive.Root {...props} />;
}

export function SheetContent({ side = "right", children, className }: { side?: "left" | "right" | "bottom"; children: ReactNode; className?: string }) {
  const sideClasses = {
    left: "inset-y-0 left-0 h-full w-[min(88vw,22rem)] border-r",
    right: "inset-y-0 right-0 h-full w-[min(88vw,22rem)] border-l",
    bottom: "inset-x-0 bottom-0 max-h-[85dvh] w-full border-t rounded-t-card",
  };
  return <Primitive.Portal><Primitive.Overlay className="fixed inset-0 z-50 bg-foreground/35" /><Primitive.Content className={cn("fixed z-50 overflow-y-auto border-border bg-card p-5 shadow-floating outline-none", sideClasses[side], className)}>{children}</Primitive.Content></Primitive.Portal>;
}

export function SheetHeader({ children }: { children: ReactNode }) {
  return <div className="mb-5 space-y-2">{children}</div>;
}

export function SheetTitle({ children }: { children: ReactNode }) {
  return <Primitive.Title className="font-heading text-lg font-semibold">{children}</Primitive.Title>;
}

export function SheetDescription({ children }: { children: ReactNode }) {
  return <Primitive.Description className="text-sm text-muted-foreground">{children}</Primitive.Description>;
}
