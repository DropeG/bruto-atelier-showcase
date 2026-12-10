## 1. Consultas Shopify y Optimización Responsiva de CDN

- [x] 1.1 Ampliar `PRODUCT_FIELDS` (`images(first: 20)`) y `GET_COLLECTION_BY_HANDLE_QUERY` (`$first: Int = 24`) en `src/lib/shopify/queries.ts`, y exponer `getShopifyCollectionByHandle(handle, first)` tipado en `src/lib/shopify/client.ts` y `src/types/shopify.ts`.
- [x] 1.2 Extender `catalogImageProps` y `galleryDetailSource` en `src/lib/catalog-images.ts` para detectar URLs de `cdn.shopify.com` y generar automáticamente `src` (`width=800`) y `srcSet` responsivo (`480w`, `800w`, `1200w`, `1600w`) sin pedir anchos superiores al `width` original si se conoce.

## 2. Hook Dinámico de Colección y Mapeo "Arrastrar y Listo"

- [x] 2.1 Crear `src/hooks/useShopifyCollection.ts` con estrategia *stale-while-revalidate* (`sessionStorage` + memoria), mapeo de `ShopifyProduct` a `CollectionPiece` (1ª imagen = portada de grilla, `product.images` en orden = perspectivas con `alt` accesible autogenerado si falta, título, descripción, precio y referencia al producto/variantes) y fallback seguro a las piezas locales en `?demoMode=true`, error de red o colección vacía.
- [x] 2.2 Actualizar `CollectionShowcase.tsx` para permitir que cada `CollectionPiece` aporte directamente su `shopifyProduct` (además del cruce por `handle` en `useShopify().products`), de modo que cualquier producto nuevo agregado a `cuoro` en Shopify tenga variante y botón `+` de carrito funcionales de inmediato.
- [x] 2.3 Conectar `src/pages/AccessoriesCollection.tsx` (`CUORO`) a `useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES)` y añadir en `src/styles/accessories-collection.css` un encuadre base `.accessories-collection .wachi-stage__img` para productos con handles nuevos sin clases CSS dedicadas.

## 3. Portadas de Colección en Home y Precarga Sincronizada

- [x] 3.1 Actualizar `src/components/ShoppableGallery.tsx` para priorizar `collection.image.url` de Shopify cuando `!isDemo`, dejando `localHeroFallback` únicamente para modo demo o colecciones sin imagen en Shopify.
- [x] 3.2 Ajustar `src/lib/collection-images.ts` y `CollectionShowcase.tsx` para que `useCollectionGridReady` sincronice las URLs reales de `pieces.map(p => p.image)` y para que la precarga especulativa de `cuoro` desde el Home precargue los productos e imágenes reales de Shopify.

## 4. Verificación, Tests y Guía Rápida para el Cliente

- [x] 4.1 Agregar pruebas unitarias con Vitest para: generación de `srcSet` de `cdn.shopify.com` en `catalogImageProps`, mapeo/orden de fotos y fallback seguro en `useShopifyCollection`, y prioridad de imagen de portada de Shopify en `ShoppableGallery`.
- [x] 4.2 Ejecutar suite completa de tests (`npm test`) y build de producción (`npm run build`) verificando cero regresiones en `CUORO`, `COSMOS` y `WACHI`.
- [x] 4.3 Redactar una guía ultra simple de media página (5 pasos sin tecnicismos) lista para reenviar por WhatsApp/correo al cliente explicándole cómo subir/ordenar fotos de `CUORO` y cambiar su portada en Shopify.
