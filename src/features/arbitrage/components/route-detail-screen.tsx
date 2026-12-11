"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Calculator01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, FavoriteButton, PageHeading, RouteGain, RouteStatusBadge, getStepDescription } from "@/components/common/ArbitrageComponents";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { PLATFORM_LABELS } from "@/constants/arbitrage.constant";
import { formatAmount, formatAssetAmount, formatPercent } from "@/utils/money.util";

export function RouteDetailScreen({ routeId }: { routeId: string }) {
  const { snapshot, evaluations, refreshing, appliedCriteria } = useArbitrageSession();
  const evaluation = evaluations.find((candidate) => candidate.route.id === routeId);
  if (!snapshot) {
    return <div className="space-y-5"><Button variant="outline" asChild><Link href="/rutas"><HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={1.8} />Volver a rutas</Link></Button><Card><CardContent className="p-5 text-sm text-muted-foreground">{refreshing ? "Cargando el detalle de la ruta…" : "El catálogo no está disponible."}</CardContent></Card></div>;
  }
  if (!evaluation) {
    return <div className="space-y-5"><Button variant="outline" asChild><Link href="/rutas"><HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={1.8} />Volver a rutas</Link></Button><EmptyState title="No encontramos esa ruta" description="El identificador no corresponde a un recorrido del catálogo demo." action={<Button asChild><Link href="/rutas">Explorar rutas</Link></Button>} /></div>;
  }
  const snapshotTimestamp = new Date(snapshot.receivedAt).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <Button variant="outline" size="sm" asChild><Link href="/rutas"><HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={1.8} />Volver a rutas</Link></Button>
      <PageHeading title={evaluation.route.name} description={evaluation.route.note} badge="Detalle de ruta demo" />
      <p className="mb-4 text-xs text-muted-foreground">Snapshot recibido {snapshotTimestamp}. La vigencia de cada cotización conserva su estado de origen.</p>
      <div className="mb-5 flex flex-wrap items-center gap-2"><RouteStatusBadge evaluation={evaluation} /><Badge variant="neutral">{evaluation.route.p2p ? "P2P" : "Mercado simulado"}</Badge><Badge variant="neutral">{evaluation.route.paymentMethods.join(" · ")}</Badge><FavoriteButton routeId={routeId} /></div>
      {evaluation.completeness === "incomplete" ? <EmptyState title="No se puede calcular el resultado completo" description={evaluation.reason} /> : (
        <>
          <section aria-label="Pasos de la ruta" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {evaluation.stepResults.map((step, stepIndex) => {
              const routeStep = evaluation.route.steps[stepIndex];
              const platformNames = step.platform.split(" → ").map((platformId) => PLATFORM_LABELS[platformId] ?? platformId).join(" → ");
              return <Card key={`${routeId}-${stepIndex}`}><CardHeader><div className="flex items-center justify-between"><Badge>Paso {stepIndex + 1}</Badge><span className="text-right text-xs text-muted-foreground">{platformNames}</span></div><CardTitle className="font-heading text-base">{step.title}</CardTitle></CardHeader><CardContent className="space-y-3"><p className="tabular-nums text-sm font-medium">{formatAssetAmount(step.inputMicros, step.inputCurrency)} → {formatAssetAmount(step.outputMicros, step.outputCurrency)}</p><p className="border-t border-border pt-3 text-xs leading-5 text-muted-foreground">{getStepDescription(routeStep)}</p>{step.feeMicros ? <p className="text-xs text-muted-foreground">Cargo aplicado: {formatAssetAmount(step.feeMicros, step.outputCurrency)}</p> : null}</CardContent></Card>;
            })}
          </section>
          <Card className="mt-5"><CardHeader><CardTitle className="font-heading">Resultado de la ruta</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Metric label="Capital inicial" value={formatAmount(evaluation.capitalInitialMicros, "ARS")} /><Metric label="Capital final estimado" value={formatAmount(evaluation.capitalFinalMicros, "ARS")} /><Metric label="Ganancia neta" value={<RouteGain evaluation={evaluation} />} /><Metric label="Rendimiento" value={formatPercent(evaluation.gainBasisPoints)} /><Metric label="Costos equivalentes" value={`${formatAmount(evaluation.equivalentCostsMicros, "ARS")} · diferencia final contrafáctica`} /><Metric label="Tiempo estimado" value={`~${evaluation.route.durationMinutes} min`} /></CardContent></Card>
          {evaluation.pendingConditions.length > 0 ? <Card className="mt-5 border-warning/40 bg-warning-soft"><CardContent className="flex gap-3 p-4"><HugeiconsIcon icon={Shield01Icon} strokeWidth={1.8} className="size-5 shrink-0 text-warning" /><div><p className="font-semibold text-warning">Condiciones pendientes de verificar</p><p className="mt-1 text-sm text-warning">{evaluation.pendingConditions.join(" ")}</p></div></CardContent></Card> : null}
          <p className="mt-4 text-xs text-muted-foreground">Cotizaciones recibidas en el snapshot demo. El cargo equivalente en ARS es la diferencia entre el resultado sin cargos explícitos y el resultado real del mismo recorrido; no una suma de monedas diferentes.</p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3"><Button asChild><Link href={`/simulador?routeId=${routeId}`}><HugeiconsIcon icon={Calculator01Icon} strokeWidth={1.8} />Abrir en simulador</Link></Button><Button variant="outline" asChild><Link href="/rutas">Ver otras rutas</Link></Button></div>
      <p className="sr-only">Capital evaluado: {formatAmount(appliedCriteria.capitalMicros, "ARS")}.</p>
    </>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p></div>;
}
