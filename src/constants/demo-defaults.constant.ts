import type { PersistedArbitrageState, RouteSearchCriteria } from "@/types/arbitrage.types";
import { DEFAULT_CAPITAL, NETWORKS, PAYMENT_METHODS } from "@/constants/arbitrage.constant";

export const DEFAULT_PREFERENCES: PersistedArbitrageState["preferences"] = {
  defaultCapital: DEFAULT_CAPITAL,
  defaultPlatforms: ["platform-a", "platform-b", "platform-c"],
  defaultAssets: ["USDT", "USDC", "DAI"],
  displayCurrency: "ARS",
  maximumDurationMinutes: 30,
  enabledNetworks: [...NETWORKS],
  enabledPaymentMethods: [...PAYMENT_METHODS],
};

export const DEFAULT_PERSISTED_STATE: PersistedArbitrageState = {
  version: 1,
  favoriteRouteIds: [],
  alertRules: [],
  preferences: DEFAULT_PREFERENCES,
  draft: {
    routeId: "ars-usd-usdc-ars",
    capital: DEFAULT_CAPITAL,
    priceAdjustmentPercent: "0",
    costAdjustmentMicros: "0",
  },
};

export const DEFAULT_SEARCH_CRITERIA: RouteSearchCriteria = {
  capitalMicros: 1_000_000_000_000n,
  platforms: ["platform-a", "platform-b", "platform-c"],
  assets: ["USDT", "USDC", "DAI"],
  routeType: "all",
  includeP2P: false,
  minimumGain: { amountMicros: 0n, unit: "ARS" },
  networks: [...NETWORKS],
  paymentMethods: [...PAYMENT_METHODS],
  maximumDurationMinutes: 30,
};
