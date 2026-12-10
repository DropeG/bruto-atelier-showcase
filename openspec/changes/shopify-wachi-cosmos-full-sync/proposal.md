## Why

**CUORO** (`/coleccion/accesorios`) ya se alimenta dinámicamente desde Shopify Admin (productos, orden, fotos/perspectivas, títulos, descripciones multi-línea, variantes y precios), pero **WACHI** (`/coleccion/wachi`) solo hidrata precios y medidas desde Shopify mientras **COSMOS** (`/coleccion/cosmos`) depende de un arreglo estático local. Esto obliga a editar código y hacer deploys cada vez que el cliente quiere actualizar fotos, descripciones o agregar piezas en WACHI o COSMOS, rompiendo la promesa de autogestión total desde Shopify.

## What Changes

- **COSMOS (`/coleccion/cosmos`) 100% dinámico desde Shopify:** conectar `CosmosCollection.tsx` a `useShopifyCollection('cosmos', FALLBACK_COSMOS_PIECES)` para leer en vivo productos, orden, fotos/perspectivas, títulos, descripciones multi-línea (`descriptionHtml`), precios y variantes desde la colección `cosmos` de Shopify.
- **Preservación de selector de color en COSMOS:** extender `mapShopifyProductsToPieces` para hidratar opciones de color (`colors[]`) desde las variantes de Shopify con opción `Color` (como `Blanco` y `Negro` en `anillo-cosmos`), emparejando sus fotos de perspectiva en `cdn.shopify.com` y priorizando la descripción multi-línea de Shopify sobre cualquier texto local por color.
- **WACHI (`/coleccion/wachi`) 100% dinámico desde Shopify:** ampliar `mergeWachiShopifyProducts` / `useWachiCollection` y `WachiCollection.tsx` para hidratar no solo precios y variantes de `Medida`, sino también fotos/perspectivas (con redimensionado responsivo del CDN de Shopify vía `catalogImageProps`), títulos, descripciones multi-línea (`descriptionHtml`), orden de la colección `wachi` y cualquier pieza nueva publicada en Shopify.
- **Identificación dinámica en WACHI:** reemplazar la dependencia de `selectedKind` cerrado a 4 strings fijos (`ensemble | table | chair | bench`) por el `shopifyHandle` único de cada pieza y calcular dinámicamente las fuentes de precarga (`gridSources` / `perspectiveSources`) para que `useCollectionGridReady` funcione con URLs remotas y nuevos productos sin bloquear la grilla.
- **Utilidad compartida de descripciones multi-línea:** exportar `formatShopifyDescription` desde `src/lib/shopify/collectionStore.ts` para reutilizarla en CUORO, COSMOS y WACHI, preservando saltos de línea (`\n`) de `<p>` y `<br>` del editor de Shopify.
- **Resiliencia intacta:** mantener `FALLBACK_COSMOS_PIECES` y `FALLBACK_WACHI_PIECES` ante fallas de red, colección vacía, producto sin imágenes o `?demoMode=true`, y mantener intacto el flujo bespoke de cotización (`WachiRequestDrawer`) en WACHI.

## Capabilities

### New Capabilities
- `shopify-wachi-full-sync`: Alimentación dinámica completa de la colección WACHI desde `collection(handle: "wachi")` en Shopify (productos, orden, fotos/perspectivas con CDN responsivo, títulos, descripciones multi-línea, medidas y precios) manteniendo intacto el flujo bespoke de solicitud de cotización y el respaldo local.

### Modified Capabilities
- `cosmos-jewelry-collection`: La colección COSMOS (`/coleccion/cosmos`) pasa de un arreglo estático local a hidratarse dinámicamente desde `collection(handle: "cosmos")` en Shopify (productos, orden, fotos/perspectivas, títulos, descripciones multi-línea y variantes de color con galería por color), manteniendo el respaldo local.

## Impact

- **Código afectado:**
  - `src/lib/shopify/collectionStore.ts` (exportar `formatShopifyDescription`, soporte de `colors[]` dinámicos desde variantes `Color` de Shopify).
  - `src/pages/CosmosCollection.tsx` (conectar a `useShopifyCollection('cosmos', FALLBACK_COSMOS_PIECES)`).
  - `src/components/CollectionShowcase.tsx` (asegurar que la descripción de Shopify no sea pisada por `activeColor.description` cuando hay producto live).
  - `src/lib/shopify/wachiPricing.ts` y `src/hooks/useWachiCollection.ts` (hidratación completa de fotos, títulos, descripciones multi-línea, orden y productos nuevos desde `collection(handle: "wachi")`).
  - `src/pages/WachiCollection.tsx` (identificación por `shopifyHandle`, precarga dinámica de imágenes remotas con `catalogImageProps`, compatibilidad con `N` piezas).
- **Tests:** nuevos casos unitarios para `formatShopifyDescription`, mapeo de variantes de color en COSMOS y mapeo completo de WACHI (`src/lib/shopify/collectionStore.test.ts`, `src/lib/shopify/wachiPricing.test.ts`, `src/pages/CosmosCollection.test.tsx`).
- **APIs / Sistemas externos:** solo consume la Storefront GraphQL API existente (`collection(handle: "wachi")` y `collection(handle: "cosmos")`, ambas ya pobladas en Shopify); sin cambios en el backend ni en permisos de Shopify.
