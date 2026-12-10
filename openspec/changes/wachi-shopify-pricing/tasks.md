## 1. Shopify Admin Sync (Colección `wachi`)

- [x] 1.1 Crear script idempotente `scripts/sync-wachi-shopify.mjs` que use `SHOPIFY_ADMIN_TOKEN` desde `.env.local` para actualizar precios y variantes `Medida` en los 4 productos de la colección `wachi` (`mesa-wachi`, `banqueta-wachi`, `silla-wachi`, `set-wachi`).
- [x] 1.2 Ejecutar `scripts/sync-wachi-shopify.mjs` y verificar vía Storefront API (`collection(handle: "wachi")`) que las 4 piezas y sus variantes devuelven los precios exactos (`Mesa`: `$2.190.000` / `$2.390.000` / `$2.690.000`; `Banqueta`: `$590.000` / `$640.000` / `$690.000`; `Silla`: `$270.000`; `Set`: `$3.490.000`).

## 2. Datos, Mapeo y Hook de Hidratación WACHI

- [x] 2.1 Crear módulo `src/lib/shopify/wachiPricing.ts` con tipos `WachiSizeOption`, `WachiPiece` (incluyendo `shopifyHandle`, `priceAmount`, `sizeOptions`), formateador de precio (`"Desde $..."` cuando existen múltiples variantes con distinto precio, precio exacto cuando no) y función pura `mergeWachiShopifyProducts(fallbackPieces, shopifyProducts)`.
- [x] 2.2 Crear hook `src/hooks/useWachiCollection.ts` que consuma `collectionStore.ts` (`handle = "wachi"`) con caché de sesión + revalidación en segundo plano y fallback inmediato en modo demo o fallo de red.
- [x] 2.3 Actualizar los precios de respaldo en `src/lib/shopify/mockData.ts` (`silla-coleccion` / WACHI a `3490000`, `mesa-coleccion` a `2190000`) para consistencia en modo demo.

## 3. UI de WACHI y Propagación al Request Drawer / Draft Order

- [x] 3.1 Actualizar `src/pages/WachiCollection.tsx` para usar `FALLBACK_WACHI_PIECES` con los precios vigentes (incluyendo `sizeOptions` por medida) e hidratar en vivo con `useWachiCollection`.
- [x] 3.2 Actualizar el selector de medidas en `src/pages/WachiCollection.tsx` y estilos en `src/styles/wachi-collection.css` para mostrar cada medida junto a su precio CLP exacto (`tabular-nums`) y pasar la opción seleccionada (`label` + `priceAmount`) al agregar a la solicitud.
- [x] 3.3 Actualizar `src/components/WachiRequestDrawer.tsx` (`WachiRequestLineItem`) para usar `unitPriceAmount` por línea (con fallback a `parseClpAmount(item.piece.price)`) en el resumen, totales, confirmación y `priceAmount` enviado a `/api/wachi-draft-order`.

## 4. Pruebas y Verificación

- [x] 4.1 Agregar pruebas unitarias para `mergeWachiShopifyProducts` (hidratación en vivo desde Shopify, cálculo `"Desde $..."`, orden y precios de variantes, y fallback local).
- [x] 4.2 Actualizar `src/components/WachiRequestDrawer.test.tsx` con los precios reales y agregar cobertura para múltiples medidas de una misma pieza con precios independientes enviados a `/api/wachi-draft-order`.
- [x] 4.3 Ejecutar suite de tests (`npm test`) y build (`npm run build`) para verificar que no hay errores de TypeScript ni regresiones.
