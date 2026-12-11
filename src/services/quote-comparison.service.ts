import type { MarketQuote } from "@/types/arbitrage.types";

export function lowestBuyPrice(quotes: MarketQuote[]): bigint {
  let lowest = quotes[0]?.buyPriceMicros ?? 0n;
  for (const quote of quotes) {
    if (quote.buyPriceMicros < lowest) {
      lowest = quote.buyPriceMicros;
    }
  }
  return lowest;
}

export function highestSellPrice(quotes: MarketQuote[]): bigint {
  let highest = quotes[0]?.sellPriceMicros ?? 0n;
  for (const quote of quotes) {
    if (quote.sellPriceMicros > highest) {
      highest = quote.sellPriceMicros;
    }
  }
  return highest;
}

export function spreadBasisPoints(quote: MarketQuote): number {
  if (quote.buyPriceMicros <= 0n) {
    return 0;
  }
  return Number((quote.buyPriceMicros - quote.sellPriceMicros) * 10_000n / quote.buyPriceMicros);
}
