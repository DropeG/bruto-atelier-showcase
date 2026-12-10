## Context

El sitio `bruto-atelier-showcase` ya está conectado en producción/desarrollo a la Shopify Storefront GraphQL API (`bruto-atelier-spzrd2zq.myshopify.com`). Sin embargo, en la fase anterior se mantuvieron arreglos estáticos de imágenes locales tanto en `src/pages/AccessoriesCollection.tsx` (colección **CUORO**) como en `src/components/ShoppableGallery.tsx` (`const imageUrl = localHeroFallback || image?.url`).

El desarrollador saldrá de viaje por dos semanas sin computador y el cliente necesita subir por su cuenta las nuevas fotografías de **CUORO** desde Shopify Admin, de la manera más simple e intuitiva posible (sin tocar código, Metafields, nombres de archivo estrictos ni compresores externos).

## Goals / Non-Goals

**Goals:**
- **Autonomía total "arrastrar y listo" en Shopify Admin:** Que el cliente gestione fotos, orden de perspectivas, orden de piezas y foto de portada de colección usando exclusivamente las pantallas nativas de *Productos* y *Colecciones* en Shopify.
- **Protección automática de performance:** Transformar cualquier imagen de `cdn.shopify.com` en variantes responsivas (`480w`, `800w`, `1200w`, `1600w`) para evitar que fotos crudas de cámara degraden la carga en celular o escritorio.
- **Cero riesgo operativo durante el viaje (Fallback seguro):** Garantizar que si Shopify falla, un producto queda sin foto por error o la colección está vacía, la web caiga limpiamente en los activos locales actuales y nunca muestre pantallas rotas.
- **Compatibilidad total con la experiencia editorial existente:** Conservar intactas las animaciones `layoutId` de Framer Motion, la navegación vertical entre piezas (`useStageVerticalNav`), el grid adaptativo por cantidad de piezas (`data-piece-count`) y el flujo de agregar a la bolsa (`CartDrawer`).

**Non-Goals:**
- Migrar a Shopify las fotografías editoriales fijas del Home (`Index.tsx`) o el portafolio de Arquitectura/Interiorismo (`src/data/Gallery.tsx`).
- Introducir *Metafields* o *Metaobjects* personalizados en Shopify.
- Alterar `src/pages/WachiCollection.tsx` (flujo bespoke con selector de medidas a pedido y `WachiRequestDrawer`).

## Decisions

### 1. Modelo de datos en Shopify: 100% campos nativos de Colección y Producto
- **Decisión:** Mapear directamente la colección `cuoro` de Shopify y sus `products` a `CollectionPiece[]`:
  - **Orden de piezas en grilla:** El orden de `collection.products.edges` devuelto por Shopify (controlado por el cliente en *Colecciones > CUORO > Ordenar*).
  - **Imagen de grilla (`piece.image`):** `product.images.edges[0]?.node.url ?? product.featuredImage?.url`.
  - **Perspectivas del visor (`piece.perspectives`):** `product.images.edges.map(e => e.node)` en su orden exacto. Si `altText` viene vacío desde Shopify (común cuando el cliente solo arrastra archivos), generar automáticamente un `alt` accesible (`"${product.title} — Perspectiva ${idx + 1}"`).
  - **Variantes de color opcionales:** Si un producto tiene más de 1 variante con opción `Color` y las variantes tienen `variant.image` diferenciada, o si es un producto de variante única, `CollectionShowcase` sigue resolviendo `activeVariant` desde `products` / `piece` sin configuración extra. Para mayor solidez, `CollectionPiece` podrá portar directamente la referencia `shopifyProduct` para que nuevos productos en la colección `cuoro` (incluso si superan los primeros 20 productos globales del contexto) tengan siempre su `variantId` y precio disponibles para el botón `+` de compra.
- **Alternativas consideradas:**
  - *Usar Metafields para separar "foto de grilla" vs "fotos de carrusel":* Descartado. Obliga al cliente a llenar campos técnicos adicionales y rompe la premisa de simplicidad extrema. Con la regla *"la 1ª foto es la portada y todas en orden son el carrusel"*, funciona igual que Instagram o cualquier tienda estándar.

### 2. Transformación responsiva automática de URLs de `cdn.shopify.com`
- **Decisión:** Extender `catalogImageProps(source, sizes)` en `src/lib/catalog-images.ts` con un detector de URLs del CDN de Shopify (`/^https?:\/\/cdn\.shopify\.com\//i`):
  - Construir URLs con `URL` / `searchParams.set('width', String(w))` para `w` en `[480, 800, 1200, 1600]`.
  - Si se conoce el `width` original de la imagen de Shopify y es menor a alguno de los escalones, no pedir un ancho mayor al original (evita upscaling innecesario), manteniendo siempre al menos un fallback válido.
  - Usar `width=800` como `src` por defecto y el `srcSet` completo con `sizes`.
- **Por qué:** El CDN de Shopify redimensiona al vuelo en el borde y negocia formato `WebP`/`AVIF` automáticamente según el header `Accept` del navegador. Así el cliente puede arrastrar un `.jpg` o `.png` de 10 MB directo del fotógrafo sin preocuparse de optimizarlo.

### 3. Estrategia de carga y caché para `useShopifyCollection('cuoro')` (Sin parpadeo local → remoto)
- **Decisión:** Crear un hook dedicado `src/hooks/useShopifyCollection.ts` con caché en memoria + `sessionStorage` (`bruto_collection_<handle>_v1`) bajo estrategia *stale-while-revalidate*:
  1. **Con caché de sesión previa:** Renderiza de inmediato las piezas cacheadas de Shopify y dispara una revalidación silenciosa en segundo plano para captar fotos recién subidas al refrescar la página.
  2. **Sin caché previa (primera visita en vivo):** Espera la consulta `getShopifyCollectionByHandle('cuoro', 24)` mostrando el contenedor limpio de la colección (sin pintar primero las fotos viejas locales para luego reemplazarlas de golpe), con un timeout corto de seguridad (~2.5s) tras el cual, si la red falla o la colección viene vacía, cae suavemente en `FALLBACK_CUORO_PIECES`.
  3. **En `?demoMode=true` o sin credenciales:** Devuelve inmediatamente `FALLBACK_CUORO_PIECES` sin llamadas de red.
- **Alternativas consideradas:**
  - *Pintar siempre `FALLBACK_CUORO_PIECES` en el frame 0 y reemplazar cuando responda Shopify:* Descartado en modo Live porque provocaría un flash visual ("FOUC" de imágenes antiguas a imágenes nuevas) cada vez que un visitante nuevo abra CUORO.

### 4. Integración limpia con `useCollectionGridReady` y `ShoppableGallery`
- **Decisión:**
  - En `CollectionShowcase.tsx`, calcular `gridSources` dinámicamente a partir de `pieces.map((piece) => piece.image)` en lugar de leer únicamente `COLLECTION_REGISTRY[collectionId].gridSources`, y reiniciar/evaluar `useCollectionGridReady` sobre esas URLs reales.
  - En `ShoppableGallery.tsx`:
    - Cambiar `const imageUrl = (!isDemo && image?.url) ? image.url : (localHeroFallback || image?.url)` para que Shopify mande siempre en vivo y el archivo local sea verdadero fallback.
    - Cuando `CatalogCollectionCard` precarga `cuoro` al acercarse al viewport o hacer hover, disparar el prefetch de la colección `cuoro` de Shopify y precargar las imágenes principales de sus productos reales.
- **Encuadre CSS agnóstico al `handle`:** En `src/styles/accessories-collection.css`, añadir `.accessories-collection .wachi-stage__img { object-fit: contain; transform: scale(0.88); }` como base para piezas dinámicas de Shopify (manteniendo los modificadores específicos solo si existen como override opcional).

## Risks / Trade-offs

- **[Riesgo] El cliente sube fotos con proporciones muy distintas (ej. una vertical 4:5 y otra horizontal 16:9) o con fondo gris no uniforme** → **Mitigación:** Los contenedores `.wachi-collection__image` y `.wachi-stage__media` ya trabajan con `object-fit: contain` sobre fondo limpio, por lo que ninguna foto se recortará ni deformará sin importar su proporción; además dejaremos una micro-guía de 5 líneas recomendando fondo blanco/limpio y orden de fotos.
- **[Riesgo] El cliente crea un producto en Shopify pero olvida asignarlo a la colección `CUORO` o publicarlo en el canal `BRUTO Atelier`** → **Mitigación:** Si aún hay otros productos en `CUORO`, se verán los publicados; si la colección quedara accidentalmente en 0 productos, el fallback automático mantiene visible el catálogo base para que la web jamás quede vacía mientras estás de viaje, y la guía corta para el cliente indicará explícitamente verificar *"Colección: CUORO"* y *"Estado: Activo"*.
- **[Riesgo] Caché de `sessionStorage` en `useHomepageCollections` reteniendo portada antigua durante la misma pestaña** → **Mitigación:** Ajustar `useHomepageCollections` para que al montar tras una recarga de página siempre revalide en segundo plano contra Shopify y actualice `sessionStorage` + estado si cambió alguna URL de portada.

## Migration Plan

1. Ampliar `PRODUCT_FIELDS` (`images(first: 20)`) y `GET_COLLECTION_BY_HANDLE_QUERY` (`$first: Int = 24`) y añadir `getShopifyCollectionByHandle` en `src/lib/shopify/client.ts`.
2. Añadir soporte de `srcSet` para `cdn.shopify.com` en `src/lib/catalog-images.ts`.
3. Implementar `useShopifyCollection` con mapeo `ShopifyProduct -> CollectionPiece`, caché SWR y fallback resiliente, conectándolo a `AccessoriesCollection.tsx` y permitiendo en `CollectionShowcase.tsx` que cada `CollectionPiece` resuelva su `shopifyProduct` directamente además del contexto global.
4. Actualizar `ShoppableGallery.tsx` y `collection-images.ts` para priorizar `collection.image.url` de Shopify y precargar grillas dinámicas.
5. Añadir encuadre CSS base para piezas dinámicas y cubrir con tests unitarios (`vitest`).
6. **Rollback:** Si se requiere revertir, basta con pasar `pieces={FALLBACK_CUORO_PIECES}` estático en `AccessoriesCollection.tsx` y restaurar la prioridad en `ShoppableGallery.tsx`; no hay migraciones de base de datos ni cambios destructivos en Shopify.

## Open Questions

- Ninguna bloqueante; todas las definiciones de negocio fueron validadas en `.alignment/2026-12-10-shopify-cuoro-self-service-photos.md`.
