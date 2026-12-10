## ADDED Requirements

### Requirement: Carga dinámica de piezas e imágenes de la colección CUORO desde Shopify
La vista `/coleccion/accesorios` (`CUORO`) SHALL consultar la colección con handle `cuoro` en Shopify Storefront API y construir dinámicamente las piezas de `CollectionShowcase` respetando el orden de productos definido en Shopify Admin, utilizando la primera imagen del producto como imagen principal de grilla y la lista completa ordenada de `product.images` como perspectivas del visor detallado, junto con su título, descripción, variantes y precio reales.

#### Scenario: Cliente sube o reordena fotos de un producto existente en CUORO
- **WHEN** el cliente sube nuevas fotografías o cambia su orden en la sección *Multimedia* de un producto perteneciente a la colección `cuoro` en Shopify Admin y recarga `/coleccion/accesorios`
- **THEN** la grilla muestra la primera fotografía configurada en Shopify como portada de la pieza y el visor detallado recorre todas las fotografías en el mismo orden definido en Shopify

#### Scenario: Cliente agrega un nuevo producto a la colección CUORO
- **WHEN** el cliente crea o activa un cuarto producto con fotografías y precio dentro de la colección `cuoro` publicada en el canal `BRUTO Atelier`
- **THEN** `/coleccion/accesorios` renderiza automáticamente las 4 piezas usando la grilla adaptativa (`data-piece-count="4"`, `data-piece-parity="even"`) y permite agregar el nuevo producto a la bolsa sin cambios de código

#### Scenario: Producto en Shopify con una sola fotografía
- **WHEN** un producto activo de la colección `cuoro` en Shopify tiene únicamente 1 fotografía cargada
- **THEN** la pieza se muestra en la grilla y en el visor detallado con esa fotografía, ocultando las flechas y puntos de paginación de perspectivas (`activePerspectives.length === 1`)

### Requirement: Respaldo resiliente ante ausencia de datos o modo demostración
El sistema SHALL conservar las piezas e imágenes locales de `CUORO` como respaldo automático cuando se navegue con `?demoMode=true`, cuando Shopify no esté configurado, cuando falle la red sin caché previa, o cuando la colección `cuoro` en Shopify no devuelva ningún producto con imágenes.

#### Scenario: Falla de red o colección vacía durante operación en vivo
- **WHEN** la consulta a la colección `cuoro` en Shopify falla por error de red o retorna 0 productos con imagen y no existe caché válida en la sesión
- **THEN** `/coleccion/accesorios` renderiza el catálogo local de respaldo sin dejar la pantalla en blanco ni romper la navegación

#### Scenario: Producto individual sin fotos en una colección con otros productos válidos
- **WHEN** un producto dentro de `cuoro` en Shopify coincide por `handle` con una pieza local de respaldo pero aún no tiene imágenes subidas en Shopify
- **THEN** el sistema utiliza las imágenes de respaldo locales para ese handle; si es un producto nuevo sin imágenes ni respaldo local, se omite de la grilla hasta que el cliente le suba al menos una foto

### Requirement: Encuadre visual uniforme para piezas dinámicas sin clases CSS por producto
Los estilos de `.accessories-collection` SHALL proveer una regla de encuadre base para las imágenes del visor detallado de modo que cualquier producto nuevo creado desde Shopify se visualice centrado, contenido (`object-fit: contain`) y proporcionado sin requerir selectores CSS específicos por `handle`.

#### Scenario: Visualización en escenario de un producto con handle nuevo
- **WHEN** el usuario abre en `/coleccion/accesorios` una pieza creada en Shopify con un `handle` nuevo (ej. `porta-pasaporte`)
- **THEN** sus perspectivas se renderizan centradas y escaladas armónicamente dentro de `.wachi-stage__media` tanto en Desktop como en móvil sin desbordes ni recortes involuntarios
