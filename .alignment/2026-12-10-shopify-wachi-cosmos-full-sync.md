# Alineación Validada: Conexión Completa de WACHI y COSMOS a Shopify (Paridad con CUORO)

- **Fecha:** 2026-12-10
- **Estado:** Aprobado por el usuario (Listo para Etapa de Propuesta)

## 1. Intención y Objetivo (El Qué y el Porqué)
Extender la autogestión desde Shopify Admin que ya opera en **CUORO** hacia las colecciones **WACHI** (`/coleccion/wachi`) y **COSMOS** (`/coleccion/joyeria`), para que las tres colecciones de la tienda se gestionen 100% desde Shopify (productos nuevos, orden, fotos/perspectivas, títulos, descripciones multi-línea en niveles, precios y variantes) sin tocar código ni depender de deploys.

## 2. Contexto del Proyecto
- **CUORO (`/coleccion/accesorios`)** ya opera en vivo con `useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES)` y `src/lib/shopify/collectionStore.ts`, incluyendo `formatShopifyDescription` que parsea `descriptionHtml` preservando saltos de línea (`\n`) de `<p>` y `<br>`.
- **Colecciones existentes en Shopify (`bruto-atelier-spzrd2zq.myshopify.com`):**
  - `collection(handle: "wachi")`: ya contiene `banqueta-wachi`, `silla-wachi`, `mesa-wachi` y `set-wachi` con sus 3 perspectivas en `cdn.shopify.com`, `descriptionHtml`, títulos y variantes de `Medida` con precios.
  - `collection(handle: "cosmos")`: ya contiene `anillo-cosmos` con sus 6 imágenes en `cdn.shopify.com`, `descriptionHtml` y variantes de `Color` (`Blanco`, `Negro`) con imagen asociada por variante.
- **Estado actual en código:**
  - `src/pages/CosmosCollection.tsx` usa un arreglo estático local (`pieces`) y solo cruza título/precio/variante en `CollectionShowcase.tsx`, ignorando fotos, descripciones y nuevos productos de Shopify. Además, `activeColor?.description` pisa la descripción del producto.
  - `src/pages/WachiCollection.tsx` usa `useWachiCollection` + `src/lib/shopify/wachiPricing.ts`, que hoy solo hidrata precios y variantes de tamaño (`Medida`) sobre `FALLBACK_WACHI_PIECES`, ignorando fotos, títulos, descripciones, orden y productos nuevos de la colección `wachi` en Shopify.

## 3. Alcance Validado
### ✅ Entra (Goals / In-Scope)
- **COSMOS (`/coleccion/joyeria`):**
  - Conectar `CosmosCollection.tsx` a `useShopifyCollection('cosmos', FALLBACK_COSMOS_PIECES)` para leer productos, orden, fotos/perspectivas, títulos, descripciones multi-línea (`descriptionHtml`), precios y variantes en vivo desde Shopify.
  - Preservar el selector de color (`Blanco` / `Negro`) del `anillo-cosmos` y el cambio de galería de perspectivas por color usando las imágenes de Shopify.
  - Soportar automáticamente cualquier producto nuevo agregado a la colección `cosmos` en Shopify (con o sin variantes de color).
- **WACHI (`/coleccion/wachi`):**
  - Ampliar la integración con Shopify en `WachiCollection.tsx` / `wachiPricing.ts` para hidratar también fotos/perspectivas (con redimensionado responsivo de `cdn.shopify.com` vía `catalogImageProps`), títulos, descripciones multi-línea (`descriptionHtml`), orden definido en la colección `wachi` y productos nuevos agregados en Shopify.
  - Mantener intactas las clases de encuadre CSS para las piezas conocidas cuando corresponda y el comportamiento de `useCollectionGridReady` con URLs dinámicas de Shopify.
- **Resiliencia / Fallback:**
  - Mantener `FALLBACK_WACHI_PIECES` y `FALLBACK_COSMOS_PIECES` como respaldo seguro ante error de red, colección vacía, producto sin fotos o `?demoMode=true`.

### ❌ No Entra (Non-Goals / Anti-Goals)
- Modificar el flujo bespoke de solicitud de cotización (`WachiRequestDrawer` / Draft Orders) en WACHI; sigue siendo flujo de solicitud a medida, no checkout directo.
- Migrar a Shopify el portafolio editorial (Arquitectura / Interiorismo) ni los videos/imágenes fijas del Home.
- Exigir metafields o etiquetas técnicas al cliente en Shopify Admin para gestionar fotos o descripciones.

## 4. Decisiones y Supuestos Aprobados
- **Descripciones con niveles (`descriptionHtml`):** tanto WACHI como COSMOS reutilizarán `formatShopifyDescription` (basado en `descriptionHtml`) para que cada salto de línea (`Enter` / `Shift+Enter`) en Shopify Admin se renderice en niveles con `white-space: pre-line`. En COSMOS, la descripción de Shopify tendrá prioridad sobre la descripción local por color para que editar en Shopify siempre se refleje en pantalla.
- **Galería por color en COSMOS:** para productos con opción `Color` (como `anillo-cosmos`), se conserva el selector de swatches y la galería filtrada por color a partir de las imágenes subidas en Shopify (usando la imagen de variante y sus perspectivas asociadas; fallback limpio a la galería completa si no hay variantes de color).
- **Títulos y orden de WACHI:** la web respetará el título y orden configurado en la colección `wachi` de Shopify (si el cliente prefiere `"Mesa"` en vez de `"Mesa WACHI"`, lo edita directamente en Shopify).

## 5. Notas para la Etapa de Propuesta
- Reutilizar `formatShopifyDescription` desde `src/lib/shopify/collectionStore.ts` (exportándola como utilidad compartida) para evitar duplicar la lógica de parseo HTML-a-niveles entre CUORO, COSMOS y WACHI.
- En `WachiCollection.tsx`, revisar `WACHI_GRID_SOURCES` y `WACHI_PERSPECTIVE_SOURCES` (hoy constantes estáticas derivadas de `FALLBACK_WACHI_PIECES`) para que se calculen dinámicamente desde `pieces` al igual que `CollectionShowcase.tsx`, evitando que la grilla quede bloqueada en `opacity: 0` cuando las URLs vienen de `cdn.shopify.com`.
- En `WachiCollection.tsx`, revisar el tipo `WachiPiece['kind']` y la clave de estado `selectedKind`: si se agrega un producto nuevo a `wachi` en Shopify, usar `shopifyHandle` (o `id` único) en lugar de un union cerrado de 4 strings evita colisiones entre piezas nuevas.
- Incluir pruebas unitarias cubriendo: parseo multi-línea `descriptionHtml`, mapeo de variantes de color y perspectivas en COSMOS, y mapeo completo (fotos, títulos, descripciones, orden y piezas nuevas) en WACHI.
