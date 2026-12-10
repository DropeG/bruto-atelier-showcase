## ADDED Requirements

### Requirement: Alimentación dinámica completa de WACHI desde Shopify
La página `/coleccion/wachi` SHALL hidratar sus piezas en vivo desde `collection(handle: "wachi")` de la Shopify Storefront API respetando el orden de productos definido en Shopify, incluyendo título, descripción multi-línea (`descriptionHtml`), foto principal en grilla, galería completa de perspectivas en el visor *stage*, variantes de `Medida` y precios en CLP, manteniendo intacto el flujo bespoke de solicitud de cotización (`WachiRequestDrawer`).

#### Scenario: Renderizado de fotos, títulos, descripciones y orden desde Shopify en WACHI
- **WHEN** Shopify responde con productos activos en `collection(handle: "wachi")` que tienen al menos una imagen
- **THEN** `/coleccion/wachi` renderiza las piezas en el orden devuelto por Shopify usando el título, la descripción formateada desde `descriptionHtml` (preservando saltos de línea de `<p>` y `<br>`), la primera imagen en la grilla y todas sus imágenes en orden como perspectivas del visor *stage*

#### Scenario: Publicación de una pieza nueva en la colección `wachi` de Shopify
- **WHEN** el comercio agrega un producto nuevo con imágenes a la colección `wachi` en Shopify (sin entrada en `FALLBACK_WACHI_PIECES`)
- **THEN** la pieza aparece automáticamente en la grilla de `/coleccion/wachi`, puede abrirse en el visor *stage*, navegarse verticalmente junto al resto de piezas y agregarse al drawer de solicitud de cotización (`WachiRequestDrawer`) sin colisiones de identificador

#### Scenario: Redimensionado responsivo y precarga dinámica en WACHI
- **WHEN** las imágenes de las piezas de WACHI provienen de `cdn.shopify.com`
- **THEN** `WachiCollection` calcula dinámicamente `gridSources` y `perspectiveSources` desde las piezas activas para `useCollectionGridReady` (sin quedar bloqueado en `opacity: 0`) y genera atributos responsivos (`src` / `srcSet`) mediante `catalogImageProps`

#### Scenario: Respaldo resiliente ante falla de red o modo demo en WACHI
- **WHEN** Shopify no está disponible, la colección `wachi` viene vacía o la URL incluye `?demoMode=true`
- **THEN** `/coleccion/wachi` renderiza `FALLBACK_WACHI_PIECES` con sus imágenes locales, precios y medidas de respaldo sin errores visibles
