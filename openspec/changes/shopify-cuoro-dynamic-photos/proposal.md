## Why

Hoy las fotografías y piezas de **CUORO** (`/coleccion/accesorios`) y las portadas de colecciones del Home están fijas en rutas locales del repositorio (`src/pages/AccessoriesCollection.tsx` y `src/components/ShoppableGallery.tsx`), impidiendo que el cliente actualice las nuevas fotos de CUORO por su cuenta mientras el desarrollador está de viaje sin computador. Conectar las imágenes y productos directamente a la colección `cuoro` y portadas nativas de Shopify le entrega autonomía inmediata al cliente mediante el flujo estándar de arrastrar y ordenar fotos en Shopify Admin, sin tocar código ni configuraciones complejas.

## What Changes

- **Carga dinámica de la colección `cuoro` desde Shopify:** Consultar los productos publicados en la colección `cuoro` mediante la Storefront API en el orden definido por el cliente en Shopify, construyendo dinámicamente cada pieza de `AccessoriesCollection` (imagen principal de grilla = 1ª foto en *Multimedia*; perspectivas del visor = galería completa de fotos en orden; título, descripción, variantes/colores y precios reales).
- **Prioridad de portadas de colección desde Shopify en el Home:** Invertir la precedencia en `ShoppableGallery.tsx` para usar `collection.image.url` de Shopify cuando exista en modo Live, relegando la foto local exclusivamente a respaldo (`fallback`) cuando la colección no tenga portada en Shopify o esté en `?demoMode=true`.
- **Optimización responsiva automática para `cdn.shopify.com`:** Extender `catalogImageProps` (`src/lib/catalog-images.ts`) para generar `src` y `srcSet` responsivos (`480w`, `800w`, `1200w`, `1600w`) usando parámetros nativos de transformación del CDN de Shopify (`?width=...`), garantizando carga rápida incluso si el cliente sube fotografías originales pesadas sin comprimir.
- **Sincronización de precarga y caché fresca:** Ajustar `collection-images.ts` y `useHomepageCollections` para precargar las fuentes reales de Shopify (evitando esperar innecesariamente activos locales cuando hay datos vivos o quedarse pegado en `sessionStorage` obsoleto tras una subida reciente del cliente).
- **Respaldo resiliente ("seguro de viaje"):** Mantener las piezas e imágenes locales actuales de CUORO como fallback automático si la colección en Shopify está vacía, un producto aún no tiene fotos, falla la red o se navega en `?demoMode=true`, dejando intacto el flujo bespoke de `WachiCollection.tsx`.

## Capabilities

### New Capabilities
- `shopify-self-service-collection-media`: Gestión autónoma "arrastrar y listo" desde Shopify Admin para alimentar dinámicamente los productos, imagen de grilla, carrusel de perspectivas, variantes y portada de la colección `cuoro`, con fallback seguro a activos locales.

### Modified Capabilities
- `collection-grid-image-loading`: Extender `catalogImageProps`, la precarga especulativa y el gate `useCollectionGridReady` para generar variantes responsivas desde URLs remotas de `cdn.shopify.com` y sincronizar grillas alimentadas dinámicamente desde Shopify.
- `shopify-collections-alignment`: Priorizar `collection.image.url` proveniente de Shopify sobre los fallbacks locales al renderizar las tarjetas de colección en `ShoppableGallery`.

## Impact

- **Consultas y Cliente Shopify:** `src/lib/shopify/queries.ts` (ampliar `GET_COLLECTION_BY_HANDLE_QUERY` a más productos e imágenes por producto) y `src/lib/shopify/client.ts` (helper tipado para obtener colección completa con productos e imágenes).
- **Hooks y Estado:** Nuevo hook `src/hooks/useShopifyCollection.ts` (o extensión equivalente) y actualización de estrategia stale-while-revalidate en `src/hooks/useHomepageProducts.ts` para reflejar cambios recientes de Shopify sin bloquear el primer pintado.
- **Imágenes y Rendimiento:** `src/lib/catalog-images.ts` (soporte `srcSet` de Shopify CDN) y `src/lib/collection-images.ts` (precarga dinámica de URLs de colección).
- **Vistas y Estilos:** `src/pages/AccessoriesCollection.tsx`, `src/components/CollectionShowcase.tsx`, `src/components/ShoppableGallery.tsx` y `src/styles/accessories-collection.css` (encuadre uniforme para fotos nuevas subidas desde Shopify sin depender únicamente de clases CSS por ID fijo).
- **Tests:** Tests unitarios para mapeo de productos/imágenes de Shopify a `CollectionPiece`, transformación CDN en `catalogImageProps`, prioridad de imagen en `ShoppableGallery` y fallback seguro.
