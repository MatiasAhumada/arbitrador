import { RouteDetailScreen } from "@/features/arbitrage/components/route-detail-screen";

export default async function RoutePage({ params }: { params: Promise<{ routeId: string }> }) {
  const { routeId } = await params;
  return <RouteDetailScreen routeId={routeId} />;
}
