import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Clock01Icon, FavouriteIcon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_LABELS } from "@/constants/arbitrage.constant";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { formatAmount, formatPercent } from "@/utils/money.util";

function hasKnownFee(feeMicros: bigint | null): feeMicros is bigint {
  return Boolean(feeMicros) || feeMicros === 0n;
}
import type { RouteEvaluation, RouteStep } from "@/types/arbitrage.types";

export function PageHeading({ title, description, badge }: { title: string; description: string; badge?: string }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="font-heading text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground sm:text-base">{description}</p>
      </div>
      <Badge variant="neutral">{badge ?? "Modo demostración"}</Badge>
    </header>
  );
}

export function SectionCard({ title, description, action, children, className = "" }: { title: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <CardTitle className="font-heading text-lg font-semibold">{title}</CardTitle>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className="pt-5">{children}</CardContent>
    </Card>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="rounded-card border border-dashed border-border bg-card px-5 py-10 text-center"><h2 className="font-semibold">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>{action ? <div className="mt-5">{action}</div> : null}</div>;
}

export function LoadingState({ label = "Cargando el catálogo de demostración…" }: { label?: string }) {
  return <div role="status" className="rounded-card border border-border bg-card p-5 text-sm text-muted-foreground">{label}<div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="h-20 animate-pulse rounded-control bg-muted" /><div className="h-20 animate-pulse rounded-control bg-muted" /><div className="h-20 animate-pulse rounded-control bg-muted" /></div></div>;
}

export function RouteStatusBadge({ evaluation }: { evaluation: RouteEvaluation }) {
  const isIncomplete = evaluation.completeness === "incomplete";
  let label = "Datos completos";
  let badgeVariant: "warning" | "positive" = "positive";
  if (isIncomplete) {
    label = "Cálculo incompleto";
    badgeVariant = "warning";
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge variant={badgeVariant}>{label}</Badge>
      {evaluation.freshness === "delayed" ? <Badge variant="warning">Cotización demorada</Badge> : null}
      {!isIncomplete && evaluation.verification === "pending" ? <Badge variant="neutral">Requiere verificación</Badge> : null}
    </div>
  );
}

export function FavoriteButton({ routeId }: { routeId: string }) {
  const { isFavorite, addFavorite, removeFavorite } = useArbitrageSession();
  const favorite = isFavorite(routeId);
  const toggleFavorite = () => {
    if (favorite) {
      removeFavorite(routeId);
      return;
    }
    addFavorite(routeId);
  };
  return <Button variant="outline" size="icon" aria-label={favorite ? "Quitar de favoritos" : "Guardar en favoritos"} aria-pressed={favorite} onClick={toggleFavorite}><HugeiconsIcon icon={FavouriteIcon} strokeWidth={1.8} className={favorite ? "fill-primary text-primary" : undefined} /></Button>;
}

export function RouteLinkButton({ routeId, label = "Ver detalle" }: { routeId: string; label?: string }) {
  return <Button variant="outline" size="sm" asChild><Link href={`/rutas/${routeId}`}>{label}<HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.8} /></Link></Button>;
}

export function RouteGain({ evaluation, compact = false }: { evaluation: RouteEvaluation; compact?: boolean }) {
  if (evaluation.completeness === "incomplete") {
    return <span className="text-sm text-muted-foreground">Sin resultado · costo desconocido</span>;
  }
  const isPositive = evaluation.gainMicros > 0n;
  let colorClass = "";
  if (isPositive) {
    colorClass = "text-success";
  }
  if (evaluation.gainMicros < 0n) {
    colorClass = "text-destructive";
  }
  let prefix = "";
  if (isPositive) {
    prefix = "+";
  }
  let yieldText = ` (${prefix}${formatPercent(evaluation.gainBasisPoints)})`;
  if (compact) {
    yieldText = "";
  }
  return <span className={`tabular-nums font-semibold ${colorClass}`}>{prefix}{formatAmount(evaluation.gainMicros, "ARS")}{yieldText}</span>;
}

export function RouteIdentity({ evaluation }: { evaluation: RouteEvaluation }) {
  const platformIds = new Set<string>();
  const labels: string[] = [];
  for (const step of evaluation.route.steps) {
    if (step.kind === "buy" || step.kind === "sell") {
      platformIds.add(step.platformId);
    }
    if (step.kind === "transfer") {
      platformIds.add(step.fromPlatformId);
      platformIds.add(step.toPlatformId);
    }
  }
  for (const platformId of platformIds) {
    labels.push(PLATFORM_LABELS[platformId] ?? platformId);
  }
  return <div className="min-w-0"><p className="font-semibold text-foreground">{evaluation.route.name}</p><p className="mt-1 text-xs text-muted-foreground">{labels.join(" → ")} · {evaluation.route.asset}</p></div>;
}

export function RouteSummaryCard({ evaluation, selected = false, onToggleSelection }: { evaluation: RouteEvaluation; selected?: boolean; onToggleSelection?: (routeId: string) => void }) {
  return (
    <article className="space-y-4 rounded-card border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3"><RouteIdentity evaluation={evaluation} /><FavoriteButton routeId={evaluation.route.id} /></div>
      <div className="flex flex-wrap items-center gap-2"><RouteStatusBadge evaluation={evaluation} /><span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><HugeiconsIcon icon={Clock01Icon} strokeWidth={1.8} className="size-4" />~{evaluation.route.durationMinutes} min</span></div>
      <div className="grid grid-cols-2 gap-3 border-y border-border py-3 text-sm">
        <div><p className="text-xs text-muted-foreground">Capital final</p><p className="mt-1 tabular-nums font-medium">{evaluation.completeness === "complete" ? formatAmount(evaluation.capitalFinalMicros, "ARS") : "No disponible"}</p></div>
        <div><p className="text-xs text-muted-foreground">Ganancia neta</p><p className="mt-1"><RouteGain evaluation={evaluation} /></p></div>
      </div>
      <div className="flex items-center justify-between gap-2">
        {onToggleSelection ? <Button variant={selected ? "secondary" : "outline"} size="sm" aria-pressed={selected} onClick={() => onToggleSelection(evaluation.route.id)}>{selected ? "Seleccionada" : "Comparar"}</Button> : <span />}
        <RouteLinkButton routeId={evaluation.route.id} />
      </div>
    </article>
  );
}

export function getStepDescription(step: RouteStep): string {
  if (step.kind === "transfer") {
    if (!hasKnownFee(step.fixedFeeMicros)) {
      return `Red ${step.network} · retiro por confirmar`;
    }
    return `Retiro fijo de ${formatAmount(step.fixedFeeMicros, step.asset)} · red ${step.network}`;
  }
  if (step.kind === "buy") {
    return `Precio: ${formatAmount(step.priceMicros, step.from)} / ${step.to} · comisión ${step.feeIncluded ? "incluida" : `${step.feeBasisPoints / 100} %`}`;
  }
  return `Precio: ${formatAmount(step.priceMicros, step.to)} / ${step.from} · comisión ${step.feeIncluded ? "incluida" : `${step.feeBasisPoints / 100} %`}`;
}
