"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Delete02Icon, Edit01Icon, Notification02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GenericModal, ConfirmModal } from "@/components/common/GenericModal";
import { EmptyState, PageHeading, RouteSummaryCard } from "@/components/common/ArbitrageComponents";
import { useArbitrageSession } from "@/hooks/use-arbitrage-session";
import { formatAmount, formatInputAmount, formatPercent, parseAmountToMicros } from "@/utils/money.util";
import type { AlertRule, RouteEvaluation } from "@/types/arbitrage.types";
import { clientInfoHandler } from "@/utils/handlers/clientHandler";

interface AlertDraft {
  id: string;
  routeId: string;
  threshold: string;
  unit: "ARS" | "percent";
}

const initialDraft: AlertDraft = { id: "", routeId: "ars-usd-usdc-ars", threshold: "1000", unit: "ARS" };

function thresholdLabel(rule: AlertRule): string {
  const threshold = BigInt(rule.thresholdMicros);
  if (rule.unit === "ARS") {
    return formatAmount(threshold, "ARS");
  }
  return formatPercent(Number(threshold * 100n / 1_000_000n));
}

export function FavoritesScreen() {
  const { evaluations, persistedState, setPersistedState, alertMatches, storageAvailable, storageReady } = useArbitrageSession();
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string>("");
  const [draft, setDraft] = useState<AlertDraft>(initialDraft);
  const [formError, setFormError] = useState("");
  const favoriteEvaluations = evaluations.filter((evaluation) => persistedState.favoriteRouteIds.includes(evaluation.route.id));
  const openCreateForm = () => {
    setDraft({ ...initialDraft, routeId: evaluations[0]?.route.id ?? initialDraft.routeId });
    setFormError("");
    setFormOpen(true);
  };
  const openEditForm = (rule: AlertRule) => {
    setDraft({ id: rule.id, routeId: rule.routeId, threshold: formatInputAmount(BigInt(rule.thresholdMicros)), unit: rule.unit });
    setFormError("");
    setFormOpen(true);
  };
  const saveRule = () => {
    const thresholdMicros = parseAmountToMicros(draft.threshold);
    if (!draft.routeId || !thresholdMicros || thresholdMicros <= 0n) {
      setFormError("Elegí una ruta e ingresá un umbral mayor que cero.");
      return;
    }
    const rule: AlertRule = {
      id: draft.id || `alert-${Date.now()}`,
      routeId: draft.routeId,
      thresholdMicros: String(thresholdMicros),
      unit: draft.unit,
      enabled: true,
    };
    setPersistedState((current) => ({
      ...current,
      alertRules: draft.id ? current.alertRules.map((existing) => existing.id === draft.id ? { ...rule, enabled: existing.enabled } : existing) : [...current.alertRules, rule],
    }));
    setFormOpen(false);
    clientInfoHandler(draft.id ? "Regla local actualizada." : "Regla local guardada.");
  };
  const toggleRule = (ruleId: string) => {
    setPersistedState((current) => ({ ...current, alertRules: current.alertRules.map((rule) => rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule) }));
  };
  const deleteRule = () => {
    setPersistedState((current) => ({ ...current, alertRules: current.alertRules.filter((rule) => rule.id !== pendingDelete) }));
    setPendingDelete("");
  };
  const routeName = (evaluation: RouteEvaluation) => evaluation.route.name;

  return (
    <>
      <PageHeading title="Favoritos y alertas" description="Guardá recorridos y configurá reglas que se evalúan al recibir un nuevo snapshot mientras la aplicación está abierta." />
      {storageReady && !storageAvailable ? <p role="status" className="mb-4 rounded-control bg-warning-soft p-3 text-sm text-warning">El navegador no permite guardar cambios. Esta sesión conserva los datos en memoria hasta que cierres la aplicación.</p> : null}
      <section className="mb-7 space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-xl font-semibold">Rutas favoritas</h2><p className="mt-1 text-sm text-muted-foreground">Se reflejan de inmediato en el resumen y el detalle.</p></div></div>{favoriteEvaluations.length === 0 ? <EmptyState title="Todavía no hay favoritos" description="Guardá una ruta con el botón de estrella desde Resumen, Rutas o su detalle." /> : <div className="grid gap-3 xl:grid-cols-2">{favoriteEvaluations.map((evaluation) => <RouteSummaryCard key={evaluation.route.id} evaluation={evaluation} />)}</div>}</section>
      <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-xl font-semibold">Reglas de alerta locales</h2><p className="mt-1 text-sm text-muted-foreground">Las alertas no se envían en segundo plano ni se evalúan con la aplicación cerrada.</p></div><Button onClick={openCreateForm}><HugeiconsIcon icon={Add01Icon} strokeWidth={1.8} />Nueva regla</Button></div>
        {alertMatches.length > 0 ? <Card className="border-success/30 bg-success-soft"><CardContent className="space-y-2 p-4">{alertMatches.map((message) => <p key={message} role="status" className="flex items-center gap-2 text-sm text-success"><HugeiconsIcon icon={Notification02Icon} strokeWidth={1.8} />{message}</p>)}</CardContent></Card> : null}
        {persistedState.alertRules.length === 0 ? <EmptyState title="No configuraste alertas" description="Creá una regla por monto en ARS o rendimiento porcentual para evaluarla localmente en cada actualización." /> : <div className="grid gap-3 xl:grid-cols-2">{persistedState.alertRules.map((rule) => <Card key={rule.id}><CardHeader className="flex flex-row items-start justify-between gap-3"><div><CardTitle className="text-base">{evaluations.find((evaluation) => evaluation.route.id === rule.routeId)?.route.name ?? rule.routeId}</CardTitle><p className="mt-1 text-sm text-muted-foreground">Umbral: {thresholdLabel(rule)}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${rule.enabled ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"}`}>{rule.enabled ? "Activa" : "Pausada"}</span></CardHeader><CardContent className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => toggleRule(rule.id)}>{rule.enabled ? "Pausar" : "Activar"}</Button><Button variant="outline" size="sm" onClick={() => openEditForm(rule)}><HugeiconsIcon icon={Edit01Icon} strokeWidth={1.8} />Editar</Button><Button variant="destructive" size="sm" onClick={() => setPendingDelete(rule.id)}><HugeiconsIcon icon={Delete02Icon} strokeWidth={1.8} />Eliminar</Button></CardContent></Card>)}</div>}
      </section>
      <GenericModal open={formOpen} onOpenChange={setFormOpen} title={draft.id ? "Editar regla de alerta" : "Crear regla de alerta"} description="La coincidencia se evalúa localmente al actualizar un snapshot." size="md" footer={<><Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button><Button onClick={saveRule}>Guardar regla</Button></>}>
        <div className="space-y-4">
          <div className="space-y-2"><label htmlFor="alert-route" className="text-sm font-medium">Recorrido</label><Select value={draft.routeId} onValueChange={(routeId) => setDraft((current) => ({ ...current, routeId }))}><SelectTrigger id="alert-route" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{evaluations.map((evaluation) => <SelectItem key={evaluation.route.id} value={evaluation.route.id}>{routeName(evaluation)}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-[1fr_8rem] gap-2"><div className="space-y-2"><label htmlFor="alert-threshold" className="text-sm font-medium">Umbral</label><Input id="alert-threshold" inputMode="decimal" value={draft.threshold} onChange={(event) => setDraft((current) => ({ ...current, threshold: event.currentTarget.value }))} /></div><div className="space-y-2"><label htmlFor="alert-unit" className="text-sm font-medium">Unidad</label><Select value={draft.unit} onValueChange={(unit) => setDraft((current) => ({ ...current, unit: unit as AlertDraft["unit"] }))}><SelectTrigger id="alert-unit"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ARS">ARS</SelectItem><SelectItem value="percent">%</SelectItem></SelectContent></Select></div></div>
          {formError ? <p role="alert" className="text-sm text-destructive">{formError}</p> : null}
          <p className="text-xs text-muted-foreground">El tipo porcentual compara el rendimiento neto del recorrido. No se envían notificaciones remotas.</p>
        </div>
      </GenericModal>
      <ConfirmModal open={Boolean(pendingDelete)} onOpenChange={(open) => { if (!open) { setPendingDelete(""); } }} title="Eliminar regla" description="La regla local se eliminará de este navegador." onConfirm={deleteRule} variant="destructive" confirmText="Eliminar" />
    </>
  );
}
