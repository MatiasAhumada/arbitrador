export type AssetCode = "USD" | "USDT" | "USDC" | "DAI";
export type FiatCurrency = "ARS" | "USD";
export type CurrencyCode = "ARS" | AssetCode;
export type NetworkCode = "Polygon" | "Arbitrum" | "Ethereum";
export type PaymentMethod = "Transferencia bancaria" | "Mercado Pago" | "Efectivo";
export type RouteFreshness = "fresh" | "delayed";
export type RouteVerification = "verified" | "pending";
export type RouteStep =
  | {
      kind: "buy";
      platformId: string;
      from: CurrencyCode;
      to: AssetCode;
      priceMicros: bigint;
      feeBasisPoints: number;
      feeIncluded: boolean;
    }
  | {
      kind: "transfer";
      fromPlatformId: string;
      toPlatformId: string;
      asset: AssetCode;
      network: NetworkCode;
      fixedFeeMicros: bigint | null;
    }
  | {
      kind: "sell";
      platformId: string;
      from: AssetCode;
      to: FiatCurrency;
      priceMicros: bigint;
      feeBasisPoints: number;
      feeIncluded: boolean;
    };

export interface RouteDefinition {
  id: string;
  name: string;
  asset: AssetCode;
  steps: RouteStep[];
  durationMinutes: number;
  freshness: RouteFreshness;
  verification: RouteVerification;
  paymentMethods: PaymentMethod[];
  p2p: boolean;
  note: string;
}

export interface MarketQuote {
  id: string;
  asset: AssetCode;
  currency: FiatCurrency;
  platformId: string;
  buyPriceMicros: bigint;
  sellPriceMicros: bigint;
  buyFeeBasisPoints: number;
  sellFeeBasisPoints: number;
  feesIncluded: boolean;
  freshness: RouteFreshness;
  amountMinimumMicros: bigint;
  amountMaximumMicros: bigint;
  paymentMethods: PaymentMethod[];
}

export interface Platform {
  id: string;
  name: string;
  networks: NetworkCode[];
  paymentMethods: PaymentMethod[];
  p2p: boolean;
}

export interface MarketSnapshot {
  id: string;
  receivedAt: string;
  source: "demo";
  quotes: MarketQuote[];
  routes: RouteDefinition[];
}

export interface RouteSearchCriteria {
  capitalMicros: bigint;
  platforms: string[];
  assets: AssetCode[];
  routeType: "all" | "direct" | "transfer";
  includeP2P: boolean;
  minimumGain: { amountMicros: bigint; unit: "ARS" | "percent" };
  networks: NetworkCode[];
  paymentMethods: PaymentMethod[];
  maximumDurationMinutes: number;
}

export interface RouteStepResult {
  title: string;
  platform: string;
  inputMicros: bigint;
  outputMicros: bigint;
  inputCurrency: CurrencyCode;
  outputCurrency: CurrencyCode;
  priceMicros?: bigint;
  feeMicros?: bigint;
  network?: NetworkCode;
}

export type RouteEvaluation =
  | {
      completeness: "complete";
      route: RouteDefinition;
      capitalInitialMicros: bigint;
      capitalFinalMicros: bigint;
      gainMicros: bigint;
      gainBasisPoints: number;
      equivalentCostsMicros: bigint;
      stepResults: RouteStepResult[];
      pendingConditions: string[];
      freshness: RouteFreshness;
      verification: RouteVerification;
    }
  | {
      completeness: "incomplete";
      route: RouteDefinition;
      reason: string;
      freshness: RouteFreshness;
      verification: RouteVerification;
    };

export interface AlertRule {
  id: string;
  routeId: string;
  thresholdMicros: string;
  unit: "ARS" | "percent";
  enabled: boolean;
}

export interface UserPreferences {
  defaultCapital: string;
  defaultPlatforms: string[];
  defaultAssets: AssetCode[];
  displayCurrency: FiatCurrency;
  maximumDurationMinutes: number;
  enabledNetworks: NetworkCode[];
  enabledPaymentMethods: PaymentMethod[];
}

export interface SavedDraft {
  routeId: string;
  capital: string;
  priceAdjustmentPercent: string;
  costAdjustmentMicros: string;
}

export interface PersistedArbitrageState {
  version: 1;
  favoriteRouteIds: string[];
  alertRules: AlertRule[];
  preferences: UserPreferences;
  draft: SavedDraft;
}
