"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Settings01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmModal } from "@/components/common/GenericModal";
import { PageHeading } from "@/components/common/ArbitrageComponents";
import { DEFAULT_PERSISTED_STATE } from "@/constants/demo-defaults.constant";
import { DEMO_SCENARIOS, NETWORKS, PAYMENT_METHODS } from "@/constants/arbitrage.constant";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { clientInfoHandler } from "@/utils/handlers/clientHandler";
import type { AssetCode, FiatCurrency, PersistedArbitrageState, RouteSearchCriteria } from "@/types/arbitrage.types";
import type { DemoScenario } from "@/hooks/use-arbitrage-session";
import { parseAmountToMicros } from "@/utils/money.util";

const ASSETS: AssetCode[] = ["USDT", "USDC", "DAI"];

function isFiatCurrency(value: string): value is FiatCurrency {
  return value === "ARS" || value === "USD";
}

function isDemoScenario(value: string): value is DemoScenario {
  return DEMO_SCENARIOS.some((scenario) => scenario === value);
}

const scenarioLabels: Record<DemoScenario, string> = {
  normal: "Normal · datos deterministas",
  delayed: "Demorado · cotización vieja",
  incomplete: "Incompleto · retiro desconocido",
  error: "Error de proveedor · para QA",
};

export function SettingsScreen() {
  const { persistedState, platforms, setPersistedState, searchCriteria, applySearch, scenario, setScenario, storageAvailable, storageReady } = useArbitrageSession();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const preferences = persistedState.preferences;
  const toggleArrayValue = <Value extends string>(values: Value[], nextValue: Value, checked: boolean): Value[] => {
    if (checked) {
      return values.includes(nextValue) ? values : [...values, nextValue];
    }
    return values.filter((value) => value !== nextValue);
  };
  const updatePreferences = (patch: Partial<PersistedArbitrageState["preferences"]>) => {
    setPersistedState((current) => ({ ...current, preferences: { ...current.preferences, ...patch } }));
  };
  const restoreSettings = () => {
    setPersistedState((current) => ({ ...current, preferences: DEFAULT_PERSISTED_STATE.preferences }));
    const nextCriteria: RouteSearchCriteria = {
      ...searchCriteria,
      capitalMicros: 1_000_000_000_000n,
      platforms: [...DEFAULT_PERSISTED_STATE.preferences.defaultPlatforms],
      assets: [...DEFAULT_PERSISTED_STATE.preferences.defaultAssets],
      networks: [...DEFAULT_PERSISTED_STATE.preferences.enabledNetworks],
      paymentMethods: [...DEFAULT_PERSISTED_STATE.preferences.enabledPaymentMethods],
      maximumDurationMinutes: DEFAULT_PERSISTED_STATE.preferences.maximumDurationMinutes,
      routeType: "all",
      includeP2P: false,
      minimumGain: { amountMicros: 0n, unit: "ARS" },
    };
    applySearch(nextCriteria);
    setScenario("normal");
    setConfirmResetOpen(false);
    clientInfoHandler("Se restauraron las preferencias de demostración.");
  };
  const saveSettings = () => {
    const defaultCapitalMicros = parseAmountToMicros(preferences.defaultCapital);
    if (!defaultCapitalMicros || defaultCapitalMicros <= 0n) {
      setFormError("Ingresá un capital predeterminado mayor que cero en formato es-AR.");
      return;
    }
    if (preferences.defaultPlatforms.length === 0 || preferences.defaultAssets.length === 0) {
      setFormError("Elegí al menos una plataforma y un activo para la búsqueda predeterminada.");
      return;
    }
    setFormError("");
    const nextCriteria: RouteSearchCriteria = {
      ...searchCriteria,
      capitalMicros: defaultCapitalMicros,
      platforms: preferences.defaultPlatforms,
      assets: preferences.defaultAssets,
      maximumDurationMinutes: preferences.maximumDurationMinutes,
      networks: preferences.enabledNetworks,
      paymentMethods: preferences.enabledPaymentMethods,
    };
    applySearch(nextCriteria);
    clientInfoHandler("Preferencias aplicadas a la próxima búsqueda.");
  };

  return (
    <>
      <PageHeading title="Configuración" description="Ajustá los valores iniciales del catálogo demo y administrá qué plataformas, redes y medios de pago están disponibles." />
      {storageReady && !storageAvailable ? <p role="status" className="mb-4 rounded-control bg-warning-soft p-3 text-sm text-warning">El almacenamiento local no está disponible. Las preferencias quedan en memoria durante esta sesión.</p> : null}
      <div className="space-y-5">
        <Card><CardHeader><CardTitle className="font-heading">Valores predeterminados de búsqueda</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2"><label htmlFor="settings-capital" className="text-sm font-medium">Capital inicial (ARS)</label><Input id="settings-capital" inputMode="decimal" value={preferences.defaultCapital} onChange={(event) => updatePreferences({ defaultCapital: event.currentTarget.value })} /></div>
          <div className="space-y-2"><label htmlFor="settings-currency" className="text-sm font-medium">Moneda inicial en Cotizaciones</label><Select value={preferences.displayCurrency} onValueChange={(displayCurrency) => { if (isFiatCurrency(displayCurrency)) { updatePreferences({ displayCurrency }); } }}><SelectTrigger id="settings-currency"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ARS">ARS</SelectItem><SelectItem value="USD">USD</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><label htmlFor="settings-duration" className="text-sm font-medium">Tiempo máximo de ruta</label><Select value={String(preferences.maximumDurationMinutes)} onValueChange={(rawValue) => updatePreferences({ maximumDurationMinutes: Number(rawValue) })}><SelectTrigger id="settings-duration"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="10">10 minutos</SelectItem><SelectItem value="15">15 minutos</SelectItem><SelectItem value="30">30 minutos</SelectItem><SelectItem value="60">60 minutos</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><label htmlFor="settings-scenario" className="text-sm font-medium">Escenario de demostración</label><Select value={scenario} onValueChange={(nextScenario) => { if (isDemoScenario(nextScenario)) { setScenario(nextScenario); } }}><SelectTrigger id="settings-scenario"><SelectValue /></SelectTrigger><SelectContent>{DEMO_SCENARIOS.map((entry) => <SelectItem key={entry} value={entry}>{scenarioLabels[entry]}</SelectItem>)}</SelectContent></Select></div>
        </CardContent></Card>
        <div className="grid gap-5 xl:grid-cols-2">
          <Card><CardHeader><CardTitle className="font-heading">Plataformas disponibles</CardTitle></CardHeader><CardContent className="space-y-2">{platforms.map((platform) => <label key={platform.id} className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border px-3"><span className="text-sm font-medium">{platform.name}</span><Checkbox aria-label={`Habilitar ${platform.name}`} checked={preferences.defaultPlatforms.includes(platform.id)} onCheckedChange={(checked) => updatePreferences({ defaultPlatforms: toggleArrayValue(preferences.defaultPlatforms, platform.id, checked) })} /></label>)}</CardContent></Card>
          <Card><CardHeader><CardTitle className="font-heading">Activos predeterminados</CardTitle></CardHeader><CardContent className="space-y-2">{ASSETS.map((asset) => <label key={asset} className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border px-3"><span className="text-sm font-medium">{asset}</span><Checkbox checked={preferences.defaultAssets.includes(asset)} onCheckedChange={(checked) => updatePreferences({ defaultAssets: toggleArrayValue(preferences.defaultAssets, asset, checked) })} /></label>)}</CardContent></Card>
        </div>
        {formError ? <p role="alert" className="text-sm font-medium text-destructive">{formError}</p> : null}
        <div className="grid gap-5 xl:grid-cols-2">
          <Card><CardHeader><CardTitle className="font-heading">Redes de retiro habilitadas</CardTitle></CardHeader><CardContent className="space-y-2">{NETWORKS.map((network) => <label key={network} className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border px-3"><span className="text-sm font-medium">{network}</span><Checkbox checked={preferences.enabledNetworks.includes(network)} onCheckedChange={(checked) => updatePreferences({ enabledNetworks: toggleArrayValue(preferences.enabledNetworks, network, checked) })} /></label>)}</CardContent></Card>
          <Card><CardHeader><CardTitle className="font-heading">Medios de pago habilitados</CardTitle></CardHeader><CardContent className="space-y-2">{PAYMENT_METHODS.map((method) => <label key={method} className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border px-3"><span className="text-sm font-medium">{method}</span><Checkbox checked={preferences.enabledPaymentMethods.includes(method)} onCheckedChange={(checked) => updatePreferences({ enabledPaymentMethods: toggleArrayValue(preferences.enabledPaymentMethods, method, checked) })} /></label>)}</CardContent></Card>
        </div>
        <Card className="border-warning/40 bg-warning-soft"><CardContent className="flex gap-3 p-4"><HugeiconsIcon icon={Alert02Icon} strokeWidth={1.8} className="size-5 shrink-0 text-warning" /><div><h2 className="font-semibold text-warning">Datos y alcance de la demostración</h2><p className="mt-1 text-sm text-warning">Los precios son ficticios. La configuración de escenarios demorados, incompletos o fallidos es local y solo sirve para validar estados de la interfaz.</p></div></CardContent></Card>
        <div className="flex flex-wrap justify-between gap-3"><Button variant="outline" onClick={() => setConfirmResetOpen(true)}><HugeiconsIcon icon={Settings01Icon} strokeWidth={1.8} />Restablecer preferencias</Button><Button onClick={saveSettings}><HugeiconsIcon icon={Settings01Icon} strokeWidth={1.8} />Guardar y aplicar</Button></div>
      </div>
      <ConfirmModal open={confirmResetOpen} onOpenChange={setConfirmResetOpen} title="Restablecer preferencias" description="Se reemplazarán los valores de búsqueda predeterminados guardados en este navegador." onConfirm={restoreSettings} confirmText="Restablecer" />
    </>
  );
}
