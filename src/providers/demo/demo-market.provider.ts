import type { MarketSnapshot, Platform, RouteDefinition } from "@/types/arbitrage.types";
import { PLATFORM_LABELS } from "@/constants/arbitrage.constant";

export const DEMO_PLATFORMS: Platform[] = [
  {
    id: "platform-a",
    name: PLATFORM_LABELS["platform-a"],
    networks: ["Polygon", "Arbitrum"],
    paymentMethods: ["Transferencia bancaria", "Mercado Pago"],
    p2p: false,
  },
  {
    id: "platform-b",
    name: PLATFORM_LABELS["platform-b"],
    networks: ["Polygon", "Ethereum"],
    paymentMethods: ["Transferencia bancaria", "Efectivo"],
    p2p: true,
  },
  {
    id: "platform-c",
    name: PLATFORM_LABELS["platform-c"],
    networks: ["Arbitrum", "Ethereum"],
    paymentMethods: ["Mercado Pago", "Efectivo"],
    p2p: false,
  },
];

function getPlatforms(): Platform[] {
  return DEMO_PLATFORMS.map((platform) => ({
    ...platform,
    networks: [...platform.networks],
    paymentMethods: [...platform.paymentMethods],
  }));
}

const routeDefinitions: RouteDefinition[] = [
  {
    id: "ars-usd-usdc-ars",
    name: "ARS → USD → USDC → ARS",
    asset: "USDC",
    steps: [
      { kind: "buy", platformId: "platform-a", from: "ARS", to: "USD", priceMicros: 1_250_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "buy", platformId: "platform-a", from: "USD", to: "USDC", priceMicros: 1_000_000n, feeBasisPoints: 20, feeIncluded: false },
      { kind: "transfer", fromPlatformId: "platform-a", toPlatformId: "platform-b", asset: "USDC", network: "Polygon", fixedFeeMicros: 1_000_000n },
      { kind: "sell", platformId: "platform-b", from: "USDC", to: "ARS", priceMicros: 1_280_000_000n, feeBasisPoints: 20, feeIncluded: false },
    ],
    durationMinutes: 12,
    freshness: "fresh",
    verification: "pending",
    paymentMethods: ["Transferencia bancaria"],
    p2p: false,
    note: "Verificar el límite diario de retiro en Plataforma A.",
  },
  {
    id: "ars-usdt-ars",
    name: "ARS → USDT → ARS",
    asset: "USDT",
    steps: [
      { kind: "buy", platformId: "platform-a", from: "ARS", to: "USDT", priceMicros: 1_260_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "sell", platformId: "platform-c", from: "USDT", to: "ARS", priceMicros: 1_271_600_000n, feeBasisPoints: 0, feeIncluded: false },
    ],
    durationMinutes: 8,
    freshness: "fresh",
    verification: "verified",
    paymentMethods: ["Mercado Pago"],
    p2p: false,
    note: "Compra y venta simuladas sin comisión explícita.",
  },
  {
    id: "ars-dai-ars",
    name: "ARS → DAI → ARS",
    asset: "DAI",
    steps: [
      { kind: "buy", platformId: "platform-b", from: "ARS", to: "DAI", priceMicros: 1_250_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "transfer", fromPlatformId: "platform-b", toPlatformId: "platform-a", asset: "DAI", network: "Polygon", fixedFeeMicros: 1_000_000n },
      { kind: "sell", platformId: "platform-a", from: "DAI", to: "ARS", priceMicros: 1_252_002_503n, feeBasisPoints: 0, feeIncluded: false },
    ],
    durationMinutes: 15,
    freshness: "fresh",
    verification: "pending",
    paymentMethods: ["Transferencia bancaria"],
    p2p: false,
    note: "Verificar el cupo de retiro de DAI en Plataforma B.",
  },
  {
    id: "ars-usd-usdt-ars",
    name: "ARS → USD → USDT → ARS",
    asset: "USDT",
    steps: [
      { kind: "buy", platformId: "platform-c", from: "ARS", to: "USD", priceMicros: 1_275_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "buy", platformId: "platform-c", from: "USD", to: "USDT", priceMicros: 1_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "transfer", fromPlatformId: "platform-c", toPlatformId: "platform-b", asset: "USDT", network: "Arbitrum", fixedFeeMicros: 1_000_000n },
      { kind: "sell", platformId: "platform-b", from: "USDT", to: "ARS", priceMicros: 1_268_000_000n, feeBasisPoints: 20, feeIncluded: false },
    ],
    durationMinutes: 18,
    freshness: "delayed",
    verification: "verified",
    paymentMethods: ["Efectivo"],
    p2p: false,
    note: "Las cotizaciones de este recorrido están demoradas.",
  },
  {
    id: "ars-usdc-incomplete",
    name: "ARS → USDC → ARS",
    asset: "USDC",
    steps: [
      { kind: "buy", platformId: "platform-b", from: "ARS", to: "USDC", priceMicros: 1_268_000_000n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "transfer", fromPlatformId: "platform-b", toPlatformId: "platform-c", asset: "USDC", network: "Ethereum", fixedFeeMicros: null },
      { kind: "sell", platformId: "platform-c", from: "USDC", to: "ARS", priceMicros: 1_258_000_000n, feeBasisPoints: 20, feeIncluded: false },
    ],
    durationMinutes: 10,
    freshness: "fresh",
    verification: "pending",
    paymentMethods: ["Transferencia bancaria"],
    p2p: false,
    note: "La comisión de retiro en Ethereum no está disponible en esta simulación.",
  },
  {
    id: "p2p-usdc-ars",
    name: "ARS → USDC P2P → ARS",
    asset: "USDC",
    steps: [
      { kind: "buy", platformId: "platform-b", from: "ARS", to: "USDC", priceMicros: 1_250_000_000n, feeBasisPoints: 10, feeIncluded: false },
      { kind: "sell", platformId: "platform-c", from: "USDC", to: "ARS", priceMicros: 1_268_000_000n, feeBasisPoints: 10, feeIncluded: false },
    ],
    durationMinutes: 20,
    freshness: "fresh",
    verification: "pending",
    paymentMethods: ["Mercado Pago"],
    p2p: true,
    note: "Recorrido P2P de demostración; revisar el medio de pago.",
  },
];

function createQuotes() {
  const entries = [
    ["USDC", "ARS", "platform-a", 1_252_500_000n, 1_245_000_000n, 20, 0, true, "fresh", "Transferencia bancaria"],
    ["USDC", "ARS", "platform-b", 1_285_000_000n, 1_280_000_000n, 0, 20, false, "fresh", "Transferencia bancaria"],
    ["USDC", "ARS", "platform-c", 1_268_000_000n, 1_258_000_000n, 0, 0, false, "delayed", "Mercado Pago"],
    ["USDT", "ARS", "platform-a", 1_260_000_000n, 1_252_000_000n, 0, 0, false, "fresh", "Transferencia bancaria"],
    ["USDT", "ARS", "platform-c", 1_271_600_000n, 1_263_000_000n, 0, 0, false, "fresh", "Mercado Pago"],
    ["DAI", "ARS", "platform-a", 1_254_000_000n, 1_252_000_000n, 0, 0, false, "fresh", "Transferencia bancaria"],
    ["DAI", "ARS", "platform-b", 1_250_000_000n, 1_249_000_000n, 0, 0, false, "fresh", "Transferencia bancaria"],
    ["USDC", "USD", "platform-a", 1_004_000n, 998_000n, 20, 0, true, "fresh", "Transferencia bancaria"],
    ["USDC", "USD", "platform-b", 1_010_000n, 1_006_000n, 0, 20, false, "fresh", "Transferencia bancaria"],
    ["USDT", "USD", "platform-a", 1_006_000n, 1_001_000n, 0, 0, false, "fresh", "Transferencia bancaria"],
    ["DAI", "USD", "platform-c", 1_012_000n, 1_009_000n, 0, 0, false, "fresh", "Mercado Pago"],
  ] as const;
  return entries.map((entry, index) => ({
    id: `quote-${index + 1}`,
    asset: entry[0],
    currency: entry[1],
    platformId: entry[2],
    buyPriceMicros: entry[3],
    sellPriceMicros: entry[4],
    buyFeeBasisPoints: entry[5],
    sellFeeBasisPoints: entry[6],
    feesIncluded: entry[7],
    freshness: entry[8],
    amountMinimumMicros: 100_000_000n,
    amountMaximumMicros: 10_000_000_000_000n,
    paymentMethods: [entry[9]],
  }));
}

export const demoMarketProvider = {
  getPlatforms,
  async getSnapshot(scenario: "normal" | "delayed" | "incomplete" | "error" = "normal"): Promise<MarketSnapshot> {
    await new Promise<void>((resolve) => setTimeout(resolve, 220));
    if (scenario === "error") {
      throw new Error("El proveedor de demostración no pudo entregar un nuevo snapshot.");
    }
    const routes = routeDefinitions.map((route) => {
      if (scenario !== "delayed" || route.id !== "ars-usdc-incomplete") {
        return route;
      }
      return { ...route, freshness: "delayed" as const };
    });
    return {
      id: `demo-${Date.now()}`,
      receivedAt: new Date().toISOString(),
      source: "demo",
      quotes: createQuotes(),
      routes,
    };
  },
};
