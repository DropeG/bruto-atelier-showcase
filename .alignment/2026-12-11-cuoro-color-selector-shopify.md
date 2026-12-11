# Alineación Validada: Selector de colores bajo `+` y variantes de color dinámicas desde Shopify para CUORO

- **Fecha:** 2026-12-11
- **Estado:** Aprobado por el usuario (Listo para Etapa de Propuesta)

## 1. Intención y Objetivo (El Qué y el Porqué)
Presentar los accesorios de la colección **CUORO** (*Tabaquera*, *Sleeve*, *Tarjetero* y futuras piezas) en **4 colores** (*Rojo chilli*, *Verde agreste*, *Azul rey* y *Naranjo Hermes*) con una interacción más limpia en el visor de detalle: los colores no se muestran permanentemente, sino que aparecen al presionar el botón `+`, permitiendo al visitante previsualizar cada color **manteniendo la misma perspectiva actual** antes de agregar a la bolsa.

Además, el sistema debe quedar preparado para que primero el desarrollador y luego el cliente puedan cargar y gestionar las fotos y variantes de color desde **Shopify Admin** de forma ordenada, intuitiva y sin tocar código (incluyendo una guía paso a paso clara).

## 2. Contexto del Proyecto
- `src/pages/AccessoriesCollection.tsx` renderiza **CUORO** mediante `CollectionShowcase` y carga productos en vivo desde Shopify con `useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES)`.
- `src/components/CollectionShowcase.tsx` ya soporta `piece.colors` y cambio de color preservando `perspectiveIndex` (actualmente usado en **Anillo Cosmos**, donde los círculos están siempre visibles en línea bajo el título).
- `src/pages/WachiCollection.tsx` ya establece el patrón visual de abrir un selector inline al presionar la acción principal (con encabezado contextual y botón `X` para cerrar).
- `src/lib/shopify/collectionStore.ts` ya construye `colors[]` a partir de variantes Shopify con opción `Color`, mapeando swatches vía `COLOR_SWATCH_MAP` y asociando fotos por variante/nombre/altText.

## 3. Alcance Validado
### ✅ Entra (Goals / In-Scope)
- **Interacción bajo `+` en CUORO:**
  - En la vista detallada de una pieza CUORO con colores, los círculos de color permanecen ocultos inicialmente.
  - Al presionar `+`, se abre el selector de color mostrando los círculos disponibles (con botón `X` para volver al estado inicial).
  - Al hacer click en un círculo de color, la imagen cambia al color seleccionado **manteniendo la misma perspectiva actual** (`perspectiveIndex`).
  - Dentro del selector abierto, mostrar una acción clara de confirmación (ej. `AGREGAR` / `+`) para añadir la variante del color elegido a la bolsa, permitiendo previsualizar los 4 colores antes de comprar.
- **4 colores base para CUORO:** *Rojo chilli*, *Verde agreste*, *Azul rey* y *Naranjo Hermes* configurados con sus swatches en el mapa de colores y en `FALLBACK_CUORO_PIECES` (usando las perspectivas actuales como respaldo mientras llegan las fotos definitivas).
- **Gestión ordenada e intuitiva desde Shopify Admin:**
  - Asegurar que `collectionStore.ts` resuelva limpiamente nombres de color compuestos (como *"Rojo chilli"*, *"Verde agreste"*, *"Azul rey"*, *"Naranjo Hermes"*) y sus múltiples perspectivas por color cuando se suban desde Shopify.
  - Entregar una guía paso a paso clara y práctica sobre cómo cargar productos, variantes de color y fotos por perspectiva en Shopify Admin (primero para el usuario y replicable para su cliente).

### ❌ No Entra (Non-Goals / Anti-Goals)
- Cambiar el comportamiento actual de **Anillo Cosmos** (sus círculos de color continúan siempre visibles).
- Modificar el flujo de solicitud bespoke de **WACHI**.
- Integración con Instagram.
- Producción o edición fotográfica de las fotos definitivas por color.

## 4. Decisiones y Supuestos Aprobados
- **Fuente de verdad:** **Shopify Admin** (confirmado por el usuario; la mención inicial a Instagram fue un lapsus).
- **Previsualizar antes de agregar:** Clickear un círculo de color dentro del selector solo cambia el color en la misma perspectiva; un botón de confirmación agrega la variante seleccionada a la bolsa.
- **Estado sin fotos definitivas:** Mientras no existan fotos por color en Shopify/local, cada color funciona usando las fotos actuales como respaldo y se actualizará automáticamente al subir las reales.
- **Swatches dinámicos:** Definir tonos curados para *Rojo chilli*, *Verde agreste*, *Azul rey* y *Naranjo Hermes*, y contemplar una convención sencilla para futuros colores que agregue el cliente desde Shopify sin tocar código.

## 5. Notas para la Etapa de Propuesta
- Evaluar en `collectionStore.ts` cómo agrupar múltiples perspectivas por color cuando el cliente suba fotos en Shopify Admin de la manera más intuitiva posible (por ejemplo: imagen de variante + orden/altText o prefijo simple, y soporte de swatches para colores compuestos o nuevos colores vía Shopify native color swatch / fallback inteligente).
- Respetar la estética minimalista cálida de Bruto Atelier (`wachi-collection.css` / `accessories-collection.css`) y la accesibilidad (`radiogroup`, `aria-checked`, teclado `Escape` para cerrar el selector).
- Incluir en la entrega final una guía corta y accionable en español para configurar las variantes y fotos en Shopify Admin.
