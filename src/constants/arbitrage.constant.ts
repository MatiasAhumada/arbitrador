export const FINANCIAL_SCALE = 1_000_000n;
export const BASIS_POINT_SCALE = 10_000;
export const MAX_CAPITAL_MICROS = 1_000_000_000_000_000_000n;
export const DEFAULT_CAPITAL = "1000000";
export const DEMO_STORAGE_KEY = "delta-arbitrage:v1";
export const DEMO_SCENARIOS = ["normal", "delayed", "incomplete", "error"] as const;
export const PLATFORM_LABELS: Record<string, string> = {
  "platform-a": "Plataforma A",
  "platform-b": "Plataforma B",
  "platform-c": "Plataforma C",
};
export const ASSET_LABELS = ["USDT", "USDC", "DAI"] as const;
export const NETWORKS = ["Polygon", "Arbitrum", "Ethereum"] as const;
export const PAYMENT_METHODS = ["Transferencia bancaria", "Mercado Pago", "Efectivo"] as const;
export const NAVIGATION = [
  { href: "/", label: "Resumen", icon: "dashboard" },
  { href: "/cotizaciones", label: "Cotizaciones", icon: "currency" },
  { href: "/rutas", label: "Rutas", icon: "route" },
  { href: "/simulador", label: "Simulador", icon: "calculator" },
  { href: "/favoritos", label: "Favoritos y alertas", icon: "star" },
  { href: "/configuracion", label: "Configuración", icon: "settings" },
] as const;
