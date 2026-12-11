import type { ReactNode } from "react";
import { DeltaAppShell } from "@/components/common/DeltaAppShell";
import { ArbitrageSessionProvider } from "@/hooks/use-arbitrage-session";
import { Toaster } from "@/components/ui/sonner";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ArbitrageSessionProvider>
      <DeltaAppShell>{children}</DeltaAppShell>
      <Toaster />
    </ArbitrageSessionProvider>
  );
}
