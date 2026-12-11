"use client";

import type { ReactNode } from "react";
import { AlertDialog as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

interface AlertDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function AlertDialog(props: AlertDialogProps) {
  return <Primitive.Root {...props} />;
}

export function AlertDialogContent({ className, children }: { className?: string; children: ReactNode }) {
  return <Primitive.Portal><Primitive.Overlay className="fixed inset-0 z-50 bg-foreground/35" /><Primitive.Content className={cn("fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-5 rounded-card border border-border bg-card p-6 shadow-floating", className)}>{children}</Primitive.Content></Primitive.Portal>;
}

export function AlertDialogHeader({ children }: { children: ReactNode }) {
  return <div className="space-y-2">{children}</div>;
}

export function AlertDialogTitle({ children }: { children: ReactNode }) {
  return <Primitive.Title className="font-heading text-lg font-semibold">{children}</Primitive.Title>;
}

export function AlertDialogDescription({ children }: { children: ReactNode }) {
  return <Primitive.Description className="text-sm text-muted-foreground">{children}</Primitive.Description>;
}

export function AlertDialogFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>;
}

export function AlertDialogCancel({ children, asChild = false }: { children: ReactNode; asChild?: boolean }) {
  return <Primitive.Cancel asChild={asChild}>{children}</Primitive.Cancel>;
}

export function AlertDialogAction({ children, asChild = false }: { children: ReactNode; asChild?: boolean }) {
  return <Primitive.Action asChild={asChild}>{children}</Primitive.Action>;
}
