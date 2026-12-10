## MODIFIED Requirements

### Requirement: Variantes responsivas optimizadas para todas las colecciones
Todas las imágenes de grilla, portadas y perspectivas de las colecciones activas (`WACHI`, `CUORO`, `COSMOS` y futuras colecciones registradas) SHALL servirse mediante `catalogImageProps` con `src` y `srcSet` responsivos (`480w`, `800w`, `1200w`, `1600w`), utilizando el manifiesto `src/data/catalog-images.json` para rutas locales conocidas y parámetros nativos de redimensionado (`width`) del CDN de Shopify para URLs alojadas en `cdn.shopify.com`.

#### Scenario: Renderizado de la grilla de COSMOS con `srcSet` optimizado local
- **WHEN** el usuario navega a `/coleccion/cosmos` con imágenes locales registradas
- **THEN** la pieza del anillo y sus perspectivas en el escenario detallado se renderizan usando las variantes `.webp` optimizadas de `catalog-images.json`

#### Scenario: Fotografía original pesada subida por el cliente a Shopify CDN
- **WHEN** `catalogImageProps` recibe una URL de `cdn.shopify.com` (por ejemplo, una fotografía original de alta resolución subida desde Shopify Admin) junto con un atributo `sizes`
- **THEN** devuelve un `src` redimensionado (`width=800`) y un `srcSet` con variantes `480w`, `800w`, `1200w` y `1600w` generadas mediante parámetros del CDN de Shopify, evitando descargar el archivo original completo en móviles o grillas

### Requirement: Precarga especulativa y decodificación en RAM antes de navegar
Cuando una tarjeta de colección en `ShoppableGallery` se aproxime al viewport o reciba interacción (`mouseenter`, `focus`, `touchstart`), el sistema SHALL precargar y ejecutar `img.decode()` sobre las imágenes principales reales que renderizará la grilla de esa colección (provenientes de Shopify si la colección es dinámica y está en vivo, o del registro local `COLLECTION_REGISTRY` en su defecto), utilizando las mismas reglas de `srcSet` y `sizes` de la vista de destino.

#### Scenario: Navegación desde el Home hacia Colección CUORO alimentada desde Shopify
- **WHEN** la tarjeta de `CUORO` entra cerca del viewport en `ShoppableGallery` (o recibe hover/focus/touch) en modo Live y luego el usuario hace clic en **Ver**
- **THEN** el sistema consulta/reutiliza los productos de la colección `cuoro` de Shopify y precarga sus imágenes principales de CDN para que aparezcan sincronizadas al entrar en `/coleccion/accesorios`
