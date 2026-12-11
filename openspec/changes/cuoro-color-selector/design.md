## Context

La colección **CUORO** (`src/pages/AccessoriesCollection.tsx`) usa `CollectionShowcase` y ya está conectada en vivo a Shopify (`useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES)`). Por su parte, **Anillo Cosmos** (`src/pages/CosmosCollection.tsx`) ya usa `CollectionShowcase` con selector de colores en línea (`wachi-stage__colors--inline`) que preserva `perspectiveIndex` al cambiar de color, y **WACHI** (`src/pages/WachiCollection.tsx`) ya implementa el patrón visual de abrir un selector inline al hacer click en la acción principal con botón `X` de cierre.

Ahora CUORO incorporará 4 colores por pieza (*Rojo chilli*, *Verde agreste*, *Azul rey*, *Naranjo Hermes*), aún sin fotografías definitivas por color. El usuario requiere:
1. Ocultar los círculos de color inicialmente y mostrarlos solo cuando se presiona `+`.
2. Permitir clickear cualquiera de los 4 círculos para ver el cambio de color **en la misma perspectiva actual**, y luego confirmar para agregar a la bolsa.
3. Que tanto él como su cliente puedan cargar y ordenar variantes de color y múltiples perspectivas por color desde **Shopify Admin** de manera intuitiva y a prueba de errores.

## Goals / Non-Goals

**Goals:**
- Implementar `colorPickerMode="on-add"` en `CollectionShowcase.tsx` (activado en `AccessoriesCollection.tsx`) sin alterar `colorPickerMode="inline"` (default, usado en `CosmosCollection.tsx`).
- Preservar `perspectiveIndex` al cambiar de color dentro del selector y al navegar perspectivas con flechas/dots/teclado mientras el selector está abierto.
- Permitir previsualizar los 4 colores antes de agregar a la bolsa mediante un flujo de dos pasos claro: `+` abre el selector → click en círculo cambia color en la misma perspectiva y muestra su nombre → botón de confirmación agrega la variante seleccionada a la bolsa.
- Resolver automáticamente colores y perspectivas desde Shopify Admin sin obligar al cliente a renombrar archivos ni llenar campos técnicos (combinando swatch nativo de Shopify, mapa de colores curados y agrupación por bloques contiguos + coincidencia por nombre/alt).
- Mantener fallback seguro para los 4 colores de CUORO mientras las fotos definitivas aún no se suben a Shopify.

**Non-Goals:**
- Modificar `CosmosCollection.tsx` (mantiene círculos siempre visibles) o `WachiCollection.tsx`.
- Introducir metafields personalizados o apps de terceros en Shopify Admin.
- Editar o generar fotografías reales de los 4 colores.

## Decisions

### 1. Nuevo modo `colorPickerMode?: 'inline' | 'on-add'` en `CollectionShowcase.tsx`
- **Decisión:** Agregar el prop opcional `colorPickerMode` con valor por defecto `'inline'` (retrocompatible con **Cosmos**). En `AccessoriesCollection.tsx`, pasar `colorPickerMode="on-add"`.
- **Flujo en modo `'on-add'` cuando `hasColors` es verdadero:**
  1. **Estado cerrado (inicial):** La ficha muestra título, descripción, precio y botón circular `+` (idéntico al estado actual de CUORO, sin círculos visibles).
  2. **Al presionar `+`:** Se activa `isColorPickerOpen = true`. En el área de información (`wachi-stage__info`):
     - El encabezado muestra `"Color"` junto al nombre del color activo (ej. `Color — Rojo chilli`) y un botón `X` para cerrar el selector (siguiendo el patrón exacto de `WachiCollection.tsx`).
     - La descripción se oculta temporalmente para mantener el bloque limpio y sin saltos bruscos de altura.
     - Se despliegan los círculos de color (`role="radiogroup"`).
     - Debajo de los círculos aparece un botón de confirmación minimalista (`AGREGAR`) que llama a `handleAddToCart()` con la variante del color seleccionado y mantiene los estados visuales `adding` / `added` / `error`.
  3. **Al clickear un círculo de color:** Actualiza `selectedColorId`, mantiene `perspectiveIndex` acotado al rango de perspectivas del nuevo color (`Math.min(prev, color.perspectives.length - 1)`), y **no** cierra el selector ni agrega automáticamente a la bolsa (permitiendo probar los 4 colores en la misma perspectiva).
  4. **Cierre automático:** Cambiar de pieza verticalmente (`handleVerticalNavigatePiece`), cerrar la pieza (`handleClosePiece`) o presionar `Escape` cuando el selector está abierto cierra el selector (`Escape` cierra primero el selector de color antes de cerrar la pieza).
  5. **Piezas sin colores (`!hasColors`):** El botón `+` sigue agregando directamente a la bolsa como hoy.
- **Alternativa considerada:** *Agregar inmediatamente a la bolsa al clickear un círculo de color.* Descartado porque impediría al usuario comparar los 4 colores en la misma perspectiva antes de elegir cuál comprar.

### 2. Paleta curada de los 4 colores CUORO + resolución automática de colores futuros
- **Decisión:** Definir en `src/lib/shopify/collectionStore.ts` los 4 tonos curados de CUORO y una cascada de resolución de swatch en 4 niveles:
  1. **Swatch nativo de Shopify (`optionValues[].swatch.color`):** Ampliar `PRODUCT_FIELDS` en `src/lib/shopify/queries.ts` para pedir `options { id name values optionValues { id name swatch { color } } }`. Si el cliente asigna un color visual en Shopify Admin, se usa ese hex exacto automáticamente sin tocar código.
  2. **Coincidencia exacta en `COLOR_SWATCH_MAP`:** Incluye los 4 colores de CUORO:
     - `rojo chilli` / `rojo chili` → `#B22222` (rojo intenso cálido)
     - `verde agreste` → `#2F5233` (verde bosque orgánico)
     - `azul rey` → `#1B3B8C` (azul rey profundo)
     - `naranjo hermes` / `naranja hermes` → `#D9621B` (naranjo cuero cálido)
  3. **Swatch del fallback local (`fallbackColor?.swatch`)** si existe.
  4. **Coincidencia por palabra base en `COLOR_SWATCH_MAP`:** Si el cliente crea en el futuro un color compuesto sin swatch nativo (ej. *"Verde oliva"* o *"Azul petróleo"*), buscar cada token en el mapa (`verde`, `azul`, `naranjo`/`naranja`, `rojo`, etc.) antes de caer en el gris neutro `#d8d5cf`.
- **Por qué:** Garantiza estética curada hoy para los 4 colores y autonomía real mañana si el cliente agrega un 5.º color desde Shopify Admin.

### 3. Agrupación intuitiva de múltiples perspectivas por color en Shopify Admin
- **Decisión:** Mejorar `buildColorOptions()` en `src/lib/shopify/collectionStore.ts` con una estrategia híbrida de 3 pasos para asociar imágenes de `product.images` a cada variante `Color`:
  1. **Imagen principal de variante (`variant.image`):** Siempre es la Perspectiva 1 de ese color.
  2. **Coincidencia explícita multi-palabra (altText o nombre de archivo):** Soporta nombres compuestos (`rojo-chilli`, `verde-agreste`, `azul-rey`, `naranjo-hermes` o su palabra distintiva como `chilli`, `agreste`, `rey`, `hermes`) sin generar falsos positivos con `-fondo-blanco`.
  3. **Agrupación por bloques contiguos (cero fricción para el cliente):** Si al menos 2 variantes tienen `variant.image` distinta dentro de `product.images`, cualquier imagen intermedia sin etiqueta explícita ubicada después de la imagen principal de la variante `i` y antes de la imagen principal de la variante `i+1` se asigna automáticamente a la variante `i`.
  - **Respaldo sin fotos aún:** Si una variante todavía no tiene imagen propia ni imágenes emparejadas, hereda las perspectivas generales del producto (`shopifyImages` o `fallback`) para que el visor nunca muestre una imagen vacía al clickear ese color.
- **Por qué:** Permite al cliente subir fotos en Shopify Admin simplemente arrastrando los bloques en orden (ej. 3 fotos Rojo chilli → 3 fotos Verde agreste → 3 fotos Azul rey → 3 fotos Naranjo Hermes) y asignando la 1.ª foto de cada bloque a su variante, **sin tener que renombrar archivos ni llenar Alt Text**. Y si prefiere usar Alt Text o nombres de archivo, también funciona.

### 4. Fallback local para CUORO mientras llegan las fotos
- **Decisión:** En `src/pages/AccessoriesCollection.tsx`, agregar `colors` con los 4 colores (*Rojo chilli*, *Verde agreste*, *Azul rey*, *Naranjo Hermes*) a cada pieza de `FALLBACK_CUORO_PIECES` reutilizando temporalmente sus `perspectives` actuales. En modo live de Shopify, si el producto ya tiene variantes `Color`, mandan las de Shopify; si aún no se han creado variantes en Shopify, no se rompen las compras porque se usa el producto tal como viene de Shopify (o el fallback en demo mode).

## Risks / Trade-offs

- **[Riesgo] El cliente sube fotos mezcladas sin orden por bloque y sin Alt Text/nombre** → **Mitigación:** La guía paso a paso de Shopify Admin explicará la regla visual simple (*"sube las fotos agrupadas por color en orden y marca la 1.ª de cada grupo en su variante"*), con Alt Text opcional como respaldo.
- **[Riesgo] La tienda en Shopify aún usa API `2024-07` y algún entorno de test/mock no incluye `optionValues`** → **Mitigación:** `optionValues` es opcional en `ShopifyProductOption` (`optionValues?: ...`) y fue introducido en `2024-07`, por lo que es 100% compatible con producción y con todos los mocks existentes.
- **[Riesgo] Alerta de contraste en botón de confirmación o swatch claro** → **Mitigación:** Mantener bordes sutiles `#c9c6bf` en todos los círculos y anillo doble de selección (`#fff` + `#171715`) consistente con la identidad minimalista de Bruto Atelier.
