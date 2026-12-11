# Implementación frontend de Delta Arbitrage

## Alcance entregado

La implementación cubre FE-00 a FE-08 del plan `plan-frontend-delta-arbitrage.md`: shell de navegación responsive; catálogo y proveedor de demostración; evaluación común de rutas; Resumen; Cotizaciones; Rutas y detalle; Simulador; Favoritos y alertas; Configuración y persistencia local. El diseño de Stitch se reconstruyó con componentes y tokens del proyecto; el HTML de referencia no se usa como aplicación.

Las páginas disponibles son `/`, `/cotizaciones`, `/rutas`, `/rutas/[routeId]`, `/simulador`, `/favoritos` y `/configuracion`. La navegación móvil tiene una barra inferior y acceso al resto de secciones. Los controles de búsqueda del Resumen y Rutas usan los mismos criterios y evaluaciones. La vista de Cotizaciones permite comparar compra/venta por activo y pasar valores al Simulador. Las rutas abren su detalle; las rutas incompletas explican qué costo falta. Favoritos persisten umbrales de alerta locales y la configuración permite modificar los criterios iniciales y el escenario de mercado.

## Arquitectura y datos

- `src/types`, `src/schemas` y `src/providers/demo`: contratos, validación y proveedor desacoplado de la UI.
- `src/services/route-evaluation.service.ts`: cálculo compartido para resultados, filtros, KPI y detalle. `quote-comparison.service.ts` centraliza mejor compra/venta y spread.
- `src/hooks/use-arbitrage-session.tsx`: sesión de interfaz, parámetros de búsqueda y persistencia.
- `src/features/arbitrage`: pantallas por dominio; `src/components/common`: shell y piezas compartidas.
- El almacenamiento local tiene versión, validación Zod y respaldo en memoria si el storage no está disponible.
- No hay acceso a exchanges, backend de mercado, autenticación, operaciones, migraciones ni uso de Prisma desde estas páginas.

## Cálculo y consistencia

La salida y las comisiones se calculan en la misma evaluación que alimenta las tarjetas, filtros y detalles. La comisión fija de retiro reduce el resultado como importe, por lo que su efecto porcentual cambia con el capital. Si el costo de retiro no está informado, la ruta queda incompleta y no se comunica como ganancia calculable. DAI tiene fixture y cálculo propios, separado de USDT y USDC. El catálogo contiene rutas spot y una alternativa P2P identificada como tal. Los escenarios disponibles permiten recorrer casos normales, demora, información incompleta y error de proveedor.

## Ejecución local

Requiere las versiones de dependencias declaradas en el lockfile y pnpm:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

No se requieren credenciales ni base de datos. Verificaciones disponibles:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Validación registrada

- `pnpm lint`: correcto, sin errores ni warnings.
- `pnpm typecheck`: correcto (`tsc --noEmit --incremental false`).
- `pnpm test`: 6/6 pruebas aprobadas para reconciliación de comisiones y salida, retiro desconocido, distinción de DAI, tamaños de capital, entradas inválidas y filtros.
- `pnpm build`: correcto. Next generó las rutas Resumen, Configuración, Cotizaciones, Favoritos, Rutas, detalle dinámico y Simulador.
- HTTP desde el proceso local respondió 200 durante la comprobación de disponibilidad.
- **Pendiente de validación visual/interactiva en el navegador integrado:** se intentó abrir la aplicación con ese navegador. `localhost:3000` resolvió a otra aplicación del entorno y la navegación a `127.0.0.1`, la IP local y `host.docker.internal` fue bloqueada por el puente del navegador. Por ello no se registran recorridos de controles ni capturas a 360, 390, 768 o 1440 px. No se usó un navegador externo ni un runner headless como sustituto.

## Referencia visual

Se mantuvo `diseño/` intacta. La aplicación usa el logo original en `public/brand/delta-labs-logo.png`, tipografía y paleta reconstruidas con tokens semánticos, jerarquía de Resumen enfocada en el rendimiento neto y navegación que prioriza el uso móvil. Se corrigió la representación de costos de transferencia para no confundirlos con porcentaje, se unificaron los KPI con la evaluación compartida, se distinguen redes y activos y los estados incompletos/error/demora no se presentan como oportunidades rentables confirmadas.
