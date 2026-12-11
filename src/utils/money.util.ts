import { FINANCIAL_SCALE, MAX_CAPITAL_MICROS } from "@/constants/arbitrage.constant";
import type { CurrencyCode } from "@/types/arbitrage.types";

export function parseAmountToMicros(rawAmount: string): bigint | null {
  const normalizedAmount = rawAmount.trim().replaceAll(".", "").replace(",", ".");
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalizedAmount)) {
    return null;
  }
  const [wholePart, decimalPart = ""] = normalizedAmount.split(".");
  const micros = BigInt(wholePart) * FINANCIAL_SCALE + BigInt(decimalPart.padEnd(6, "0"));
  if (micros > MAX_CAPITAL_MICROS) {
    return null;
  }
  return micros;
}

export function formatAmount(micros: bigint, currency: CurrencyCode, maximumFractionDigits = 2): string {
  const value = Number(micros) / Number(FINANCIAL_SCALE);
  const localizedValue = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits,
  }).format(value);
  return `${currency} ${localizedValue}`;
}

export function formatAssetAmount(micros: bigint, currency: CurrencyCode): string {
  let fractionDigits = 4;
  if (currency === "ARS" || currency === "USD") {
    fractionDigits = 2;
  }
  return formatAmount(micros, currency, fractionDigits);
}

export function formatPercent(basisPoints: number, digits = 2): string {
  const percentage = basisPoints / 100;
  return `${new Intl.NumberFormat("es-AR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(percentage)} %`;
}

export function parsePlainDecimal(rawAmount: string): bigint | null {
  const normalizedAmount = rawAmount.trim().replaceAll(".", "").replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedAmount)) {
    return null;
  }
  const [wholePart, decimalPart = ""] = normalizedAmount.split(".");
  const micros = BigInt(wholePart) * FINANCIAL_SCALE + BigInt(decimalPart.padEnd(6, "0"));
  if (micros <= 0n || micros > MAX_CAPITAL_MICROS) {
    return null;
  }
  return micros;
}

export function formatInputAmount(micros: bigint): string {
  return (Number(micros) / Number(FINANCIAL_SCALE)).toLocaleString("es-AR", {
    maximumFractionDigits: 2,
    useGrouping: false,
  });
}
