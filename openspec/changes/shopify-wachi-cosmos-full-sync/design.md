## Context

La tienda Bruto Atelier tiene tres colecciones activas: **CUORO** (`/coleccion/accesorios`), **COSMOS** (`/coleccion/cosmos`) y **WACHI** (`/coleccion/wachi`).

- **CUORO** ya está 100% conectada a Shopify mediante `useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES)` y `src/lib/shopify/collectionStore.ts`, con soporte para orden de colección, fotos/perspectivas desde `cdn.shopify.com`, redimensionado responsivo vía `catalogImageProps`, y descripciones multi-línea parseadas desde `descriptionHtml` (`formatShopifyDescription`).
- **COSMOS** usa `CollectionShowcase`, pero hoy pasa un arreglo estático local en `src/pages/CosmosCollection.tsx` y depende de `activeColor.description` hardcodeado para `Blanco` y `Negro`.
- **WACHI** usa `useWachiCollection` + `src/lib/shopify/wachiPricing.ts`, que hoy itera sobre `FALLBACK_WACHI_PIECES` e hidrata únicamente precios y variantes de `Medida`, descartando fotos, títulos, descripciones, orden y piezas nuevas de `collection(handle: "wachi")` en Shopify.
- Ambas colecciones (`wachi` y `cosmos`) ya existen en Shopify con sus productos, fotos en `cdn.shopify.com`, descripciones y variantes.

## Goals / Non-Goals

**Goals:**
- Unificar el modelo de autogestión de las 3 colecciones: editar productos, orden, fotos/perspectivas, títulos, descripciones multi-línea, precios o variantes en Shopify Admin se refleja automáticamente en **CUORO**, **COSMOS** y **WACHI**.
- Reutilizar `formatShopifyDescription` en las 3 colecciones para preservar saltos de línea (`\n`) de `<p>` y `<br>` del editor de Shopify.
- Preservar la experiencia editorial existente en cada colección:
  - Selector de color estilo Yeezy (`Blanco` / `Negro`) con cambio de galería conservando la perspectiva activa en **Anillo Cosmos**.
  - Flujo bespoke de solicitud de cotización (`WachiRequestDrawer`) y selector de medidas en **WACHI**.
  - Encuadres CSS existentes para piezas conocidas y fallback resiliente ante offline / `?demoMode=true`.

**Non-Goals:**
- Cambiar el flujo bespoke de WACHI a checkout directo.
- Introducir metafields, metaobjects o convenciones complejas para el cliente en Shopify Admin.
- Modificar el portafolio editorial (Arquitectura/Interiorismo) ni los videos fijos del Home.

## Decisions

### 1. Reutilizar `formatShopifyDescription` como utilidad compartida
- **Decisión:** Exportar `formatShopifyDescription(product, fallback)` desde `src/lib/shopify/collectionStore.ts` y consumirla en `mapShopifyProductsToPieces` (CUORO + COSMOS) y en `mergeWachiShopifyProducts` (WACHI).
- **Rationale:** Shopify aplana `<p>` y `<br>` al generar `product.description` (texto plano), perdiendo la estructura editorial en niveles. Centralizar el parseo de `descriptionHtml` garantiza comportamiento consistente en toda la tienda.
- **Alternativa descartada:** Renderizar `dangerouslySetInnerHTML` — introduce riesgos XSS y conflictos de estilos con `.wachi-stage__description` (`white-space: pre-line`).

### 2. Hidratación de variantes `Color` y perspectivas por color en `collectionStore.ts`
- **Decisión:** En `mapShopifyProductsToPieces`, cuando un producto de Shopify tenga variantes con una opción llamada `Color` (case-insensitive) con más de un valor distinto:
  1. Construir `colors: CollectionColorOption[]` preservando el orden de variantes de Shopify.
  2. Resolver el `swatch` buscando primero coincidencia en `fallback?.colors` (por `variantTitle`/`label`), luego en un mapa semántico básico (`blanco`, `negro`, `plata`, `oro`/`dorado`, `verde`, `azul`, `cafe`/`coñac`, `rojo`), con fallback neutro `#d8d5cf`.
  3. Asociar las perspectivas de cada color a partir de `shopifyImages`:
     - Colocar `variant.image` primero (si existe).
     - Agregar imágenes adicionales de `shopifyImages` cuyo `altText` o segmento de URL mencione el token del color (ej. `negro` / `blanco`), evitando duplicados y sin mezclar imágenes que correspondan explícitamente a otro color de la misma pieza.
     - Si una variante no logra emparejar perspectivas adicionales y solo tiene su `variant.image`, mostrar su `variant.image` (o la galería completa si no hay `variant.image`).
  4. Omitir `color.description` cuando el producto viene de Shopify para que `CollectionShowcase` muestre siempre la descripción multi-línea de Shopify (`activePiece.description`).
- **Rationale:** Mantiene el UX exacto de Anillo Cosmos (3 perspectivas por color al alternar Blanco/Negro) sin exigir metafields al cliente, y permite que cualquier producto nuevo agregado a `cosmos` funcione automáticamente con o sin colores.
- **Alternativa descartada:** Mantener `CosmosCollection.tsx` con un merge ad-hoc solo para `anillo-cosmos` — impediría agregar piezas nuevas a COSMOS desde Shopify.

### 3. Iteración Shopify-first en `wachiPricing.ts` y selección por `shopifyHandle` en `WachiCollection.tsx`
- **Decisión:**
  - En `mergeWachiShopifyProducts(fallbackPieces, shopifyProducts)`, iterar sobre `shopifyProducts` en el orden exacto devuelto por `collection(handle: "wachi")` (igual que CUORO), emparejando el fallback opcional por `product.handle === fallback.shopifyHandle`.
  - Hidratar `name` (`product.title`), `description` (`formatShopifyDescription`), `image` y `perspectives` (desde `product.images`, conservando `fallback.perspectives[idx]?.className` cuando exista, o usando `fallback.perspectives` si la pieza en Shopify aún no tiene imágenes; omitiendo productos nuevos sin fotos).
  - Ampliar `WachiPiece['kind']` a `string` (usando `fallback?.kind ?? product.handle`) y migrar el estado `selectedKind` en `WachiCollection.tsx` a `selectedHandle` (`piece.shopifyHandle`), incluyendo la clave de ítems en `WachiRequestDrawer`.
  - Calcular `gridSources` y `perspectiveSources` dinámicamente con `useMemo` desde `pieces` en `WachiCollection.tsx` (igual que `CollectionShowcase.tsx`) y pasar `{ width, height }` a `catalogImageProps` para habilitar `srcSet` responsivo de `cdn.shopify.com`.
- **Rationale:** Permite que el cliente reordene piezas, cambie fotos/títulos/descripciones o publique muebles nuevos en `wachi` sin romper la precarga (`useCollectionGridReady`), las animaciones (`layoutId`) ni el drawer de solicitud a medida.
- **Alternativa descartada:** Seguir iterando sobre `FALLBACK_WACHI_PIECES` — impediría cambiar el orden desde Shopify o agregar nuevas piezas a WACHI.

## Risks / Trade-offs

- **[Imágenes nuevas en Anillo Cosmos sin mención de color en `altText` o nombre de archivo]** → Si el cliente sube una foto nueva al Anillo Cosmos sin incluir "blanco"/"negro" en el nombre o texto alternativo, podría quedar asociada solo a la galería por defecto o no filtrarse por color. *Mitigación:* usar siempre `variant.image` como portada segura del color y asignar fotos sin token de color al color principal (`colors[0]`) para que nunca se pierdan fotos subidas.
- **[Títulos actuales en Shopify WACHI dicen `"Mesa WACHI"` en vez de `"Mesa"`]** → Al pasar a Shopify-first, la web mostrará el título real de Shopify. *Mitigación:* decisión explícitamente validada con el usuario en alineación; puede acortar los títulos directo en Shopify Admin en cualquier momento.
- **[Clases de escala CSS (`wachi-stage__img--*`) en piezas nuevas de WACHI]** → Una pieza nueva en `wachi` no tendrá clase custom de escala. *Mitigación:* el estilo base de `.wachi-stage__img` ya centra y contiene imágenes con `object-fit: contain` de forma limpia, igual que en CUORO.
