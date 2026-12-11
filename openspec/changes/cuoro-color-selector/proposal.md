## Why

Los accesorios de la colección **CUORO** (*Tabaquera*, *Sleeve*, *Tarjetero* y futuras piezas) se presentarán en 4 colores (*Rojo chilli*, *Verde agreste*, *Azul rey* y *Naranjo Hermes*), pero mostrar los círculos permanentemente recargaría la ficha minimalista de cada pieza. Además, el cliente necesita poder cargar y ordenar las variantes de color y sus fotos directamente desde **Shopify Admin** sin tocar código ni depender del desarrollador.

## What Changes

- **Selector de color bajo `+` en `CollectionShowcase` (`colorPickerMode="on-add"`):**
  - En piezas de **CUORO** con variantes de color, los círculos permanecen ocultos al abrir la ficha.
  - Al presionar `+`, la ficha transiciona al modo selector de color (encabezado contextual con botón `X` para cerrar y fila de círculos de color).
  - Al clickear cualquier círculo de color, la imagen cambia al color seleccionado **manteniendo la misma perspectiva actual** (`perspectiveIndex`), permitiendo previsualizar todos los colores antes de comprar.
  - Dentro del selector abierto se muestra una acción de confirmación (`AGREGAR`) que añade la variante exacta del color elegido a la bolsa de Shopify y conserva el feedback de carga/agregado.
  - **Anillo Cosmos** mantiene su comportamiento actual (`colorPickerMode="inline"`, círculos siempre visibles) sin cambios.
- **4 colores base y respaldo sin fotos definitivas:**
  - Configurar *Rojo chilli*, *Verde agreste*, *Azul rey* y *Naranjo Hermes* en `FALLBACK_CUORO_PIECES` (`src/pages/AccessoriesCollection.tsx`), reutilizando las perspectivas actuales como respaldo mientras se suben las fotos reales por color en Shopify.
- **Mapeo robusto de variantes y fotos por color desde Shopify Admin (`src/lib/shopify/collectionStore.ts`):**
  - Extender `COLOR_SWATCH_MAP` y la resolución de swatches para soportar los 4 colores compuestos de CUORO, coincidencia parcial por palabra base (ej. si el cliente crea *"Verde oliva"* o *"Azul petróleo"* en el futuro), y lectura opcional de swatch nativo de Shopify (`optionValues.swatch.color` en Storefront API) para que cualquier color nuevo creado por el cliente pinte automáticamente su círculo exacto.
  - Mejorar el emparejamiento de múltiples perspectivas por color (`buildColorOptions`) para nombres de color compuestos (varias palabras) y para una convención simple de orden/etiquetado en Shopify Admin.
- **Guía operativa de Shopify Admin:**
  - Documentar un paso a paso claro y accionable en español para cargar variantes `Color` y sus fotos por perspectiva en Shopify Admin (primero para el desarrollador y replicable para el cliente).

## Capabilities

### New Capabilities
- `cuoro-color-picker`: Selector de color desplegable bajo `+` en CUORO con preservación de perspectiva, confirmación explícita para agregar a la bolsa, respaldo para los 4 colores base y sincronización intuitiva de variantes/fotos/swatches desde Shopify Admin.

### Modified Capabilities
<!-- Ninguna capacidad existente cambia sus requisitos incompatibles; Cosmos mantiene el modo inline y el feedback de bolsa se preserva al confirmar el agregado. -->

## Impact

- `src/components/CollectionShowcase.tsx`: Nuevo prop `colorPickerMode?: 'inline' | 'on-add'`, estado `isColorPickerOpen`, transición inline del selector de color bajo `+`, preservación de perspectiva al elegir color y confirmación para agregar a la bolsa.
- `src/pages/AccessoriesCollection.tsx`: Activar `colorPickerMode="on-add"` y definir los 4 colores base en `FALLBACK_CUORO_PIECES`.
- `src/lib/shopify/queries.ts` y `src/types/shopify.ts`: Solicitar `options { id name optionValues { id name swatch { color } } }` (compatible con Storefront API `2024-07`+) para leer swatches nativos de Shopify cuando el cliente configure colores nuevos.
- `src/lib/shopify/collectionStore.ts`: Soporte de swatches curados de CUORO, prioridad a swatch nativo de Shopify, fallback por palabra clave y emparejamiento multi-palabra de fotos por color.
- `src/styles/wachi-collection.css` / `src/styles/accessories-collection.css`: Estilos minimalistas para el panel inline del selector de color y botón de confirmación.
- Tests unitarios y de integración en `src/hooks/useShopifyCollection.test.tsx` y nuevo/actualizado test de `CollectionShowcase` para validar el flujo `+` → elegir color → preservar perspectiva → agregar a bolsa.
