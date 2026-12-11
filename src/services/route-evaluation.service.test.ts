import assert from "node:assert/strict";
import test from "node:test";
import { demoMarketProvider } from "@/providers/demo/demo-market.provider";
import { evaluateRoute, evaluateRoutes, filterRouteEvaluations } from "@/services/route-evaluation.service";
import type { RouteDefinition } from "@/types/arbitrage.types";

const initialCapital = 1_000_000_000_000n;

test("USDC transfer route reconciles fees, output, and equivalent costs", async () => {
  const snapshot = await demoMarketProvider.getSnapshot();
  const route = snapshot.routes.find((candidate) => candidate.id === "ars-usd-usdc-ars");
  assert.ok(route);
  const result = evaluateRoute(route, initialCapital);
  assert.equal(result.completeness, "complete");
  if (result.completeness !== "complete") {
    return;
  }
  assert.equal(result.capitalFinalMicros, 1_018_630_656_000n);
  assert.equal(result.gainMicros, 18_630_656_000n);
  assert.equal(result.equivalentCostsMicros, 5_369_344_000n);
  assert.equal(result.stepResults[2]?.feeMicros, 1_000_000n);
});

test("unknown withdrawal cost remains incomplete", async () => {
  const snapshot = await demoMarketProvider.getSnapshot();
  const route = snapshot.routes.find((candidate) => candidate.id === "ars-usdc-incomplete");
  assert.ok(route);
  const result = evaluateRoute(route, initialCapital);
  assert.equal(result.completeness, "incomplete");
});

test("DAI remains distinct from USDT and USDC with its own calculated result", async () => {
  const snapshot = await demoMarketProvider.getSnapshot();
  const evaluations = evaluateRoutes(snapshot.routes, initialCapital);
  const dai = evaluations.find((evaluation) => evaluation.route.id === "ars-dai-ars");
  assert.ok(dai);
  assert.equal(dai.route.asset, "DAI");
  assert.equal(dai.completeness, "complete");
  if (dai.completeness === "complete") {
    assert.ok(dai.gainMicros >= 349_000_000n);
    assert.ok(dai.gainMicros < 351_000_000n);
  }
});

test("fixed transfer fee affects smaller and larger capital by different percentages", async () => {
  const snapshot = await demoMarketProvider.getSnapshot();
  const route = snapshot.routes.find((candidate) => candidate.id === "ars-usd-usdc-ars");
  assert.ok(route);
  const smaller = evaluateRoute(route, 500_000_000_000n);
  const larger = evaluateRoute(route, 2_000_000_000_000n);
  assert.equal(smaller.completeness, "complete");
  assert.equal(larger.completeness, "complete");
  if (smaller.completeness === "complete" && larger.completeness === "complete") {
    assert.equal(smaller.stepResults[2]?.feeMicros, 1_000_000n);
    assert.equal(larger.stepResults[2]?.feeMicros, 1_000_000n);
    assert.ok(smaller.gainBasisPoints < larger.gainBasisPoints);
  }
});

test("invalid price and fee inputs do not produce a fake calculable route", () => {
  const invalidRoute: RouteDefinition = {
    id: "invalid",
    name: "invalid",
    asset: "USDT",
    steps: [
      { kind: "buy", platformId: "platform-a", from: "ARS", to: "USDT", priceMicros: 0n, feeBasisPoints: 0, feeIncluded: false },
      { kind: "sell", platformId: "platform-a", from: "USDT", to: "ARS", priceMicros: 1_000_000_000n, feeBasisPoints: 0, feeIncluded: false },
    ],
    durationMinutes: 1,
    freshness: "fresh",
    verification: "verified",
    paymentMethods: ["Transferencia bancaria"],
    p2p: false,
    note: "Fixture inválida para la prueba.",
  };
  assert.equal(evaluateRoute(invalidRoute, initialCapital).completeness, "incomplete");
});

test("route filters respect selected assets, networks, and P2P inclusion", async () => {
  const snapshot = await demoMarketProvider.getSnapshot();
  const evaluations = evaluateRoutes(snapshot.routes, initialCapital);
  const common = {
    platforms: ["platform-a", "platform-b", "platform-c"],
    assets: ["USDC"] as string[],
    routeType: "all" as const,
    includeP2P: false,
    minimumGainMicros: 0n,
    minimumGainUnit: "ARS" as const,
    networks: ["Polygon"] as string[],
    paymentMethods: ["Transferencia bancaria"] as string[],
    maximumDurationMinutes: 30,
  };
  const withoutP2P = filterRouteEvaluations(evaluations, common);
  const withP2P = filterRouteEvaluations(evaluations, { ...common, includeP2P: true });
  assert.equal(withoutP2P.some((evaluation) => evaluation.route.p2p), false);
  assert.ok(withP2P.length >= withoutP2P.length);
  assert.ok(withP2P.every((evaluation) => evaluation.route.asset === "USDC"));
});
