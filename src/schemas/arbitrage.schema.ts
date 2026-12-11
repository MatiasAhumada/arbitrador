import { z } from "zod";

const alertRuleSchema = z.object({
  id: z.string().min(1),
  routeId: z.string().min(1),
  thresholdMicros: z.string().regex(/^\d+$/),
  unit: z.enum(["ARS", "percent"]),
  enabled: z.boolean(),
});

const preferencesSchema = z.object({
  defaultCapital: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
  defaultPlatforms: z.array(z.string()),
  defaultAssets: z.array(z.enum(["USDT", "USDC", "DAI"])),
  displayCurrency: z.enum(["ARS", "USD"]),
  maximumDurationMinutes: z.number().int().positive(),
  enabledNetworks: z.array(z.enum(["Polygon", "Arbitrum", "Ethereum"])),
  enabledPaymentMethods: z.array(z.enum(["Transferencia bancaria", "Mercado Pago", "Efectivo"])),
});

export const persistedArbitrageStateSchema = z.object({
  version: z.literal(1),
  favoriteRouteIds: z.array(z.string()),
  alertRules: z.array(alertRuleSchema),
  preferences: preferencesSchema,
  draft: z.object({
    routeId: z.string(),
    capital: z.string(),
    priceAdjustmentPercent: z.string(),
    costAdjustmentMicros: z.string(),
  }),
});
