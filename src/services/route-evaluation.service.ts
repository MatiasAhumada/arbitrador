import { BASIS_POINT_SCALE, FINANCIAL_SCALE } from "@/constants/arbitrage.constant";
import type { CurrencyCode, RouteDefinition, RouteEvaluation, RouteStepResult } from "@/types/arbitrage.types";

function hasKnownFee(feeMicros: bigint | null): feeMicros is bigint {
  return Boolean(feeMicros) || feeMicros === 0n;
}

function applyFee(amountMicros: bigint, basisPoints: number): bigint {
  return amountMicros * BigInt(BASIS_POINT_SCALE - basisPoints) / BigInt(BASIS_POINT_SCALE);
}

function evaluateSteps(route: RouteDefinition, capitalMicros: bigint, includeCosts: boolean): RouteStepResult[] | null {
  const results: RouteStepResult[] = [];
  let currentMicros = capitalMicros;
  let currentCurrency: CurrencyCode = "ARS";

  for (const [stepIndex, step] of route.steps.entries()) {
    if (step.kind === "buy") {
      if (currentCurrency !== step.from || step.priceMicros <= 0n || step.feeBasisPoints < 0 || step.feeBasisPoints >= BASIS_POINT_SCALE) {
        return null;
      }
      const grossOutputMicros = currentMicros * FINANCIAL_SCALE / step.priceMicros;
      let feeBasisPoints = 0;
      if (includeCosts && !step.feeIncluded) {
        feeBasisPoints = step.feeBasisPoints;
      }
      let title = `Convertís a ${step.to}`;
      if (step.from === "ARS" || step.from === "USD") {
        title = `Comprás ${step.to}`;
      }
      const outputMicros = applyFee(grossOutputMicros, feeBasisPoints);
      results.push({
        title,
        platform: step.platformId,
        inputMicros: currentMicros,
        outputMicros,
        inputCurrency: step.from,
        outputCurrency: step.to,
        priceMicros: step.priceMicros,
        feeMicros: grossOutputMicros - outputMicros,
      });
      currentMicros = outputMicros;
      currentCurrency = step.to;
      continue;
    }

    if (step.kind === "transfer") {
      if (currentCurrency !== step.asset || !hasKnownFee(step.fixedFeeMicros)) {
        return null;
      }
      let feeMicros = 0n;
      if (includeCosts) {
        feeMicros = step.fixedFeeMicros;
      }
      if (currentMicros < feeMicros) {
        return null;
      }
      const outputMicros = currentMicros - feeMicros;
      results.push({
        title: `Transferís ${step.asset}`,
        platform: `${step.fromPlatformId} → ${step.toPlatformId}`,
        inputMicros: currentMicros,
        outputMicros,
        inputCurrency: step.asset,
        outputCurrency: step.asset,
        feeMicros,
        network: step.network,
      });
      currentMicros = outputMicros;
      continue;
    }

    if (currentCurrency !== step.from) {
      return null;
    }
    if (step.priceMicros <= 0n || step.feeBasisPoints < 0 || step.feeBasisPoints >= BASIS_POINT_SCALE) {
      return null;
    }
    const grossOutputMicros = currentMicros * step.priceMicros / FINANCIAL_SCALE;
    let feeBasisPoints = 0;
    if (includeCosts && !step.feeIncluded) {
      feeBasisPoints = step.feeBasisPoints;
    }
    const outputMicros = applyFee(grossOutputMicros, feeBasisPoints);
    results.push({
      title: `Vendés ${step.from}`,
      platform: step.platformId,
      inputMicros: currentMicros,
      outputMicros,
      inputCurrency: step.from,
      outputCurrency: step.to,
      priceMicros: step.priceMicros,
      feeMicros: grossOutputMicros - outputMicros,
    });
    currentMicros = outputMicros;
    currentCurrency = step.to;

    if (stepIndex === route.steps.length - 1 && currentCurrency !== "ARS") {
      return null;
    }
  }

  return results;
}

export function evaluateRoute(route: RouteDefinition, capitalMicros: bigint): RouteEvaluation {
  const stepResults = evaluateSteps(route, capitalMicros, true);
  if (!stepResults || capitalMicros <= 0n) {
    let reason = "Los pasos no forman un recorrido compatible con ARS.";
    if (route.steps.some((step) => step.kind === "transfer" && !hasKnownFee(step.fixedFeeMicros))) {
      reason = "Falta confirmar el costo de retiro para completar el cálculo.";
    }
    return {
      completeness: "incomplete",
      route,
      reason,
      freshness: route.freshness,
      verification: route.verification,
    };
  }

  const costFreeSteps = evaluateSteps(route, capitalMicros, false);
  const capitalFinalMicros = stepResults.at(-1)?.outputMicros ?? capitalMicros;
  const costFreeFinalMicros = costFreeSteps?.at(-1)?.outputMicros ?? capitalFinalMicros;
  const gainMicros = capitalFinalMicros - capitalMicros;
  const gainBasisPoints = Number(gainMicros * 10_000n / capitalMicros);
  const pendingConditions: string[] = [];
  if (route.verification === "pending") {
    pendingConditions.push(route.note);
  }

  return {
    completeness: "complete",
    route,
    capitalInitialMicros: capitalMicros,
    capitalFinalMicros,
    gainMicros,
    gainBasisPoints,
    equivalentCostsMicros: getEquivalentCosts(costFreeFinalMicros, capitalFinalMicros),
    stepResults,
    pendingConditions,
    freshness: route.freshness,
    verification: route.verification,
  };
}

function getEquivalentCosts(costFreeFinalMicros: bigint, capitalFinalMicros: bigint): bigint {
  if (costFreeFinalMicros > capitalFinalMicros) {
    return costFreeFinalMicros - capitalFinalMicros;
  }
  return 0n;
}

export function evaluateRoutes(routes: RouteDefinition[], capitalMicros: bigint): RouteEvaluation[] {
  return routes
    .map((route) => evaluateRoute(route, capitalMicros))
    .sort((left, right) => {
      if (left.completeness === "incomplete") {
        return right.completeness === "incomplete" ? 0 : 1;
      }
      if (right.completeness === "incomplete") {
        return -1;
      }
      if (left.gainMicros === right.gainMicros) {
        return 0;
      }
      return left.gainMicros > right.gainMicros ? -1 : 1;
    });
}

export function filterRouteEvaluations(
  evaluations: RouteEvaluation[],
  criteria: {
    platforms: string[];
    assets: string[];
    routeType: "all" | "direct" | "transfer";
    includeP2P: boolean;
    minimumGainMicros: bigint;
    minimumGainUnit: "ARS" | "percent";
    networks: string[];
    paymentMethods: string[];
    maximumDurationMinutes: number;
  }
): RouteEvaluation[] {
  return evaluations.filter((evaluation) => {
    const route = evaluation.route;
    const routePlatforms = new Set<string>();
    const routeNetworks = new Set<string>();
    for (const step of route.steps) {
      if (step.kind === "buy" || step.kind === "sell") {
        routePlatforms.add(step.platformId);
      }
      if (step.kind === "transfer") {
        routePlatforms.add(step.fromPlatformId);
        routePlatforms.add(step.toPlatformId);
        routeNetworks.add(step.network);
      }
    }
    const includesSelectedPlatforms = criteria.platforms.length > 0 && [...routePlatforms].every((platform) => criteria.platforms.includes(platform));
    const hasMatchingNetwork = routeNetworks.size === 0 || [...routeNetworks].some((network) => criteria.networks.includes(network));
    const hasMatchingPayment = criteria.paymentMethods.length === 0 || route.paymentMethods.some((method) => criteria.paymentMethods.includes(method));
    const matchesGain = evaluation.completeness === "incomplete" || criteria.minimumGainMicros === 0n || (
      criteria.minimumGainUnit === "ARS"
        ? evaluation.gainMicros >= criteria.minimumGainMicros
        : BigInt(evaluation.gainBasisPoints) * 10_000n >= criteria.minimumGainMicros
    );
    let matchesType = true;
    const hasTransfer = route.steps.some((step) => step.kind === "transfer");
    if (criteria.routeType === "transfer") {
      matchesType = hasTransfer;
    }
    if (criteria.routeType === "direct") {
      matchesType = !hasTransfer;
    }
    return (
      includesSelectedPlatforms &&
      criteria.assets.includes(route.asset) &&
      (criteria.includeP2P || !route.p2p) &&
      route.durationMinutes <= criteria.maximumDurationMinutes &&
      matchesGain &&
      matchesType &&
      hasMatchingNetwork &&
      hasMatchingPayment
    );
  });
}
