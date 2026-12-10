## MODIFIED Requirements

### Requirement: Ruta y vista de colección COSMOS
El sistema SHALL exponer la ruta `/coleccion/cosmos` renderizando la colección **COSMOS** de Joyería mediante el componente compartido `CollectionShowcase` alimentado dinámicamente desde `collection(handle: "cosmos")` de Shopify (`useShopifyCollection`), mostrando el encabezado editorial (`Colección` / `COSMOS`), la grilla de piezas adaptada responsivamente según la cantidad de productos (`1`, `2`, `3`, `4+`) en el orden definido en Shopify, y el visor *stage* interactivo con las perspectivas del producto, descripción multi-línea desde `descriptionHtml`, precio en CLP y botón de agregar a la bolsa. Ante falla de red, colección vacía o `?demoMode=true`, el sistema SHALL caer suavemente en `FALLBACK_COSMOS_PIECES`.

#### Scenario: Navegación a `/coleccion/cosmos` con datos en vivo de Shopify
- **WHEN** el usuario navega a `/coleccion/cosmos` y Shopify responde con productos activos en `collection(handle: "cosmos")`
- **THEN** visualiza el título `Colección` / `COSMOS` y las piezas devueltas por Shopify en su orden, con fotos desde `cdn.shopify.com`, título, descripción multi-línea (preservando saltos de línea de `<p>` y `<br>`), precio en CLP y perspectivas navegables por flechas, indicadores y teclado (`ArrowLeft`, `ArrowRight`, `Escape`)

#### Scenario: Publicación de futuras piezas de joyería desde Shopify
- **WHEN** el comercio agrega nuevas piezas con imágenes a la colección `cosmos` en Shopify (sin modificar código)
- **THEN** la grilla adapta automáticamente su distribución de columnas, centrado y escala según el nuevo total de piezas, y el visor *stage* las renderiza sin duplicar lógica de layout, animaciones ni carrito

#### Scenario: Respaldo resiliente ante falla de red o modo demo en COSMOS
- **WHEN** Shopify no está disponible, la colección `cosmos` viene vacía o la URL incluye `?demoMode=true`
- **THEN** `/coleccion/cosmos` renderiza `FALLBACK_COSMOS_PIECES` con sus imágenes y textos locales sin quedar en blanco

### Requirement: Selector de color estilo Yeezy en el visor stage de Anillo Cosmos
El visor *stage* de piezas con variantes de `Color` en `/coleccion/cosmos` (como **Anillo Cosmos**) SHALL presentar un selector de color minimalista inspirado en Yeezy cuando el usuario presiona el botón `+`. Al abrirse el selector, el título de la pieza SHALL reemplazarse por `SELECCIONAR COLOR` acompañado de un botón de cierre (`×`) a la derecha, la descripción editorial SHALL ocultarse y debajo del precio SHALL mostrarse los círculos de color correspondientes a las variantes de Shopify (ej. **Blanco** y **Negro**). Al cambiar de color, el visor *stage* SHALL mostrar las perspectivas correspondientes a ese color desde Shopify conservando la misma perspectiva activa (acotada al número de perspectivas disponibles), y al cerrar el selector SHALL volver a mostrar la descripción multi-línea proveniente de Shopify.

#### Scenario: Apertura del selector de color al presionar el botón más
- **WHEN** el usuario está viendo una pieza con variantes de `Color` (como **Anillo Cosmos**) en el visor *stage* y presiona el botón `+` con el selector cerrado
- **THEN** el encabezado cambia a `SELECCIONAR COLOR` junto con el botón `×` de cierre, se oculta la descripción de la pieza y aparecen debajo del precio los círculos de selección de color hidratados desde las variantes de Shopify

#### Scenario: Cambio automático de la imagen del anillo conservando la perspectiva activa
- **WHEN** el usuario está en la perspectiva 2 o 3 del anillo negro y hace clic en el círculo blanco
- **THEN** el visor *stage* muestra inmediatamente la misma perspectiva (2 o 3) del anillo blanco desde Shopify sin reiniciar a la perspectiva 1
- **WHEN** el usuario está en la perspectiva 2 o 3 del anillo blanco y hace clic en el círculo negro
- **THEN** el visor *stage* muestra inmediatamente la misma perspectiva (2 o 3) del anillo negro desde Shopify sin reiniciar a la perspectiva 1

#### Scenario: Agregar a la bolsa la variante del color seleccionado y cierre del selector
- **WHEN** el selector de color está abierto y el usuario presiona el botón `+`
- **THEN** se agrega a la bolsa de compras la variante correspondiente al color activo (**Blanco** o **Negro**) con su imagen y título de variante respectivos
- **WHEN** el usuario presiona el botón `×` o la tecla `Escape` mientras el selector de color está abierto
- **THEN** se cierra el selector de color y vuelve a mostrarse el nombre de la pieza y su descripción multi-línea proveniente de Shopify
