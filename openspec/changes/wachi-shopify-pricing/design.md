## Context

La colección **WACHI** (`/coleccion/wachi`) usa un flujo de solicitud de piezas a medida (`WachiCollection.tsx` → `WachiRequestDrawer.tsx` → `/api/wachi-draft-order` → Shopify Admin Draft Order). Aunque los 4 productos ya existen en la colección `wachi` de Shopify (`set-wachi`, `mesa-wachi`, `silla-wachi`, `banqueta-wachi`), `WachiCollection.tsx` nunca los consultó: hoy usa un arreglo local `pieces` con precios antiguos y un único precio por pieza (ignorando diferencias por medida).

El cliente requiere:
1. Actualizar los precios a la lista real vigente (incluyendo precios diferenciados por medida en Mesa y Banqueta, y Set en `$3.490.000`).
2. Poder modificar cualquier precio de WACHI directamente desde Shopify Admin en el futuro, reflejándose automáticamente en la web y en los Draft Orders.

El proyecto ya cuenta con `src/lib/shopify/collectionStore.ts` (caché en memoria + `sessionStorage` + deduplicación in-flight) y `SHOPIFY_ADMIN_TOKEN` con permiso `write_products`.

## Goals / Non-Goals

**Goals:**
- Sincronizar en Shopify Admin los 4 productos de la colección `wachi` con sus precios reales en CLP y variantes `Medida` para `mesa-wachi` y `banqueta-wachi`.
- Hidratar precios y variantes por medida en `WachiCollection.tsx` desde la Storefront API (`collection(handle: "wachi")`) con estrategia stale-while-revalidate y fallback local actualizado.
- Mostrar `"Desde $..."` en piezas con variantes de precio distinto (`Mesa`, `Banqueta`) y mostrar el precio exacto de cada medida en el selector de medidas.
- Propagar el precio exacto de la variante seleccionada al resumen de solicitud (`WachiRequestDrawer.tsx`) y al payload enviado a `api/wachi-draft-order.ts`.

**Non-Goals:**
- Cambiar el flujo de compra de WACHI (sigue creando Draft Orders, no usando Shopify Cart/Checkout directo).
- Reemplazar las fotografías locales optimizadas ni las clases de encuadre/animación (`wachi-stage__img--*`, `layoutId`) de WACHI por media de Shopify.
- Mostrar multiplicadores o márgenes brutos en el frontend.

## Decisions

### 1. Hidratación selectiva de precios y variantes (preservando la presentación visual local de WACHI)
- **Decisión:** Crear una función pura `mergeWachiShopifyProducts(fallbackPieces, shopifyProducts)` y un hook ligero `useWachiCollection(fallbackPieces)` que consuma `collectionStore.ts` (`handle = "wachi"`), actualizando **precios y variantes** de cada pieza al cruzar por `shopifyHandle` (`set-wachi`, `mesa-wachi`, `silla-wachi`, `banqueta-wachi`), mientras preserva las imágenes de perspectivas locales, el orden editorial y las clases CSS de encuadre.
- **Alternativa descartada:** Migrar WACHI a `CollectionShowcase` + `mapShopifyProductsToPieces` (como CUORO). Se descartó porque WACHI tiene un flujo propio de solicitud por Draft Order, encuadres específicos por perspectiva y no necesita cambiar su gestión de imágenes en este cambio.
- **Justificación:** Minimiza riesgo de regresiones visuales/animaciones en WACHI y garantiza 100% autonomía de precios y medidas desde Shopify Admin.

### 2. Modelo estructurado `WachiSizeOption` y precio unitario por línea en `WachiRequestLineItem`
- **Decisión:** Reemplazar `sizes?: readonly string[]` por `sizeOptions?: readonly WachiSizeOption[]` (donde cada opción contiene `{ label, priceAmount, priceLabel, variantId? }`).
  - Cuando un producto de Shopify tiene múltiples variantes (distintas de `Default Title`), se construye `sizeOptions` directamente desde `product.variants.edges`, respetando el orden y `price.amount` de Shopify.
  - Si existen precios distintos entre variantes (`minPrice !== maxPrice`), el precio principal de la pieza se formatea como `"Desde $2.190.000"` (`formatClpCurrency(minPrice)`). Si todas las variantes comparten el mismo precio o solo hay una variante, se muestra el precio exacto (`"$270.000"`).
  - `WachiRequestLineItem` incorpora `unitPriceAmount?: number` para almacenar el precio exacto de la medida elegida. `WachiRequestDrawer` usa `item.unitPriceAmount ?? parseClpAmount(item.piece.price)` para totales y para `priceAmount` en `/api/wachi-draft-order`.
- **Alternativa descartada:** Calcular el precio buscando strings en un mapa hardcodeado dentro del drawer. Se descartó porque rompería la autogestión si el cliente edita nombres o precios en Shopify.

### 3. Sincronización de variantes en Shopify Admin vía script idempotente
- **Decisión:** Crear un script puntual (`scripts/sync-wachi-shopify.mjs`) que lea `.env.local` (`SHOPIFY_ADMIN_TOKEN`) y actualice los 4 productos existentes en Shopify Admin GraphQL (`2024-07`):
  - `mesa-wachi`: opción `Medida` con 3 variantes (`Largo entre 140-156 cm Ancho entre 80-120 cm` → `2190000`, `Largo entre 157-189 cm Ancho entre 80-120 cm` → `2390000`, `Largo entre 190-220 cm Ancho entre 80-120 cm` → `2690000`).
  - `banqueta-wachi`: opción `Medida` con 3 variantes (`130 X 45 X 45` → `590000`, `150 X 45 X 45` → `640000`, `160 X 45 X 45` → `690000`).
  - `silla-wachi`: variante única → `270000`.
  - `set-wachi`: variante única → `3490000`.
- **Alternativa descartada:** Pedir al cliente que cree manualmente las variantes en Shopify Admin. Se descartó porque ya tenemos `write_products` activo y el script asegura consistencia exacta en una ejecución verificable.

### 4. Selector de medidas con precio visible
- **Decisión:** En `.wachi-stage__size-option`, mostrar la etiqueta de medida y su precio CLP exacto en una fila flexible (`display: flex; justify-content: space-between; align-items: center; gap: 0.75rem`) con `font-variant-numeric: tabular-nums` en el precio.
- **Justificación:** El cliente ve inmediatamente cuánto cuesta cada medida antes de seleccionarla, sin perder la estética minimalista actual.

## Risks / Trade-offs

- **[Caché de sesión en navegador] → Mitigación:** `collectionStore.ts` guarda la colección en `sessionStorage` durante la sesión actual; al recargar en una nueva pestaña/sesión (o tras revalidación en segundo plano), se obtienen los precios nuevos de Shopify. Para cambios en vivo, `useWachiCollection` siempre revalida en background al montar si no está validado en la sesión.
- **[Diferencia de versiones de Admin API al crear opciones/variantes] → Mitigación:** Verificar el resultado de `userErrors` en cada mutación GraphQL del script `sync-wachi-shopify.mjs` y luego validar consultando la Storefront API (`collection(handle: "wachi")`) para confirmar que las variantes y precios ya son públicos.
- **[Cliente edita o renombra una variante en Shopify] → Mitigación:** Como `sizeOptions` se genera dinámicamente desde `product.variants.edges` de Shopify (sin depender de nombres de medida hardcodeados), cualquier cambio de precio o nombre en Shopify funcionará automáticamente.
