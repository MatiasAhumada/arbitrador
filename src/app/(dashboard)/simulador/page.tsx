import { SimulatorScreen } from "@/features/simulator/components/simulator-screen";

export default async function SimulatorPage({ searchParams }: { searchParams: Promise<{ routeId?: string; quoteId?: string; amount?: string }> }) {
  const query = await searchParams;
  return <SimulatorScreen initialRouteId={query.routeId ?? ""} quoteId={query.quoteId ?? ""} initialAmount={query.amount ?? ""} />;
}
