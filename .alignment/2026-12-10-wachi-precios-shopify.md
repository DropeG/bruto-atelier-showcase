# Alineación Validada: Conexión de Precios y Variantes WACHI con Shopify

- **Fecha:** 2026-12-10
- **Estado:** Aprobado por el usuario (Listo para Etapa de Propuesta)

## 1. Intención y Objetivo (El Qué y el Porqué)
Conectar la colección **WACHI** a **Shopify** como fuente real de verdad para sus precios y variantes por medida, y actualizar todos los precios a la lista real vigente (CLP). El objetivo es que el cliente pueda modificar cualquier precio de WACHI (incluyendo precios diferenciados por medida) directamente desde el Admin de Shopify y que tanto la web como los Draft Orders generados al solicitar una pieza reflejen los valores actualizados de forma automática, sin depender de cambios de código.

## 2. Contexto del Proyecto
- En la tienda Shopify (`bruto-atelier-spzrd2zq.myshopify.com`) ya existe la colección `wachi` (`gid://shopify/Collection/523433115968`) con los 4 productos:
  - `set-wachi` ("Set WACHI") — actualmente `$4.990.000` (1 variante `Default Title`)
  - `mesa-wachi` ("Mesa WACHI") — actualmente `$3.290.000` (1 variante `Default Title`)
  - `silla-wachi` ("Silla WACHI") — actualmente `$620.000` (1 variante `Default Title`)
  - `banqueta-wachi` ("Banqueta WACHI") — actualmente `$890.000` (1 variante `Default Title`)
- En la web, `src/pages/WachiCollection.tsx` actualmente ignora Shopify y usa un arreglo `pieces` con precios fijos locales (un único precio por pieza, sin diferenciar por medida).
- `src/components/WachiRequestDrawer.tsx` envía ese precio local a `api/wachi-draft-order.ts`, que crea un Draft Order en Shopify Admin con ítems personalizados (`originalUnitPrice`).
- Otras colecciones como CUORO (`src/pages/AccessoriesCollection.tsx`) ya consumen Shopify dinámicamente mediante `src/hooks/useShopifyCollection.ts` y `src/lib/shopify/collectionStore.ts` con estrategia stale-while-revalidate y fallback local.

## 3. Alcance Validado

### ✅ Entra (Goals / In-Scope)
- Configurar en Shopify los precios de lista reales en CLP y variantes por medida en la colección `wachi`:
  - **Mesa WACHI (`mesa-wachi`)**:
    - Medida `140–156` (`Largo entre 140-156 cm Ancho entre 80-120 cm`): **$2.190.000**
    - Medida `157–189` (`Largo entre 157-189 cm Ancho entre 80-120 cm`): **$2.390.000**
    - Medida `190–220` (`Largo entre 190-220 cm Ancho entre 80-120 cm`): **$2.690.000**
  - **Banqueta WACHI (`banqueta-wachi`)**:
    - Medida `130` (`130 X 45 X 45`): **$590.000**
    - Medida `150` (`150 X 45 X 45`): **$640.000**
    - Medida `160` (`160 X 45 X 45`): **$690.000**
  - **Silla WACHI (`silla-wachi`)**:
    - Medida única: **$270.000**
  - **Set WACHI (`set-wachi`)**:
    - Precio de lista actualizado: **$3.490.000**
- Conectar `src/pages/WachiCollection.tsx` a la colección `wachi` de Shopify (Storefront API) para leer en vivo precios y variantes por medida, de modo que futuras ediciones en Shopify Admin se reflejen automáticamente en la web.
- Propagar el precio exacto de la variante/medida seleccionada hacia `src/components/WachiRequestDrawer.tsx` (resumen y totales) y hacia `api/wachi-draft-order.ts` (Draft Order en Shopify Admin).
- Actualizar los precios de fallback locales (`src/pages/WachiCollection.tsx`, `src/lib/shopify/mockData.ts`) y tests asociados (`src/components/WachiRequestDrawer.test.tsx`, etc.) para mantener consistencia en modo demo o fallback.

### ❌ No Entra (Non-Goals / Anti-Goals)
- Cambiar el flujo de compra de WACHI (sigue operando como solicitud de pieza a medida → Draft Order en Shopify Admin, no como carrito/checkout directo).
- Mostrar multiplicadores reales ni márgenes brutos en la interfaz pública (son datos internos del negocio).
- Rediseñar visualmente la página de WACHI o el drawer de solicitud fuera de lo estrictamente necesario para mostrar el precio por medida.

## 4. Decisiones y Supuestos Aprobados
- **Fuente de verdad de precios:** Shopify es la fuente primaria de precios y variantes de WACHI para habilitar autogestión total del cliente desde Shopify Admin.
- **Precio de Set WACHI:** Confirmado por el usuario en **$3.490.000 CLP**.
- **Visualización antes de elegir medida:** En piezas con variantes de distinto precio (`Mesa` y `Banqueta`), mostrar `"Desde $..."` calculado dinámicamente a partir de la variante más económica retornada por Shopify; mostrar el precio exacto de cada variante en el selector de medidas y en el resumen de solicitud.
- **Resiliencia / Fallback:** Mantener fallback local con los nuevos precios reales para modo demo (`?demoMode=true`) o si Shopify no está disponible/tarda en responder, evitando mostrar precios antiguos.

## 5. Notas para la Etapa de Propuesta
- Verificar los permisos del token `SHOPIFY_ADMIN_TOKEN` para saber si se pueden crear/actualizar variantes y precios de los 4 productos de `wachi` vía script/API de Shopify Admin, o si requiere algún paso manual del cliente en el Admin de Shopify.
- Revisar cómo `WachiCollection.tsx` mapea cada producto de la colección `wachi` (`set-wachi`, `mesa-wachi`, `silla-wachi`, `banqueta-wachi`) con sus assets locales de perspectivas y clases CSS existentes (`kind`: `'ensemble' | 'table' | 'chair' | 'bench'`), asegurando no romper el preloading ni las transiciones de `framer-motion`.
- Considerar el orden de las medidas en Banqueta (actualmente en código está `160`, `150`, `130`; en la tabla está `130`, `150`, `160`) y asegurarse de que el mapeo entre opción/variante de Shopify y texto visible sea limpio y tolerante si el cliente edita precios después.
- Asegurar que el `WachiRequestLineItem` guarde el precio unitario de la variante seleccionada (no solo `piece.price`), ya que una misma pieza (`Mesa` o `Banqueta`) puede agregarse en distintas medidas con distintos precios en una misma solicitud.
