"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, FilterIcon, Search01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PLATFORM_LABELS } from "@/constants/arbitrage.constant";
import { DEFAULT_SEARCH_CRITERIA } from "@/constants/demo-defaults.constant";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { formatAmount, formatAssetAmount, formatInputAmount, formatPercent, parseAmountToMicros } from "@/utils/money.util";
import { EmptyState, LoadingState, PageHeading, RouteGain, RouteIdentity, RouteLinkButton, RouteStatusBadge, RouteSummaryCard, SectionCard, getStepDescription } from "@/components/common/ArbitrageComponents";
import type { AssetCode, FiatCurrency, RouteEvaluation, RouteSearchCriteria } from "@/types/arbitrage.types";
import { highestSellPrice, lowestBuyPrice, spreadBasisPoints } from "@/services/quote-comparison.service";

const quoteAssets: AssetCode[] = ["USDT", "USDC", "DAI"];
const quoteCurrencies: FiatCurrency[] = ["ARS", "USD"];

function sameCriteria(left: RouteSearchCriteria, right: RouteSearchCriteria): boolean {
  return left.capitalMicros === right.capitalMicros &&
    left.platforms.join("|") === right.platforms.join("|") &&
    left.assets.join("|") === right.assets.join("|") &&
    left.routeType === right.routeType &&
    left.includeP2P === right.includeP2P &&
    left.minimumGain.amountMicros === right.minimumGain.amountMicros &&
    left.minimumGain.unit === right.minimumGain.unit &&
    left.networks.join("|") === right.networks.join("|") &&
    left.paymentMethods.join("|") === right.paymentMethods.join("|") &&
    left.maximumDurationMinutes === right.maximumDurationMinutes;
}

function FilterCheckbox({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  const checkboxId = `filter-${label.toLowerCase().replaceAll(" ", "-")}`;
  return <label htmlFor={checkboxId} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm hover:bg-muted"><Checkbox id={checkboxId} checked={checked} onCheckedChange={onCheckedChange} />{label}</label>;
}

export function SearchFilters() {
  const { searchCriteria, setSearchCriteria, applySearch, appliedCriteria, searchError, snapshot, platforms, storageReady } = useArbitrageSession();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [capitalInput, setCapitalInput] = useState(formatInputAmount(searchCriteria.capitalMicros));
  const pendingChanges = !sameCriteria(searchCriteria, appliedCriteria);
  const evaluatedCount = snapshot?.routes.length ?? 0;
  const updateCriteria = (patch: Partial<RouteSearchCriteria>) => setSearchCriteria((current) => ({ ...current, ...patch }));
  const toggleSelection = <Value extends string>(values: Value[], selectedValue: Value, checked: boolean): Value[] => {
    if (checked) {
      return values.includes(selectedValue) ? values : [...values, selectedValue];
    }
    return values.filter((value) => value !== selectedValue);
  };
  const handleCapitalChange = (rawValue: string) => {
    setCapitalInput(rawValue);
    const capitalMicros = parseAmountToMicros(rawValue);
    if (capitalMicros) {
      updateCriteria({ capitalMicros });
    }
    if (rawValue.trim() === "") {
      updateCriteria({ capitalMicros: 0n });
    }
  };
  const handleSearch = () => {
    const result = applySearch();
    if (result) {
      setAdvancedOpen(false);
    }
  };
  const handleClearFilters = () => {
    const nextCriteria = { ...DEFAULT_SEARCH_CRITERIA, capitalMicros: searchCriteria.capitalMicros };
    setSearchCriteria(nextCriteria);
  };
  const platformFields = platforms.map((platform) => <FilterCheckbox key={platform.id} label={platform.name} checked={searchCriteria.platforms.includes(platform.id)} onCheckedChange={(checked) => updateCriteria({ platforms: toggleSelection(searchCriteria.platforms, platform.id, checked) })} />);
  const assetFields = quoteAssets.map((asset) => <FilterCheckbox key={asset} label={asset} checked={searchCriteria.assets.includes(asset)} onCheckedChange={(checked) => updateCriteria({ assets: toggleSelection(searchCriteria.assets, asset, checked) })} />);
  useEffect(() => {
    if (storageReady) {
      setCapitalInput(formatInputAmount(searchCriteria.capitalMicros));
    }
  }, [searchCriteria.capitalMicros, storageReady]);

  return (
    <Card className="mb-6">
      <CardContent className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(10rem,1fr)_minmax(16rem,1.5fr)_minmax(13rem,1fr)_auto] lg:items-end">
        <div className="space-y-2">
          <label htmlFor="capital-search" className="text-xs font-medium text-muted-foreground">Capital inicial</label>
          <Input id="capital-search" inputMode="decimal" value={capitalInput} onChange={(event) => handleCapitalChange(event.currentTarget.value)} aria-invalid={Boolean(searchError)} className="min-h-11 text-right tabular-nums" />
        </div>
        <fieldset className="space-y-1">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">Plataformas disponibles</legend>
          <div className="flex flex-wrap gap-1">{platformFields}</div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <fieldset>
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Criptomonedas</legend>
            <div className="flex flex-wrap gap-1">{assetFields}</div>
          </fieldset>
          <div className="space-y-1">
            <label htmlFor="route-type" className="text-xs font-medium text-muted-foreground">Tipo de recorrido</label>
            <Select value={searchCriteria.routeType} onValueChange={(routeType: RouteSearchCriteria["routeType"]) => updateCriteria({ routeType })}>
              <SelectTrigger id="route-type" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Todos</SelectItem><SelectItem value="direct">Directo</SelectItem><SelectItem value="transfer">Con transferencia</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={handleSearch} className="w-full lg:w-36"><HugeiconsIcon icon={Search01Icon} strokeWidth={1.8} />Buscar rutas</Button>
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="inline-flex min-h-11 items-center gap-2 text-sm"><Switch checked={searchCriteria.includeP2P} onCheckedChange={(includeP2P) => updateCriteria({ includeP2P })} />Incluir P2P</label>
            <Button variant="ghost" size="sm" onClick={() => setAdvancedOpen(true)}><HugeiconsIcon icon={FilterIcon} strokeWidth={1.8} />Más filtros</Button>
            <p aria-live="polite" className="text-xs text-muted-foreground">{pendingChanges ? "Hay filtros pendientes de buscar." : `${evaluatedCount} rutas del catálogo demo disponibles.`}</p>
          </div>
          {pendingChanges ? <Button variant="outline" size="sm" onClick={handleSearch}>Aplicar cambios</Button> : null}
        </div>
        {searchError ? <p role="alert" className="col-span-full text-sm font-medium text-destructive">{searchError}</p> : null}
      </CardContent>
      <Sheet open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <SheetContent side="right">
          <SheetHeader><SheetTitle>Más filtros</SheetTitle><SheetDescription>Los resultados se ordenan por ganancia neta estimada en ARS.</SheetDescription></SheetHeader>
          <div className="space-y-5">
            <div className="space-y-2"><p className="text-sm font-semibold">Ganancia mínima</p><div className="flex gap-2"><Input aria-label="Ganancia mínima" inputMode="decimal" value={formatInputAmount(searchCriteria.minimumGain.amountMicros)} onChange={(event) => { const amountMicros = parseAmountToMicros(event.currentTarget.value) ?? 0n; updateCriteria({ minimumGain: { ...searchCriteria.minimumGain, amountMicros } }); }} /><Select value={searchCriteria.minimumGain.unit} onValueChange={(unit: "ARS" | "percent") => updateCriteria({ minimumGain: { ...searchCriteria.minimumGain, unit } })}><SelectTrigger className="w-28"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ARS">ARS</SelectItem><SelectItem value="percent">%</SelectItem></SelectContent></Select></div></div>
            <fieldset className="space-y-1"><legend className="text-sm font-semibold">Redes permitidas</legend>{["Polygon", "Arbitrum", "Ethereum"].map((network) => <FilterCheckbox key={network} label={network} checked={searchCriteria.networks.includes(network as RouteSearchCriteria["networks"][number])} onCheckedChange={(checked) => updateCriteria({ networks: toggleSelection(searchCriteria.networks, network as RouteSearchCriteria["networks"][number], checked) })} />)}</fieldset>
            <fieldset className="space-y-1"><legend className="text-sm font-semibold">Medios de pago</legend>{["Transferencia bancaria", "Mercado Pago", "Efectivo"].map((method) => <FilterCheckbox key={method} label={method} checked={searchCriteria.paymentMethods.includes(method as RouteSearchCriteria["paymentMethods"][number])} onCheckedChange={(checked) => updateCriteria({ paymentMethods: toggleSelection(searchCriteria.paymentMethods, method as RouteSearchCriteria["paymentMethods"][number], checked) })} />)}</fieldset>
            <div className="space-y-2"><label htmlFor="maximum-duration" className="text-sm font-semibold">Tiempo máximo</label><Select value={String(searchCriteria.maximumDurationMinutes)} onValueChange={(rawValue) => updateCriteria({ maximumDurationMinutes: Number(rawValue) })}><SelectTrigger id="maximum-duration" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="10">10 minutos</SelectItem><SelectItem value="15">15 minutos</SelectItem><SelectItem value="30">30 minutos</SelectItem><SelectItem value="60">60 minutos</SelectItem></SelectContent></Select></div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={handleClearFilters}>Limpiar filtros</Button><Button className="flex-1" onClick={handleSearch}>Buscar rutas</Button></div>
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  );
}

function MetricsPanel({ evaluations }: { evaluations: RouteEvaluation[] }) {
  const completeEvaluations = evaluations.filter((evaluation) => evaluation.completeness === "complete");
  const positiveEvaluations = completeEvaluations.filter((evaluation) => evaluation.gainMicros > 0n);
  const negativeCount = completeEvaluations.filter((evaluation) => evaluation.gainMicros < 0n).length;
  const topPositive = positiveEvaluations[0];
  const topRoute = completeEvaluations[0];
  let bestGainLabel = "Sin oportunidades positivas";
  let yieldLabel = "—";
  if (topPositive) {
    bestGainLabel = formatAmount(topPositive.gainMicros, "ARS");
    yieldLabel = formatPercent(topPositive.gainBasisPoints);
  }
  let capitalFinal = "—";
  if (topRoute?.completeness === "complete") {
    capitalFinal = formatAmount(topRoute.capitalFinalMicros, "ARS");
  }
  let gainSupport = "Según filtros y snapshot actuales";
  if (topPositive) {
    gainSupport = `Rendimiento ${yieldLabel}`;
  }
  let capitalSupport = "No hay recorridos completos";
  if (topRoute?.completeness === "complete") {
    capitalSupport = `Base ${formatAmount(topRoute.capitalInitialMicros, "ARS")}`;
  }
  const metricCards = [
    { title: "Mayor ganancia calculada", value: bestGainLabel, support: gainSupport, success: Boolean(topPositive) },
    { title: "Capital final estimado", value: capitalFinal, support: capitalSupport },
    { title: "Rutas con resultado positivo", value: `${positiveEvaluations.length} de ${completeEvaluations.length} calculables`, support: `${negativeCount} con pérdida · ${evaluations.length - completeEvaluations.length} incompleta` },
  ];
  return <section aria-label="Indicadores del catálogo" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metricCards.map((metric) => <Card key={metric.title}><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><p className="text-sm text-muted-foreground">{metric.title}</p><Badge variant="neutral">Simulación</Badge></div><p className={`mt-3 font-heading text-2xl font-semibold tabular-nums ${metric.success ? "text-success" : ""}`}>{metric.value}</p><p className="mt-1 text-xs text-muted-foreground">{metric.support}</p></CardContent></Card>)}</section>;
}

function FeaturedRoute({ evaluation }: { evaluation: RouteEvaluation }) {
  if (evaluation.completeness === "incomplete") {
    return <EmptyState title="No hay un recorrido calculable" description={evaluation.reason} />;
  }
  const steps = evaluation.stepResults.map((step, index) => (
    <article key={`${evaluation.route.id}-step-${index}`} className="flex min-h-48 flex-col justify-between rounded-card border border-border bg-muted/70 p-4">
      <div><div className="mb-3 flex items-center justify-between gap-2"><Badge>Paso {index + 1}</Badge><span className="text-right text-xs text-muted-foreground">{step.platform.split(" → ").map((platform) => PLATFORM_LABELS[platform] ?? platform).join(" → ")}</span></div><h3 className="font-semibold">{step.title}</h3><p className="mt-2 tabular-nums text-sm">{formatAssetAmount(step.inputMicros, step.inputCurrency)} <span className="text-muted-foreground">→</span> {formatAssetAmount(step.outputMicros, step.outputCurrency)}</p></div>
      <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">{getStepDescription(evaluation.route.steps[index])}</p>
    </article>
  ));
  const featuredMetrics = [
    { label: "Capital inicial", value: formatAmount(evaluation.capitalInitialMicros, "ARS") },
    { label: "Capital final", value: formatAmount(evaluation.capitalFinalMicros, "ARS") },
    { label: "Costos equivalentes", value: formatAmount(evaluation.equivalentCostsMicros, "ARS") },
    { label: "Ganancia neta", value: <RouteGain evaluation={evaluation} compact /> },
    { label: "Rendimiento", value: formatPercent(evaluation.gainBasisPoints) },
    { label: "Tiempo estimado", value: `~${evaluation.route.durationMinutes} min` },
  ];
  return (
    <SectionCard title="Mayor resultado calculado" description="Los importes se recalculan con el mismo capital, catálogo y filtros." action={<RouteLinkButton routeId={evaluation.route.id} label="Ver desglose" />}>
      <div className="mb-4 flex flex-wrap items-center gap-2"><RouteIdentity evaluation={evaluation} /><RouteStatusBadge evaluation={evaluation} /></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{steps}</div>
      <div className="mt-4 grid gap-3 rounded-card border border-border bg-muted/60 p-4 sm:grid-cols-2 xl:grid-cols-3">{featuredMetrics.map((metric) => <div key={metric.label}><p className="text-xs text-muted-foreground">{metric.label}</p><p className="mt-1 font-semibold tabular-nums">{metric.value}</p></div>)}</div>
      {evaluation.pendingConditions.length > 0 ? <p className="mt-4 flex items-start gap-2 text-sm text-warning"><HugeiconsIcon icon={Shield01Icon} strokeWidth={1.8} className="mt-0.5 size-4 shrink-0" /><span>Condiciones pendientes de verificar: <strong>{evaluation.pendingConditions.join(" ")}</strong></span></p> : null}
      <p className="mt-3 text-xs text-muted-foreground">El resultado puede cambiar durante las operaciones y transferencias. Los datos son ficticios.</p>
    </SectionCard>
  );
}

function RouteComparisonDialog({ selected, evaluations, open, onOpenChange }: { selected: string[]; evaluations: RouteEvaluation[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const selectedEvaluations = evaluations.filter((evaluation) => selected.includes(evaluation.route.id));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>Comparación de rutas</DialogTitle><DialogDescription>Resultados calculados con el mismo capital inicial y snapshot.</DialogDescription></DialogHeader>
        {selectedEvaluations.length < 2 ? <p role="alert" className="text-sm text-warning">Seleccioná al menos dos rutas para comparar.</p> : <div className="space-y-3">{selectedEvaluations.map((evaluation) => <Card key={evaluation.route.id}><CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><RouteIdentity evaluation={evaluation} /><div className="text-sm"><p className="text-muted-foreground">Capital final</p><p className="tabular-nums font-semibold">{evaluation.completeness === "complete" ? formatAmount(evaluation.capitalFinalMicros, "ARS") : "Sin cálculo"}</p></div><RouteGain evaluation={evaluation} /></CardContent></Card>)}</div>}
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RouteCandidates({ evaluations }: { evaluations: RouteEvaluation[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const handleSelection = (routeId: string) => {
    setSelectedIds((current) => {
      if (current.includes(routeId)) {
        return current.filter((selectedId) => selectedId !== routeId);
      }
      if (current.length >= 3) {
        return current;
      }
      return [...current, routeId];
    });
  };
  const positiveCandidates = evaluations.filter((evaluation) => evaluation.completeness === "complete" && evaluation.gainMicros > 0n);
  return (
    <SectionCard title="Rutas alternativas evaluadas" description="Ordenadas por ganancia neta estimada; las incompletas quedan al final." action={<Button variant="outline" size="sm" onClick={() => setCompareOpen(true)}>Comparar {selectedIds.length ? `(${selectedIds.length})` : "rutas"}</Button>}>
      {positiveCandidates.length === 0 && evaluations.some((evaluation) => evaluation.completeness === "complete") ? <p className="mb-4 rounded-control bg-warning-soft px-3 py-2 text-sm text-warning">No hay rutas positivas con los filtros actuales. Las alternativas con pérdida siguen disponibles para revisar.</p> : null}
      <div className="grid gap-3 xl:hidden">{evaluations.map((evaluation) => <RouteSummaryCard key={evaluation.route.id} evaluation={evaluation} selected={selectedIds.includes(evaluation.route.id)} onToggleSelection={handleSelection} />)}</div>
      <div className="hidden overflow-x-auto xl:block">
        <Table>
          <TableHeader><TableRow className="bg-muted"><TableHead>Recorrido y plataformas</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Capital final</TableHead><TableHead className="text-right">Costos equivalentes</TableHead><TableHead className="text-right">Ganancia neta</TableHead><TableHead className="text-right">Tiempo</TableHead><TableHead>Acción</TableHead></TableRow></TableHeader>
          <TableBody>{evaluations.map((evaluation) => <TableRow key={evaluation.route.id}><TableCell><RouteIdentity evaluation={evaluation} /></TableCell><TableCell><RouteStatusBadge evaluation={evaluation} /></TableCell><TableCell className="text-right tabular-nums">{evaluation.completeness === "complete" ? formatAmount(evaluation.capitalFinalMicros, "ARS") : "Resultado incompleto"}</TableCell><TableCell className="text-right tabular-nums">{evaluation.completeness === "complete" ? formatAmount(evaluation.equivalentCostsMicros, "ARS") : "Costo desconocido"}</TableCell><TableCell className="text-right"><RouteGain evaluation={evaluation} /></TableCell><TableCell className="text-right tabular-nums">~{evaluation.route.durationMinutes} min</TableCell><TableCell><div className="flex items-center gap-2"><Checkbox aria-label={`Seleccionar ${evaluation.route.name} para comparar`} checked={selectedIds.includes(evaluation.route.id)} onCheckedChange={() => handleSelection(evaluation.route.id)} /><RouteLinkButton routeId={evaluation.route.id} /></div></TableCell></TableRow>)}</TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Podés comparar entre 2 y 3 recorridos. Precios ficticios de demostración.</p>
      <RouteComparisonDialog selected={selectedIds} evaluations={evaluations} open={compareOpen} onOpenChange={setCompareOpen} />
    </SectionCard>
  );
}

function QuotePreview() {
  const { snapshot } = useArbitrageSession();
  const [selectedAsset, setSelectedAsset] = useState<AssetCode>("USDC");
  const [selectedCurrency, setSelectedCurrency] = useState<FiatCurrency>("ARS");
  const quotes = snapshot?.quotes.filter((quote) => quote.asset === selectedAsset && quote.currency === selectedCurrency) ?? [];
  const comparableTreatmentGroups = new Set(quotes.map((quote) => String(quote.feesIncluded))).size;
  const tabs = (values: string[], active: string, onSelect: (value: string) => void, label: string) => <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-control bg-muted p-1">{values.map((value) => <Button key={value} variant={active === value ? "outline" : "ghost"} size="sm" aria-pressed={active === value} onClick={() => onSelect(value)}>{value}</Button>)}</div>;
  return (
    <SectionCard title="Vista previa de cotizaciones" description="Precios de compra y venta por plataforma, con tratamiento de comisiones explícito." action={<Button variant="outline" size="sm" asChild><Link href="/cotizaciones">Ver todas</Link></Button>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{tabs(quoteAssets, selectedAsset, (asset) => setSelectedAsset(asset as AssetCode), "Activo")} {tabs(quoteCurrencies, selectedCurrency, (currency) => setSelectedCurrency(currency as FiatCurrency), "Moneda")}</div>
      {comparableTreatmentGroups > 1 ? <p className="mb-3 text-xs text-warning">Las comisiones se tratan de forma distinta entre plataformas. Los mejores precios se destacan solo dentro de cada tratamiento.</p> : null}
      {quotes.length === 0 ? <EmptyState title={`No hay pares ${selectedAsset} / ${selectedCurrency}`} description="El catálogo simulado no incluye ese mercado. Elegí otro activo o moneda para ver cotizaciones disponibles." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{quotes.map((quote) => {
          const platform = PLATFORM_LABELS[quote.platformId] ?? quote.platformId;
          const comparableQuotes = quotes.filter((candidate) => candidate.feesIncluded === quote.feesIncluded);
          const buyIsBest = quote.buyPriceMicros === lowestBuyPrice(comparableQuotes);
          const sellIsBest = quote.sellPriceMicros === highestSellPrice(comparableQuotes);
          const spread = spreadBasisPoints(quote);
          return <Card key={quote.id}><CardContent className="space-y-3 p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{platform}</h3><p className="mt-1 text-xs text-muted-foreground">Comisiones {quote.feesIncluded ? "incluidas" : "excluidas"}</p></div><Badge variant={quote.freshness === "delayed" ? "warning" : "neutral"}>{quote.freshness === "delayed" ? "Demorada" : "Simulada"}</Badge></div><div className="grid grid-cols-2 gap-3 text-sm"><div><p className="text-xs text-muted-foreground">Comprás a</p><p className="mt-1 tabular-nums font-semibold">{formatAmount(quote.buyPriceMicros, selectedCurrency)}</p>{buyIsBest ? <Badge variant="positive">Menor precio</Badge> : null}</div><div className="text-right"><p className="text-xs text-muted-foreground">Vendés a</p><p className="mt-1 tabular-nums font-semibold">{formatAmount(quote.sellPriceMicros, selectedCurrency)}</p>{sellIsBest ? <Badge variant="positive">Mayor precio</Badge> : null}</div></div><div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground"><span>Spread de plataforma</span><span className="tabular-nums">{formatPercent(spread)}</span></div><Button asChild variant="outline" className="w-full"><Link href={`/simulador?quoteId=${quote.id}`}>Simular este precio<HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.8} /></Link></Button></CardContent></Card>;
        })}</div>
      )}
    </SectionCard>
  );
}

export function SummaryScreen() {
  const { snapshot, visibleEvaluations, refreshing, loadError, alertMatches, refresh } = useArbitrageSession();
  const bestEvaluation = visibleEvaluations.find((evaluation) => evaluation.completeness === "complete");
  const hasNoFilters = visibleEvaluations.length === 0;
  let timestamp = "";
  if (snapshot) {
    timestamp = new Date(snapshot.receivedAt).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" });
  }
  const alerts = useMemo(() => alertMatches.map((match) => <p key={match} role="status" className="rounded-control border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">{match}</p>), [alertMatches]);

  return (
    <>
      <PageHeading title="Encontrá el mejor recorrido para tus pesos" description="Compará cotizaciones y evaluá rutas con sus costos incluidos." />
      {loadError ? <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-control border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"><p>No se pudo actualizar el catálogo. Los resultados anteriores se conservan.</p><Button variant="outline" size="sm" onClick={() => void refresh()}>Reintentar</Button></div> : null}
      <SearchFilters />
      {refreshing && !snapshot ? <LoadingState /> : null}
      {alerts.length > 0 ? <div className="mb-4 space-y-2">{alerts}</div> : null}
      {!snapshot && !refreshing ? <EmptyState title="El catálogo todavía no está disponible" description="Reintentá la carga del proveedor simulado para ver las rutas." action={<Button onClick={() => void refresh()}>Reintentar</Button>} /> : null}
      {snapshot ? (
        <div className="space-y-6">
          <p className="text-right text-xs text-muted-foreground">Proveedor simulado · Snapshot recibido {timestamp}{refreshing ? " · actualizando" : ""}</p>
          <MetricsPanel evaluations={visibleEvaluations} />
          {bestEvaluation ? <FeaturedRoute evaluation={bestEvaluation} /> : <EmptyState title="No hay resultados calculables" description="Ajustá los filtros o revisá el detalle de las rutas incompletas." />}
          {hasNoFilters ? <EmptyState title="No hay rutas con estos filtros" description="Ampliá los activos, las plataformas o el tiempo máximo y volvé a buscar." /> : <RouteCandidates evaluations={visibleEvaluations} />}
          <QuotePreview />
        </div>
      ) : null}
    </>
  );
}
