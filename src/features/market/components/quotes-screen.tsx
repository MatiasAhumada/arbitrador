"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeading, EmptyState } from "@/components/common/ArbitrageComponents";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { PLATFORM_LABELS } from "@/constants/arbitrage.constant";
import { formatAmount, formatPercent, parseAmountToMicros } from "@/utils/money.util";
import { highestSellPrice, lowestBuyPrice, spreadBasisPoints } from "@/services/quote-comparison.service";
import type { AssetCode, FiatCurrency } from "@/types/arbitrage.types";

const availableAssets: AssetCode[] = ["USDT", "USDC", "DAI"];
const availableCurrencies: FiatCurrency[] = ["ARS", "USD"];

type QuoteSort = "buy-low" | "sell-high" | "spread-low";

export function QuotesScreen() {
  const { snapshot, platforms, persistedState, refresh, refreshing } = useArbitrageSession();
  const [asset, setAsset] = useState<AssetCode>("USDC");
  const [currency, setCurrency] = useState<FiatCurrency>(persistedState.preferences.displayCurrency);
  const [platformId, setPlatformId] = useState("all");
  const [sort, setSort] = useState<QuoteSort>("buy-low");
  const [amountInput, setAmountInput] = useState("1000000");
  const amountMicros = parseAmountToMicros(amountInput);
  const matchingQuotes = useMemo(() => snapshot?.quotes.filter((quote) => {
    if (!amountMicros) {
      return false;
    }
    return quote.asset === asset && quote.currency === currency && (platformId === "all" || quote.platformId === platformId) && amountMicros >= quote.amountMinimumMicros && amountMicros <= quote.amountMaximumMicros;
  }) ?? [], [amountMicros, asset, currency, platformId, snapshot]);
  const orderedQuotes = useMemo(() => [...matchingQuotes].sort((left, right) => {
    if (sort === "buy-low") {
      return left.buyPriceMicros < right.buyPriceMicros ? -1 : left.buyPriceMicros > right.buyPriceMicros ? 1 : 0;
    }
    if (sort === "sell-high") {
      return left.sellPriceMicros > right.sellPriceMicros ? -1 : left.sellPriceMicros < right.sellPriceMicros ? 1 : 0;
    }
    const leftSpread = spreadBasisPoints(left);
    const rightSpread = spreadBasisPoints(right);
    return leftSpread < rightSpread ? -1 : leftSpread > rightSpread ? 1 : 0;
  }), [matchingQuotes, sort]);
  const feeGroups = new Set(orderedQuotes.map((quote) => String(quote.feesIncluded))).size;

  return (
    <>
      <PageHeading title="Cotizaciones" description="Compará los precios simulados de compra y venta para cada activo, moneda y plataforma." />
      {!snapshot ? <div className="mb-5 rounded-card border border-border bg-card p-5 text-sm text-muted-foreground">{refreshing ? "Recibiendo cotizaciones…" : "El catálogo todavía no está disponible."}<Button variant="outline" size="sm" className="ml-3" disabled={refreshing} onClick={() => void refresh()}>Reintentar</Button></div> : null}
      <Card className="mb-5"><CardContent className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <div className="space-y-2"><label htmlFor="quote-asset" className="text-xs font-medium text-muted-foreground">Activo</label><Select value={asset} onValueChange={(nextAsset) => setAsset(nextAsset as AssetCode)}><SelectTrigger id="quote-asset"><SelectValue /></SelectTrigger><SelectContent>{availableAssets.map((entry) => <SelectItem key={entry} value={entry}>{entry}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><label htmlFor="quote-currency" className="text-xs font-medium text-muted-foreground">Moneda de referencia</label><Select value={currency} onValueChange={(nextCurrency) => setCurrency(nextCurrency as FiatCurrency)}><SelectTrigger id="quote-currency"><SelectValue /></SelectTrigger><SelectContent>{availableCurrencies.map((entry) => <SelectItem key={entry} value={entry}>{entry}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><label htmlFor="quote-amount" className="text-xs font-medium text-muted-foreground">Monto de referencia</label><Input id="quote-amount" inputMode="decimal" value={amountInput} onChange={(event) => setAmountInput(event.currentTarget.value)} aria-invalid={!amountMicros} /></div>
        <div className="space-y-2"><label htmlFor="quote-platform" className="text-xs font-medium text-muted-foreground">Plataforma</label><Select value={platformId} onValueChange={setPlatformId}><SelectTrigger id="quote-platform"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas</SelectItem>{platforms.map((platform) => <SelectItem key={platform.id} value={platform.id}>{platform.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><label htmlFor="quote-sort" className="text-xs font-medium text-muted-foreground">Ordenar por</label><Select value={sort} onValueChange={(nextSort) => setSort(nextSort as QuoteSort)}><SelectTrigger id="quote-sort"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="buy-low">Menor precio de compra</SelectItem><SelectItem value="sell-high">Mayor precio de venta</SelectItem><SelectItem value="spread-low">Spread más bajo</SelectItem></SelectContent></Select></div>
      </CardContent></Card>
      {!amountMicros ? <p role="alert" className="mb-4 text-sm text-destructive">Ingresá un monto válido dentro del rango permitido.</p> : null}
      {feeGroups > 1 ? <p className="mb-4 rounded-control bg-warning-soft p-3 text-sm text-warning">Las cotizaciones con comisión incluida y excluida se muestran por separado al comparar precios.</p> : null}
      {orderedQuotes.length === 0 ? <EmptyState title="No hay pares comparables" description="El catálogo demo no tiene cotizaciones para esta combinación o el monto está fuera del rango. No se asumen conversiones entre USD y stablecoins." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orderedQuotes.map((quote) => {
            const comparableQuotes = orderedQuotes.filter((candidate) => candidate.feesIncluded === quote.feesIncluded);
            const bestBuy = lowestBuyPrice(comparableQuotes);
            const bestSell = highestSellPrice(comparableQuotes);
            const spread = spreadBasisPoints(quote);
            let amountParameter = "";
            if (currency === "ARS") {
              amountParameter = `&amount=${encodeURIComponent(amountInput)}`;
            }
            const quoteLink = `/simulador?quoteId=${quote.id}&asset=${asset}&currency=${currency}${amountParameter}`;
            return <Card key={quote.id}><CardContent className="space-y-4 p-4"><div className="flex items-start justify-between"><div><h2 className="font-semibold">{PLATFORM_LABELS[quote.platformId] ?? quote.platformId}</h2><p className="mt-1 text-xs text-muted-foreground">Comisiones {quote.feesIncluded ? "incluidas en precio" : "excluidas del precio"}</p></div><Badge variant={quote.freshness === "delayed" ? "warning" : "neutral"}>{quote.freshness === "delayed" ? "Cotización demorada" : "Simulada"}</Badge></div><div className="grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Comprás a</p><p className="mt-1 tabular-nums font-semibold">{formatAmount(quote.buyPriceMicros, currency)}</p>{quote.buyPriceMicros === bestBuy ? <Badge variant="positive">Menor precio comparable</Badge> : null}</div><div className="text-right"><p className="text-xs text-muted-foreground">Vendés a</p><p className="mt-1 tabular-nums font-semibold">{formatAmount(quote.sellPriceMicros, currency)}</p>{quote.sellPriceMicros === bestSell ? <Badge variant="positive">Mayor precio comparable</Badge> : null}</div></div><div className="flex justify-between border-t border-border pt-3 text-sm"><span className="text-muted-foreground">Spread de plataforma</span><span className="tabular-nums">{formatPercent(spread)}</span></div><p className="text-xs text-muted-foreground">Monto permitido: {formatAmount(quote.amountMinimumMicros, currency)} a {formatAmount(quote.amountMaximumMicros, currency)} · Medio: {quote.paymentMethods.join(", ")}</p><Button variant="outline" asChild className="w-full"><Link href={quoteLink}>Simular este precio<HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.8} /></Link></Button></CardContent></Card>;
          })}
        </div>
      )}
      <div className="mt-5 rounded-card border border-border bg-muted/60 p-4 text-xs text-muted-foreground"><p className="font-semibold text-foreground">Lectura de precios</p><p className="mt-1"><HugeiconsIcon icon={Search01Icon} strokeWidth={1.8} className="mr-1 inline size-4" />Comprás a: lo que pagás por una unidad. Vendés a: lo que recibís por una unidad. Spread de plataforma: (compra − venta) / compra.</p></div>
    </>
  );
}
