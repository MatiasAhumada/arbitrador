"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { DEFAULT_PERSISTED_STATE, DEFAULT_SEARCH_CRITERIA } from "@/constants/demo-defaults.constant";
import { NETWORKS, PAYMENT_METHODS } from "@/constants/arbitrage.constant";
import { arbitrageStorageProvider } from "@/providers/browser/arbitrage-storage.provider";
import { demoMarketProvider } from "@/providers/demo/demo-market.provider";
import { clientErrorHandler, clientInfoHandler } from "@/utils/handlers/clientHandler";
import { formatInputAmount, parseAmountToMicros } from "@/utils/money.util";
import { evaluateRoutes, filterRouteEvaluations } from "@/services/route-evaluation.service";
import type { AssetCode, MarketSnapshot, NetworkCode, PaymentMethod, PersistedArbitrageState, Platform, RouteEvaluation, RouteSearchCriteria } from "@/types/arbitrage.types";

export type DemoScenario = "normal" | "delayed" | "incomplete" | "error";

function isAssetCode(value: string): value is AssetCode {
  return value === "USDT" || value === "USDC" || value === "DAI";
}

function isNetworkCode(value: string): value is NetworkCode {
  return NETWORKS.some((network) => network === value);
}

function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.some((method) => method === value);
}

interface ArbitrageSessionValue {
  snapshot: MarketSnapshot | null;
  platforms: Platform[];
  evaluations: RouteEvaluation[];
  visibleEvaluations: RouteEvaluation[];
  searchCriteria: RouteSearchCriteria;
  appliedCriteria: RouteSearchCriteria;
  setSearchCriteria: Dispatch<SetStateAction<RouteSearchCriteria>>;
  searchError: string;
  applySearch: (nextCriteria?: RouteSearchCriteria) => boolean;
  refresh: () => Promise<void>;
  refreshing: boolean;
  loadError: boolean;
  persistedState: PersistedArbitrageState;
  setPersistedState: Dispatch<SetStateAction<PersistedArbitrageState>>;
  storageReady: boolean;
  storageAvailable: boolean;
  alertMatches: string[];
  scenario: DemoScenario;
  setScenario: Dispatch<SetStateAction<DemoScenario>>;
  addFavorite: (routeId: string) => void;
  removeFavorite: (routeId: string) => void;
  isFavorite: (routeId: string) => boolean;
}

const ArbitrageSessionContext = createContext<ArbitrageSessionValue | null>(null);

export function ArbitrageSessionProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);
  const platforms = useMemo(() => demoMarketProvider.getPlatforms(), []);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [searchCriteria, setSearchCriteria] = useState(DEFAULT_SEARCH_CRITERIA);
  const [appliedCriteria, setAppliedCriteria] = useState(DEFAULT_SEARCH_CRITERIA);
  const [searchError, setSearchError] = useState("");
  const [persistedState, setPersistedState] = useState(DEFAULT_PERSISTED_STATE);
  const [storageReady, setStorageReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [alertMatches, setAlertMatches] = useState<string[]>([]);
  const [scenario, setScenario] = useState<DemoScenario>("normal");
  const requestSequence = useRef(0);
  const currentCriteria = useRef(appliedCriteria);
  const currentAlertRules = useRef(persistedState.alertRules);

  useEffect(() => {
    currentCriteria.current = appliedCriteria;
    currentAlertRules.current = persistedState.alertRules;
  }, [appliedCriteria, persistedState.alertRules]);

  const loadSnapshot = useCallback(async (selectedScenario: DemoScenario, announceSuccess: boolean) => {
    const requestId = requestSequence.current + 1;
    requestSequence.current = requestId;
    setRefreshing(true);
    setLoadError(false);
    try {
      const nextSnapshot = await demoMarketProvider.getSnapshot(selectedScenario);
      if (requestId !== requestSequence.current) {
        return;
      }
      setSnapshot(nextSnapshot);
      setRefreshing(false);
      const freshEvaluations = evaluateRoutes(nextSnapshot.routes, currentCriteria.current.capitalMicros);
      const matches = currentAlertRules.current.flatMap((rule) => {
        if (!rule.enabled) {
          return [];
        }
        const match = freshEvaluations.find((evaluation) => evaluation.route.id === rule.routeId);
        if (!match || match.completeness === "incomplete") {
          return [];
        }
        const ruleThreshold = BigInt(rule.thresholdMicros);
        let thresholdReached = match.gainMicros >= ruleThreshold;
        if (rule.unit === "percent") {
          thresholdReached = BigInt(match.gainBasisPoints) * 10_000n >= ruleThreshold;
        }
        if (!thresholdReached) {
          return [];
        }
        return [`${match.route.name}: alcanzó ${rule.unit === "ARS" ? "el monto" : "el porcentaje"} de tu regla local.`];
      });
      setAlertMatches(matches);
      if (announceSuccess) {
        if (matches.length > 0) {
          clientInfoHandler(`Actualización demo completada. ${matches.length} regla(s) local(es) coinciden.`);
        } else {
          clientInfoHandler("Snapshot de demostración actualizado.");
        }
      }
    } catch (error) {
      if (requestId === requestSequence.current) {
        setRefreshing(false);
        setLoadError(true);
        clientErrorHandler(error, () => undefined, { defaultMessage: "No se pudo actualizar el catálogo de demostración." });
      }
    }
  }, []);

  useEffect(() => {
    const restoredState = arbitrageStorageProvider.load();
    setPersistedState(restoredState);
    let restoredCriteria: RouteSearchCriteria = {
      ...DEFAULT_SEARCH_CRITERIA,
      capitalMicros: parseAmountToMicros(restoredState.preferences.defaultCapital) ?? DEFAULT_SEARCH_CRITERIA.capitalMicros,
      platforms: restoredState.preferences.defaultPlatforms,
      assets: restoredState.preferences.defaultAssets,
      networks: restoredState.preferences.enabledNetworks,
      paymentMethods: restoredState.preferences.enabledPaymentMethods,
      maximumDurationMinutes: restoredState.preferences.maximumDurationMinutes,
    };
    const query = new URLSearchParams(window.location.search);
    const capitalFromQuery = query.get("capital");
    const platformsFromQuery = query.get("platforms");
    const assetsFromQuery = query.get("assets");
    if (capitalFromQuery) {
      const capitalMicros = parseAmountToMicros(capitalFromQuery);
      if (capitalMicros && capitalMicros > 0n) {
        restoredCriteria = { ...restoredCriteria, capitalMicros };
      }
    }
    if (query.has("platforms")) {
      const allowedPlatforms = new Set(platforms.map((platform) => platform.id));
      const selectedPlatforms = (platformsFromQuery ?? "").split(",").filter((platformId) => allowedPlatforms.has(platformId));
      if (selectedPlatforms.length > 0) {
        restoredCriteria = { ...restoredCriteria, platforms: selectedPlatforms };
      }
    }
    if (query.has("assets")) {
      const selectedAssets = (assetsFromQuery ?? "").split(",").filter(isAssetCode);
      if (selectedAssets.length > 0) {
        restoredCriteria = { ...restoredCriteria, assets: selectedAssets };
      }
    }
    const routeType = query.get("routeType");
    if (routeType === "all" || routeType === "direct" || routeType === "transfer") {
      restoredCriteria = { ...restoredCriteria, routeType };
    }
    const includeP2P = query.get("includeP2P");
    if (includeP2P === "true" || includeP2P === "false") {
      restoredCriteria = { ...restoredCriteria, includeP2P: includeP2P === "true" };
    }
    const minimumGain = query.get("minimumGain");
    const minimumGainUnit = query.get("minimumGainUnit");
    if (query.has("minimumGain") && (minimumGainUnit === "ARS" || minimumGainUnit === "percent")) {
      const minimumGainMicros = parseAmountToMicros(minimumGain ?? "");
      if (minimumGainMicros || minimumGainMicros === 0n) {
        restoredCriteria = { ...restoredCriteria, minimumGain: { amountMicros: minimumGainMicros, unit: minimumGainUnit } };
      }
    }
    const selectedNetworks = query.get("networks");
    if (query.has("networks")) {
      const networks = (selectedNetworks ?? "").split(",").filter(isNetworkCode);
      restoredCriteria = { ...restoredCriteria, networks };
    }
    const selectedPayments = query.get("paymentMethods");
    if (query.has("paymentMethods")) {
      const paymentMethods = (selectedPayments ?? "").split(",").filter(isPaymentMethod);
      restoredCriteria = { ...restoredCriteria, paymentMethods };
    }
    const maximumDuration = Number(query.get("maximumDuration"));
    if ([10, 15, 30, 60].includes(maximumDuration)) {
      restoredCriteria = { ...restoredCriteria, maximumDurationMinutes: maximumDuration };
    }
    setSearchCriteria(restoredCriteria);
    setAppliedCriteria(restoredCriteria);
    setStorageAvailable(arbitrageStorageProvider.isAvailable());
    setStorageReady(true);
    void loadSnapshot("normal", false);
  }, [loadSnapshot, platforms]);

  useEffect(() => {
    if (!storageReady) {
      return;
    }
    const storedSuccessfully = arbitrageStorageProvider.save(persistedState);
    setStorageAvailable(storedSuccessfully);
  }, [persistedState, storageReady]);

  const evaluations = useMemo(() => {
    if (!snapshot) {
      return [];
    }
    return evaluateRoutes(snapshot.routes, appliedCriteria.capitalMicros);
  }, [appliedCriteria.capitalMicros, snapshot]);

  const visibleEvaluations = useMemo(() => {
    return filterRouteEvaluations(evaluations, {
      platforms: appliedCriteria.platforms,
      assets: appliedCriteria.assets,
      routeType: appliedCriteria.routeType,
      includeP2P: appliedCriteria.includeP2P,
      minimumGainMicros: appliedCriteria.minimumGain.amountMicros,
      minimumGainUnit: appliedCriteria.minimumGain.unit,
      networks: appliedCriteria.networks,
      paymentMethods: appliedCriteria.paymentMethods,
      maximumDurationMinutes: appliedCriteria.maximumDurationMinutes,
    });
  }, [appliedCriteria, evaluations]);

  const applySearch = useCallback((nextCriteria: RouteSearchCriteria = searchCriteria) => {
    if (nextCriteria.platforms.length === 0 || nextCriteria.assets.length === 0) {
      setSearchError("Elegí al menos una plataforma y un activo para buscar.");
      return false;
    }
    if (nextCriteria.capitalMicros <= 0n) {
      setSearchError("El capital debe ser mayor que cero.");
      return false;
    }
    setSearchError("");
    setAppliedCriteria(nextCriteria);
    const query = new URLSearchParams();
    query.set("capital", formatInputAmount(nextCriteria.capitalMicros));
    query.set("platforms", nextCriteria.platforms.join(","));
    query.set("assets", nextCriteria.assets.join(","));
    query.set("routeType", nextCriteria.routeType);
    query.set("includeP2P", String(nextCriteria.includeP2P));
    query.set("minimumGain", formatInputAmount(nextCriteria.minimumGain.amountMicros));
    query.set("minimumGainUnit", nextCriteria.minimumGain.unit);
    query.set("networks", nextCriteria.networks.join(","));
    query.set("paymentMethods", nextCriteria.paymentMethods.join(","));
    query.set("maximumDuration", String(nextCriteria.maximumDurationMinutes));
    window.history.replaceState(null, "", `${window.location.pathname}?${query.toString()}`);
    return true;
  }, [searchCriteria]);

  const refresh = useCallback(async () => {
    await loadSnapshot(scenario, true);
  }, [loadSnapshot, scenario]);

  const addFavorite = useCallback((routeId: string) => {
    setPersistedState((current) => {
      if (current.favoriteRouteIds.includes(routeId)) {
        return current;
      }
      return { ...current, favoriteRouteIds: [...current.favoriteRouteIds, routeId] };
    });
  }, []);

  const removeFavorite = useCallback((routeId: string) => {
    setPersistedState((current) => ({ ...current, favoriteRouteIds: current.favoriteRouteIds.filter((favoriteId) => favoriteId !== routeId) }));
  }, []);

  const isFavorite = useCallback((routeId: string) => persistedState.favoriteRouteIds.includes(routeId), [persistedState.favoriteRouteIds]);

  const contextValue: ArbitrageSessionValue = {
    snapshot,
    platforms,
    evaluations,
    visibleEvaluations,
    searchCriteria,
    appliedCriteria,
    setSearchCriteria,
    searchError,
    applySearch,
    refresh,
    refreshing,
    loadError,
    persistedState,
    setPersistedState,
    storageReady,
    storageAvailable,
    alertMatches,
    scenario,
    setScenario,
    addFavorite,
    removeFavorite,
    isFavorite,
  };

  return <ArbitrageSessionContext.Provider value={contextValue}>{children}</ArbitrageSessionContext.Provider>;
}

export function useArbitrageSession(): ArbitrageSessionValue {
  const contextValue = useContext(ArbitrageSessionContext);
  if (!contextValue) {
    throw new Error("ArbitrageSessionProvider debe envolver las pantallas de Delta Arbitrage.");
  }
  return contextValue;
}
