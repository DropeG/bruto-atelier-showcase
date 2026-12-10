## 1. Utilidad compartida y soporte de colores en `collectionStore`

- [x] 1.1 Exportar `formatShopifyDescription` y `extractUniqueProductImages` desde `src/lib/shopify/collectionStore.ts` para reutilizarlas entre CUORO, COSMOS y WACHI
- [x] 1.2 Extender `mapShopifyProductsToPieces` en `src/lib/shopify/collectionStore.ts` para detectar variantes con opción `Color`, construir `colors[]` con swatches y asociar las perspectivas de `cdn.shopify.com` correspondientes a cada color sin pisar la descripción de Shopify

## 2. Conexión completa de COSMOS a Shopify

- [x] 2.1 Conectar `src/pages/CosmosCollection.tsx` a `useShopifyCollection('cosmos', FALLBACK_COSMOS_PIECES)` y pasar `isLoading` a `CollectionShowcase`
- [x] 2.2 Verificar en `src/components/CollectionShowcase.tsx` que cuando el producto proviene de Shopify (`activePiece.shopifyProduct`) la descripción multi-línea de Shopify tenga prioridad sobre `activeColor.description`

## 3. Conexión completa de WACHI a Shopify

- [x] 3.1 Ampliar `WachiPiece` y `mergeWachiShopifyProducts` en `src/lib/shopify/wachiPricing.ts` para iterar en el orden de la colección `wachi` de Shopify e hidratar fotos/perspectivas (`width`/`height` + clases de encuadre fallback), títulos, descripciones multi-línea (`formatShopifyDescription`), medidas, precios y piezas nuevas
- [x] 3.2 Actualizar `src/pages/WachiCollection.tsx` para identificar piezas por `shopifyHandle` (en lugar de `kind` cerrado a 4 strings), calcular dinámicamente `gridSources` y `perspectiveSources` desde `pieces` y pasar dimensiones a `catalogImageProps` manteniendo intacto `WachiRequestDrawer`

## 4. Pruebas y Verificación

- [x] 4.1 Agregar pruebas unitarias para `formatShopifyDescription` y mapeo de variantes `Color` + perspectivas de COSMOS en `src/lib/shopify/collectionStore.test.ts` (o `src/hooks/useShopifyCollection.test.tsx`)
- [x] 4.2 Agregar pruebas unitarias para hidratación completa de WACHI (orden, fotos, títulos, descripciones multi-línea, piezas nuevas y fallback) en `src/lib/shopify/wachiPricing.test.ts`
- [x] 4.3 Ejecutar `npx vitest run` y `npm run build` confirmando que todos los tests (incluyendo `CosmosCollection.test.tsx` y `CollectionVerticalScroll.test.tsx`) y el build de producción pasan sin errores
