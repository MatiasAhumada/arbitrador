"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeading, RouteGain, RouteIdentity, RouteSummaryCard } from "@/components/common/ArbitrageComponents";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { SearchFilters } from "@/features/dashboard/components/summary-screen";
import { formatAmount } from "@/utils/money.util";
import type { RouteEvaluation } from "@/types/arbitrage.types";

type RouteSort = "gain-desc" | "duration-asc" | "gain-asc";

function Comparisons({ evaluations, selectedIds, open, onOpenChange }: { evaluations: RouteEvaluation[]; selectedIds: string[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const selectedEvaluations = evaluations.filter((evaluation) => selectedIds.includes(evaluation.route.id));
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>Comparar recorridos</DialogTitle><DialogDescription>Se usa el mismo capital inicial y snapshot para todas las rutas.</DialogDescription></DialogHeader>{selectedEvaluations.length < 2 ? <p role="alert" className="rounded-control bg-warning-soft p-3 text-sm text-warning">Elegí al menos dos rutas para comparar.</p> : <div className="space-y-3">{selectedEvaluations.map((evaluation) => <Card key={evaluation.route.id}><CardContent className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"><RouteIdentity evaluation={evaluation} /><div><p className="text-xs text-muted-foreground">Capital final</p><p className="tabular-nums font-semibold">{evaluation.completeness === "complete" ? formatAmount(evaluation.capitalFinalMicros, "ARS") : "Incompleto"}</p></div><RouteGain evaluation={evaluation} /></CardContent></Card>)}</div>}<DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button></DialogFooter></DialogContent></Dialog>;
}

export function RoutesScreen() {
  const { visibleEvaluations, appliedCriteria, snapshot, refreshing, loadError, refresh } = useArbitrageSession();
  const [sort, setSort] = useState<RouteSort>("gain-desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const sortedEvaluations = useMemo(() => [...visibleEvaluations].sort((left, right) => {
    if (left.completeness === "incomplete") {
      return right.completeness === "incomplete" ? 0 : 1;
    }
    if (right.completeness === "incomplete") {
      return -1;
    }
    if (sort === "duration-asc") {
      return left.route.durationMinutes - right.route.durationMinutes;
    }
    if (sort === "gain-asc") {
      return left.gainMicros < right.gainMicros ? -1 : left.gainMicros > right.gainMicros ? 1 : 0;
    }
    return left.gainMicros > right.gainMicros ? -1 : left.gainMicros < right.gainMicros ? 1 : 0;
  }), [sort, visibleEvaluations]);
  const handleCompareSelect = (routeId: string) => {
    setSelectedIds((current) => {
      if (current.includes(routeId)) {
        return current.filter((selected) => selected !== routeId);
      }
      if (current.length >= 3) {
        return current;
      }
      return [...current, routeId];
    });
  };

  return (
    <>
      <PageHeading title="Rutas de arbitraje" description="Explorá las rutas del catálogo simulado con el capital, las redes y las condiciones vigentes de tu búsqueda." />
      {loadError ? <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-control bg-destructive/10 p-3 text-sm text-destructive">Falló la última actualización. Se mantienen los datos anteriores.<Button variant="outline" size="sm" onClick={() => void refresh()}>Reintentar</Button></div> : null}
      <SearchFilters />
      <Card className="mb-5"><CardContent className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2"><label htmlFor="routes-sort" className="text-xs font-medium text-muted-foreground">Ordenar por</label><Select value={sort} onValueChange={(value) => setSort(value as RouteSort)}><SelectTrigger id="routes-sort" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="gain-desc">Mayor ganancia</SelectItem><SelectItem value="duration-asc">Menor duración</SelectItem><SelectItem value="gain-asc">Menor ganancia</SelectItem></SelectContent></Select></div>
        <Button onClick={() => setCompareOpen(true)}>Comparar {selectedIds.length ? `(${selectedIds.length})` : "rutas"}</Button>
      </CardContent></Card>
      {!snapshot && refreshing ? <Card><CardContent className="p-5 text-sm text-muted-foreground">Cargando las rutas simuladas…</CardContent></Card> : null}
      {snapshot && sortedEvaluations.length === 0 ? <EmptyState title="No hay rutas con esos filtros" description="Revisá las plataformas o los activos seleccionados. Cada ruta requiere que estén disponibles todos sus tramos." /> : null}
      {snapshot ? <>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{sortedEvaluations.length} rutas evaluadas con {formatAmount(appliedCriteria.capitalMicros, "ARS")} iniciales.</p><p className="text-xs text-muted-foreground">La selección para comparar admite hasta 3 rutas.</p></div>
        <div className="grid gap-3 xl:grid-cols-2">{sortedEvaluations.map((evaluation) => <div key={evaluation.route.id} className="relative"><RouteSummaryCard evaluation={evaluation} selected={selectedIds.includes(evaluation.route.id)} onToggleSelection={handleCompareSelect} /></div>)}</div>
        <Comparisons evaluations={sortedEvaluations} selectedIds={selectedIds} open={compareOpen} onOpenChange={setCompareOpen} />
      </> : null}
    </>
  );
}
