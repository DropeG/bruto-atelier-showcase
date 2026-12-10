## Why

Los precios de la colección **WACHI** actualmente están hardcodeados en `src/pages/WachiCollection.tsx` con un valor único por pieza, desactualizados respecto a la lista oficial de precios y sin reflejar las diferencias por medida en Mesa y Banqueta. Aunque los 4 productos (`set-wachi`, `mesa-wachi`, `silla-wachi`, `banqueta-wachi`) ya existen en la colección `wachi` de Shopify, el sitio los ignora, impidiendo que el cliente actualice precios de forma autónoma desde Shopify Admin.

## What Changes

- **Sincronización en Shopify Admin (colección `wachi`)**: Actualizar los precios de lista reales en CLP y configurar variantes por medida (`Medida`) en los productos de la colección `wachi`:
  - `mesa-wachi`: 3 variantes (`Largo entre 140-156 cm Ancho entre 80-120 cm` → `$2.190.000`, `Largo entre 157-189 cm Ancho entre 80-120 cm` → `$2.390.000`, `Largo entre 190-220 cm Ancho entre 80-120 cm` → `$2.690.000`).
  - `banqueta-wachi`: 3 variantes (`130 X 45 X 45` → `$590.000`, `150 X 45 X 45` → `$640.000`, `160 X 45 X 45` → `$690.000`).
  - `silla-wachi`: precio único `$270.000`.
  - `set-wachi`: precio único `$3.490.000`.
- **Lectura en vivo desde Shopify en WACHI**: Conectar `src/pages/WachiCollection.tsx` a la colección `wachi` vía Storefront API (reutilizando `fetchShopifyCollectionProducts` / `readCachedCollectionProducts` de `collectionStore.ts` con estrategia stale-while-revalidate y fallback local actualizado).
- **Precios por medida en UI y solicitud**:
  - Mostrar `"Desde $..."` en la vista de pieza cuando existan variantes con distintos precios (`Mesa` y `Banqueta`), calculado dinámicamente desde la variante más económica de Shopify.
  - Mostrar cada medida junto con su precio exacto en el selector de medidas.
  - Guardar el precio unitario exacto de la variante seleccionada en `WachiRequestLineItem` para que `WachiRequestDrawer.tsx` calcule subtotales/totales precisos y envíe el `priceAmount` exacto a `api/wachi-draft-order.ts`.
- **Actualización de fallback y tests**: Sincronizar los precios de respaldo en `WachiCollection.tsx`, `src/lib/shopify/mockData.ts` y tests unitarios (`WachiRequestDrawer.test.tsx`, nuevos tests de mapeo/precios WACHI).

## Capabilities

### New Capabilities
- `wachi-shopify-pricing`: Carga en vivo de precios y variantes por medida de la colección WACHI desde Shopify, renderizado de precios por variante (`Desde $...` y precio exacto por medida), y propagación del precio de variante al resumen de solicitud y al Draft Order en Shopify Admin.

### Modified Capabilities
<!-- No existing spec requirements change; existing collection/checkout specs remain intact. -->

## Impact

- **Shopify Admin**: Mutación puntual e idempotente (vía script Node usando `SHOPIFY_ADMIN_TOKEN`, que cuenta con scope `write_products`) sobre los 4 productos de la colección `wachi`.
- **Frontend**: `src/pages/WachiCollection.tsx`, `src/components/WachiRequestDrawer.tsx`, `src/styles/wachi-collection.css`, `src/lib/shopify/mockData.ts` y un nuevo helper/hook de resolución de catálogo WACHI (p. ej. `src/hooks/useWachiCollection.ts` o utilidades en `src/lib/shopify/wachiPricing.ts`).
- **Backend / API**: `api/wachi-draft-order.ts` ya acepta `priceAmount` por ítem; se mantiene compatible sin breaking changes.
- **Tests**: Actualización de `src/components/WachiRequestDrawer.test.tsx` y adición de pruebas para mapeo Shopify → WACHI y precios por variante.
