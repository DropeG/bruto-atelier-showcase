# Alineación Validada: Gestión Autónoma de Fotos de CUORO y Portadas de Colección desde Shopify

- **Fecha:** 2026-12-10
- **Estado:** Aprobado por el usuario (Listo para Etapa de Propuesta)

## 1. Intención y Objetivo (El Qué y el Porqué)
Permitir que el cliente de Bruto Atelier suba, reemplace, ordene y publique por sí mismo las fotos y productos de la colección **CUORO** (así como las portadas de colecciones en el Home) directamente desde el panel estándar de Shopify con cero complejidad técnica. Esto elimina la dependencia del desarrollador (quien estará de viaje dos semanas sin computador) para publicar las nuevas fotografías de CUORO.

## 2. Contexto del Proyecto
- **Conexión Shopify activa:** `src/lib/shopify/client.ts`, `src/lib/shopify/queries.ts` y `src/contexts/ShopifyContext.tsx` ya consultan la Storefront GraphQL API (`bruto-atelier-spzrd2zq.myshopify.com`).
- **Bloqueos actuales detectados:**
  - `src/pages/AccessoriesCollection.tsx` define un arreglo estático `pieces` (`tabaquera`, `sleeve`, `tarjetero`) con rutas locales en `/images/shopify-demo/accesorios/...`.
  - `src/components/CollectionShowcase.tsx` cruza con `products` de Shopify solo por `handle` para leer título, variantes y precio, pero ignora las imágenes (`featuredImage`, `images`), descripciones actualizadas y cualquier producto nuevo agregado a la colección `cuoro`.
  - `src/components/ShoppableGallery.tsx` evalúa `const imageUrl = localHeroFallback || image?.url`, forzando siempre la imagen local por encima de `collection.image.url` de Shopify.
  - `src/lib/catalog-images.ts` solo genera `srcSet` responsivo para archivos locales registrados en `catalog-images.json`; las URLs remotas de `cdn.shopify.com` pasan sin parámetros de redimensionado (`width`), lo que descargaría archivos originales pesados si el cliente sube fotos de cámara sin comprimir.

## 3. Alcance Validado
### ✅ Entra (Goals / In-Scope)
- Alimentar **CUORO** (`/coleccion/accesorios`) dinámicamente desde la colección `cuoro` en Shopify Storefront API: productos publicados en el orden definido por el cliente en Shopify, foto principal en grilla, galería completa de perspectivas en el visor, título, descripción, variantes y precio.
- Priorizar la imagen de portada subida en Shopify (`collection.image.url`) en las tarjetas de colecciones del Home (`ShoppableGallery.tsx`), usando la imagen local únicamente como respaldo cuando Shopify no tenga imagen o esté en modo demo.
- Redimensionado responsivo automático (`src` + `srcSet` con parámetros de transformación del CDN de Shopify `cdn.shopify.com`) en `catalogImageProps` / utilidades de imagen, para que la web mantenga carga rápida aunque el cliente suba fotografías originales de alto peso.
- Soportar grillas dinámicas con cualquier cantidad de productos en `CUORO` (1, 2, 3, 4+ piezas) aprovechando el grid adaptativo existente en `CollectionShowcase` y `accessories-collection.css`.

### ❌ No Entra (Non-Goals / Anti-Goals)
- Migrar a Shopify los videos o fotografías editoriales fijas del Home (`Index.tsx`) ni el portafolio de Arquitectura e Interiorismo (`src/data/Gallery.tsx`).
- Exigir al cliente el uso de *Metafields*, *Metaobjects*, etiquetas especiales, nombres de archivo estrictos o herramientas externas de compresión/recorte.
- Modificar el flujo bespoke de solicitud de cotización a medida de **WACHI** (`src/pages/WachiCollection.tsx`), manteniéndolo intacto para evitar riesgos antes del viaje.

## 4. Decisiones y Supuestos Aprobados
- **Flujo "arrastrar y listo" en Shopify Admin:**
  - Para fotos de piezas de CUORO: el cliente entra a *Productos* en Shopify (asignados a la colección `CUORO` con handle `cuoro`), arrastra las fotos en *Multimedia* y las ordena con el mouse. La **1ª foto** es la imagen de la grilla y **todas las fotos en su orden** conforman las perspectivas del carrusel del visor.
  - Para agregar o quitar piezas en CUORO: basta con incluir un producto activo en la colección `cuoro` (o archivarlo/quitarlo) en Shopify; aparecerá automáticamente sin tocar código.
  - Para la portada de colección en el Home: el cliente edita la imagen de la colección `CUORO` en *Productos > Colecciones* de Shopify.
- **Seguro de viaje (Fallback resiliente):** Si Shopify está activo y la colección `cuoro` (o la portada de colección) devuelve productos con imágenes, mandan siempre los datos e imágenes de Shopify. Solo si la colección viene vacía, un producto no tiene imágenes cargadas aún, falla la red o se activa `?demoMode=true`, el sitio cae suavemente en las piezas/imágenes locales actuales para que la página jamás quede rota ni en blanco.
- **Soporte opcional de variantes con color/opción:** Si el cliente crea variantes con imagen asociada en un producto de CUORO en Shopify, el visor respetará la variante y su precio/carrito sin requerir código nuevo.

## 5. Notas para la Etapa de Propuesta
- Revisar el caché de sesión en `useHomepageCollections` (`sessionStorage` en `src/hooks/useHomepageProducts.ts`) y la consulta de colección por handle (`GET_COLLECTION_BY_HANDLE_QUERY` actualmente tiene `$first: Int = 4` y `images(first: 10)`), ampliando `$first` (ej. 24 productos y 20 imágenes) y evitando cachés pegados que impidan al cliente ver sus fotos recién subidas al recargar la página.
- Verificar cómo interactúa `useCollectionGridReady` y `COLLECTION_REGISTRY` (`src/lib/collection-images.ts`) cuando las URLs de la grilla provienen dinámicamente de Shopify en lugar de rutas estáticas predeclaradas, asegurando que la grilla nunca quede con `opacity: 0` ni espere recursos locales innecesarios.
- Documentar una mini-guía de 5 pasos ultra simple para entregarle al cliente antes del viaje.
