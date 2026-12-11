"use client";

import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeading, RouteGain, RouteIdentity } from "@/components/common/ArbitrageComponents";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { evaluateRoute } from "@/services/route-evaluation.service";
import { formatAmount, formatAssetAmount, formatInputAmount, formatPercent, parseAmountToMicros } from "@/utils/money.util";
import type { MarketSnapshot, PersistedArbitrageState, Platform, RouteDefinition, RouteEvaluation, RouteSearchCriteria } from "@/types/arbitrage.types";

function parsePercentAdjustment(rawValue: string): number | null {
  const normalized = rawValue.trim().replace(",", ".");
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const isNegative = normalized.startsWith("-");
  let unsigned = normalized;
  if (isNegative) {
    unsigned = normalized.slice(1);
  }
  const [wholePart, fractionalPart = ""] = unsigned.split(".");
  const basisPoints = Number(BigInt(wholePart) * 100n + BigInt(fractionalPart.padEnd(2, "0")));
  if (basisPoints >= 10_000) {
    return null;
  }
  if (isNegative && basisPoints > 0) {
    return -basisPoints;
  }
  return basisPoints;
}

function isKnownNumericValue<Value extends number | bigint>(value: Value | null): value is Value {
  return Boolean(value) || value === 0 || value === 0n;
}

function getWarningMessage(capitalMicros: bigint | null, priceAdjustmentBasisPoints: number | null, costAdjustmentMicros: bigint | null): string {
  if (!capitalMicros) {
    return "Ingresá un capital positivo dentro del rango seguro.";
  }
  if (!isKnownNumericValue(priceAdjustmentBasisPoints)) {
    return "El ajuste de precio debe estar entre −100 % y 100 %.";
  }
  if (!isKnownNumericValue(costAdjustmentMicros)) {
    return "Ingresá un costo adicional válido.";
  }
  return "";
}

function createAdjustedRoute(route: RouteDefinition, adjustmentBasisPoints: number, fixedCostAdjustmentMicros: bigint): RouteDefinition {
  return {
    ...route,
    steps: route.steps.map((step) => {
      if (step.kind === "buy" || step.kind === "sell") {
        return { ...step, priceMicros: step.priceMicros * BigInt(10_000 + adjustmentBasisPoints) / 10_000n };
      }
      if (!isKnownNumericValue(step.fixedFeeMicros)) {
        return step;
      }
      return { ...step, fixedFeeMicros: step.fixedFeeMicros + fixedCostAdjustmentMicros };
    }),
  };
}

function EvaluationResult({ title, evaluation }: { title: string; evaluation: RouteEvaluation }) {
  if (evaluation.completeness === "incomplete") {
    return <Card><CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader><CardContent><p className="text-sm text-warning">Cálculo incompleto: {evaluation.reason}</p></CardContent></Card>;
  }
  return <Card><CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2"><Value label="Capital final" value={formatAmount(evaluation.capitalFinalMicros, "ARS")} /><Value label="Ganancia neta" value={<RouteGain evaluation={evaluation} />} /><Value label="Rendimiento" value={formatPercent(evaluation.gainBasisPoints)} /><Value label="Costos equivalentes" value={formatAmount(evaluation.equivalentCostsMicros, "ARS")} /></CardContent></Card>;
}

function Value({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p></div>;
}

interface SimulatorScreenProps {
  initialRouteId: string;
  quoteId: string;
  initialAmount: string;
}

interface LoadedSimulatorProps extends SimulatorScreenProps {
  snapshot: MarketSnapshot;
  platforms: Platform[];
  appliedCriteria: RouteSearchCriteria;
  persistedState: PersistedArbitrageState;
  setPersistedState: Dispatch<SetStateAction<PersistedArbitrageState>>;
}

export function SimulatorScreen({ initialRouteId, quoteId, initialAmount }: SimulatorScreenProps) {
  const { snapshot, platforms, appliedCriteria, persistedState, setPersistedState, storageReady } = useArbitrageSession();
  if (!storageReady || !snapshot) {
    return <><PageHeading title="Simulador" description="Probá cambios manuales sobre un recorrido del catálogo demo." /><EmptyState title="El catálogo está cargando" description="En cuanto se reciba el snapshot, vas a poder simular recorridos locales." /></>;
  }
  return <LoadedSimulator key={`${quoteId}-${initialRouteId}-${initialAmount}`} initialRouteId={initialRouteId} quoteId={quoteId} initialAmount={initialAmount} snapshot={snapshot} platforms={platforms} appliedCriteria={appliedCriteria} persistedState={persistedState} setPersistedState={setPersistedState} />;
}

function LoadedSimulator({ initialRouteId, quoteId, initialAmount, snapshot, platforms, appliedCriteria, persistedState, setPersistedState }: LoadedSimulatorProps) {
  const quote = snapshot.quotes.find((candidate) => candidate.id === quoteId);
  const routeFromQuery = snapshot.routes.find((candidate) => candidate.id === initialRouteId);
  const routeFromQuote = snapshot.routes.find((candidate) => candidate.asset === quote?.asset);
  const initialRoute = routeFromQuery ?? routeFromQuote ?? snapshot.routes.find((candidate) => candidate.id === persistedState.draft.routeId) ?? snapshot.routes[0];
  const [routeId, setRouteId] = useState(initialRoute?.id ?? "");
  const [capitalInput, setCapitalInput] = useState(initialAmount || persistedState.draft.capital || formatInputAmount(appliedCriteria.capitalMicros));
  const [priceAdjustment, setPriceAdjustment] = useState(persistedState.draft.priceAdjustmentPercent);
  const [costAdjustment, setCostAdjustment] = useState(persistedState.draft.costAdjustmentMicros);
  let quoteContext = "";
  if (quote) {
    const platform = platforms.find((candidate) => candidate.id === quote.platformId);
    const platformName = platform?.name ?? quote.platformId;
    quoteContext = `${quote.asset} / ${quote.currency} en ${platformName}: ${formatAmount(quote.buyPriceMicros, quote.currency)} compra y ${formatAmount(quote.sellPriceMicros, quote.currency)} venta.`;
  }
  const updateDraft = (patch: Partial<PersistedArbitrageState["draft"]>) => setPersistedState((current) => ({ ...current, draft: { ...current.draft, ...patch } }));
  const changeRoute = (nextRouteId: string) => {
    setRouteId(nextRouteId);
    updateDraft({ routeId: nextRouteId });
  };
  const changeCapital = (nextCapital: string) => {
    setCapitalInput(nextCapital);
    updateDraft({ capital: nextCapital });
  };
  const changePriceAdjustment = (nextAdjustment: string) => {
    setPriceAdjustment(nextAdjustment);
    updateDraft({ priceAdjustmentPercent: nextAdjustment });
  };
  const changeCostAdjustment = (nextCost: string) => {
    setCostAdjustment(nextCost);
    updateDraft({ costAdjustmentMicros: nextCost });
  };
  const selectedRoute = snapshot?.routes.find((route) => route.id === routeId);
  const capitalMicros = parseAmountToMicros(capitalInput);
  const priceAdjustmentBasisPoints = parsePercentAdjustment(priceAdjustment);
  const costAdjustmentMicros = parseAmountToMicros(costAdjustment);
  const baseEvaluation = useMemo(() => {
    if (!selectedRoute || !capitalMicros) {
      return null;
    }
    return evaluateRoute(selectedRoute, capitalMicros);
  }, [capitalMicros, selectedRoute]);
  const adjustedEvaluation = useMemo(() => {
    if (!selectedRoute || !capitalMicros || !isKnownNumericValue(priceAdjustmentBasisPoints) || !isKnownNumericValue(costAdjustmentMicros)) {
      return null;
    }
    const adjustedRoute = createAdjustedRoute(selectedRoute, priceAdjustmentBasisPoints, costAdjustmentMicros);
    return evaluateRoute(adjustedRoute, capitalMicros);
  }, [capitalMicros, costAdjustmentMicros, priceAdjustmentBasisPoints, selectedRoute]);
  const warningMessage = getWarningMessage(capitalMicros, priceAdjustmentBasisPoints, costAdjustmentMicros);

  const resetScenario = () => {
    const defaultRouteId = selectedRoute?.id ?? persistedState.draft.routeId;
    const defaultCapital = formatInputAmount(appliedCriteria.capitalMicros);
    setRouteId(defaultRouteId);
    setCapitalInput(defaultCapital);
    setPriceAdjustment("0");
    setCostAdjustment("0");
    updateDraft({ routeId: defaultRouteId, capital: defaultCapital, priceAdjustmentPercent: "0", costAdjustmentMicros: "0" });
  };

  if (!selectedRoute) {
    return <><PageHeading title="Simulador" description="Probá cambios manuales sobre un recorrido del catálogo demo." /><EmptyState title="No encontramos ese recorrido" description="Elegí una ruta disponible para empezar una simulación." /></>;
  }

  return (
    <>
      <PageHeading title="Simulador" description="Modificá capital, precios y retiro. El escenario demo permanece intacto." />
      <div className="mb-5 flex flex-wrap items-center gap-2"><Badge variant="neutral">Valores manuales · sin ejecución</Badge><Badge variant="neutral">Borrador guardado en este navegador</Badge></div>
      {quoteContext ? <p className="mb-4 rounded-control bg-muted p-3 text-sm text-muted-foreground">Cotización precargada: {quoteContext}</p> : null}
      <Card className="mb-5"><CardHeader><CardTitle className="font-heading">Escenario</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2"><label htmlFor="simulator-route" className="text-xs font-medium text-muted-foreground">Recorrido</label><Select value={routeId} onValueChange={changeRoute}><SelectTrigger id="simulator-route" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{snapshot.routes.map((route) => <SelectItem key={route.id} value={route.id}>{route.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><label htmlFor="simulator-capital" className="text-xs font-medium text-muted-foreground">Capital inicial (ARS)</label><Input id="simulator-capital" inputMode="decimal" value={capitalInput} onChange={(event) => changeCapital(event.currentTarget.value)} /></div>
        <div className="space-y-2"><label htmlFor="simulator-price-adjustment" className="text-xs font-medium text-muted-foreground">Ajuste de todos los precios (%)</label><Input id="simulator-price-adjustment" inputMode="decimal" value={priceAdjustment} onChange={(event) => changePriceAdjustment(event.currentTarget.value)} /><p className="text-xs text-muted-foreground">Positivo sube los precios; negativo los baja.</p></div>
        <div className="space-y-2"><label htmlFor="simulator-cost" className="text-xs font-medium text-muted-foreground">Costo adicional por retiro ({selectedRoute.asset})</label><Input id="simulator-cost" inputMode="decimal" value={costAdjustment} onChange={(event) => changeCostAdjustment(event.currentTarget.value)} /><p className="text-xs text-muted-foreground">Se suma a cada cargo fijo de transferencia.</p></div>
      </CardContent></Card>
      {warningMessage ? <p role="alert" className="mb-4 text-sm text-destructive">{warningMessage}</p> : null}
      {baseEvaluation && adjustedEvaluation ? <>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><RouteIdentity evaluation={baseEvaluation} /><Button variant="outline" onClick={resetScenario}><HugeiconsIcon icon={RefreshIcon} strokeWidth={1.8} />Restablecer valores base</Button></div>
        <div className="grid gap-4 xl:grid-cols-2"><EvaluationResult title="Resultado base del snapshot" evaluation={baseEvaluation} /><EvaluationResult title="Resultado del escenario manual" evaluation={adjustedEvaluation} /></div>
        {adjustedEvaluation.completeness === "complete" ? <Card className="mt-4"><CardContent className="grid gap-3 p-4 sm:grid-cols-3">{adjustedEvaluation.stepResults.map((step, index) => <div key={`${routeId}-sim-${index}`} className="rounded-control bg-muted p-3"><p className="text-xs text-muted-foreground">Paso {index + 1} · {step.title}</p><p className="mt-1 text-sm tabular-nums">{formatAssetAmount(step.inputMicros, step.inputCurrency)} → {formatAssetAmount(step.outputMicros, step.outputCurrency)}</p></div>)}</CardContent></Card> : null}
        <p className="mt-4 text-xs text-muted-foreground">Los cambios se guardan como borrador local y no modifican el catálogo, el snapshot ni un mercado real.</p>
      </> : null}
    </>
  );
}
