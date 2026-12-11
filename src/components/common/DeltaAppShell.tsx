"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { DashboardSquare01Icon, Money01Icon, Route01Icon, Calculator01Icon, FavouriteIcon, Settings01Icon, RefreshIcon, Menu01Icon } from "@hugeicons/core-free-icons";
import { NAVIGATION } from "@/constants/arbitrage.constant";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";

type NavigationIcon = "dashboard" | "currency" | "route" | "calculator" | "star" | "settings";

const mobileNavigationPaths = ["/", "/cotizaciones", "/rutas"];

function isNavigationItemActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavigationGlyph({ name }: { name: NavigationIcon }) {
  if (name === "dashboard") return <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={1.8} className="size-5 shrink-0" />;
  if (name === "currency") return <HugeiconsIcon icon={Money01Icon} strokeWidth={1.8} className="size-5 shrink-0" />;
  if (name === "route") return <HugeiconsIcon icon={Route01Icon} strokeWidth={1.8} className="size-5 shrink-0" />;
  if (name === "calculator") return <HugeiconsIcon icon={Calculator01Icon} strokeWidth={1.8} className="size-5 shrink-0" />;
  if (name === "star") return <HugeiconsIcon icon={FavouriteIcon} strokeWidth={1.8} className="size-5 shrink-0" />;
  return <HugeiconsIcon icon={Settings01Icon} strokeWidth={1.8} className="size-5 shrink-0" />;
}

function NavigationLink({ href, label, icon, active, onNavigate }: { href: string; label: string; icon: NavigationIcon; active: boolean; onNavigate?: () => void }) {
  return (
    <Link href={href} onNavigate={onNavigate} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors ${active ? "bg-accent text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
      <NavigationGlyph name={icon} />
      <span>{label}</span>
    </Link>
  );
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3 px-2 py-2">
      <Image src="/brand/delta-labs-logo.png" alt="Delta Labs" width={42} height={42} priority className="size-10 shrink-0 rounded-control object-contain" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">Delta Arbitrage</p>
        <p className="text-xs text-muted-foreground">Delta Labs</p>
      </div>
    </div>
  );
}

function PageLabel({ pathname }: { pathname: string }) {
  const exactItem = NAVIGATION.find((item) => item.href === pathname || (item.href !== "/" && pathname.startsWith(`${item.href}/`)));
  if (pathname.startsWith("/rutas/")) {
    return "Detalle de ruta";
  }
  return exactItem?.label ?? "Resumen";
}

export function DeltaAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const { snapshot, refresh, refreshing } = useArbitrageSession();
  const primaryNavigation = NAVIGATION.filter((item) => mobileNavigationPaths.includes(item.href));
  const moreNavigation = NAVIGATION.filter((item) => !mobileNavigationPaths.includes(item.href));
  let receivedLabel = "Recibiendo catálogo";
  if (snapshot) {
    receivedLabel = new Date(snapshot.receivedAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-border bg-card p-4 lg:flex">
        <div>
          <BrandMark />
          <nav aria-label="Navegación principal" className="mt-7 space-y-1">
            {NAVIGATION.map((item) => <NavigationLink key={item.href} {...item} active={isNavigationItemActive(pathname, item.href)} />)}
          </nav>
        </div>
        <div className="rounded-card border border-border bg-muted p-3">
          <p className="text-xs font-semibold text-muted-foreground">ENTORNO</p>
          <p className="mt-1 text-sm font-medium">Modo demostración</p>
          <p className="mt-1 text-xs text-muted-foreground">Proveedor simulado · ARS / USD</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-2 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3 lg:pl-0">
            <div className="lg:hidden"><BrandMark /></div>
            <div className="hidden min-w-0 items-center gap-3 lg:flex">
              <p className="font-semibold">{PageLabel({ pathname })}</p>
              <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">Argentina · ARS / USD</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden text-right text-xs text-muted-foreground sm:block"><span className="block font-medium text-foreground">Proveedor simulado</span><span>{receivedLabel}</span></span>
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing} aria-label="Actualizar snapshot de demostración">
              <HugeiconsIcon icon={RefreshIcon} strokeWidth={1.8} className={refreshing ? "animate-spin" : undefined} />
              <span className="hidden sm:inline">{refreshing ? "Actualizando" : "Actualizar"}</span>
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:pb-8">{children}</main>
      </div>
      <nav aria-label="Navegación móvil" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden">
        {primaryNavigation.map((item) => {
          const active = isNavigationItemActive(pathname, item.href);
          return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-control text-[11px] ${active ? "font-semibold text-primary" : "text-muted-foreground"}`}><NavigationGlyph name={item.icon} /><span>{item.label}</span></Link>;
        })}
        <Button variant="ghost" className="h-auto min-h-11 flex-col gap-1 px-1 py-1 text-[11px] font-normal" aria-expanded={moreMenuOpen} onClick={() => setMoreMenuOpen(true)}>
          <HugeiconsIcon icon={Menu01Icon} strokeWidth={1.8} className="size-5" />
          <span>Más</span>
        </Button>
      </nav>
      <Sheet open={moreMenuOpen} onOpenChange={setMoreMenuOpen}>
        <SheetContent side="bottom" className="pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>Más secciones</SheetTitle>
            <SheetDescription>Simulá escenarios y administrá tus preferencias locales.</SheetDescription>
          </SheetHeader>
          <nav aria-label="Más secciones" className="space-y-1">
            {moreNavigation.map((item) => <NavigationLink key={item.href} {...item} active={isNavigationItemActive(pathname, item.href)} onNavigate={() => setMoreMenuOpen(false)} />)}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
