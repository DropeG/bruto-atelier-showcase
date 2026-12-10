## Context

El sitio web de Bruto Atelier Showcase cuenta con un flujo de autenticación de clientes Shopify (`AuthContext`, `NewsletterModal`) que originalmente fue diseñado alrededor de un incentivo de bienvenida de **10% OFF** (`BRUTO_SOCIO_10`). Este incentivo se manifiesta actualmente en cuatro capas:
1. Apertura automática de `NewsletterModal` a los 2.5 segundos de ingresar si el usuario no está autenticado y no existe `newsletterModalShown` en `localStorage`.
2. Renderizado del botón flotante `-10%` (`DiscountButton`) en `Index.tsx` mientras el scroll está en el tope (`scrollPos < 50`), acompañado de la regla `.floating-discount` en `src/index.css`.
3. Aplicación automática del código de descuento `BRUTO_SOCIO_10` sobre cualquier carrito activo de un usuario autenticado dentro de `ShopifyContext.tsx`.
4. Copy y badges promocionales (`10% OFF`, "Beneficio exclusivo", "Unirme y Activar 10% OFF", "tarifas preferenciales") en `NewsletterModal.tsx` y `Navigation.tsx`.

El negocio decidió eliminar el descuento de bienvenida para vender a precio full y mantener una entrada editorial limpia.

## Goals / Non-Goals

**Goals:**
- Suprimir toda interrupción automática al ingresar al sitio (ni popup con temporizador ni botón flotante `-10%`).
- Suprimir la inyección automática de `BRUTO_SOCIO_10` en el carrito de Shopify.
- Eliminar toda referencia visual y textual a `10% OFF` o tarifas preferenciales en los flujos de cuenta de usuario (modal, header desktop y drawer móvil), preservando la estética minimalista cálida de Bruto Atelier.
- Mantener 100% operativo el inicio de sesión y registro manual desde el ícono de perfil en la navegación.

**Non-Goals:**
- Remover el sistema de cuentas Shopify (`AuthContext`, `NewsletterModal` en modo manual, login/signup).
- Eliminar `applyCartDiscountCode` o la mutación `CART_DISCOUNT_CODES_UPDATE_MUTATION` de la capa de cliente Shopify (`src/lib/shopify/client.ts` y `queries.ts`).
- Agregar un formulario manual de cupones en el `CartDrawer`.
- Administrar o desactivar el código `BRUTO_SOCIO_10` dentro del panel Admin de Shopify.

## Decisions

1. **Modal de cuenta estrictamente bajo demanda (`NewsletterModal.tsx`):**
   - *Decisión:* Eliminar la rama `else` del `useEffect` que programa el `setTimeout(..., 2500)` y lee/escribe `localStorage("newsletterModalShown")`. El modal solo se abrirá cuando `shouldOpen` (`openModal ?? isAuthModalOpen`) sea `true`.
   - *Alternativa considerada:* Controlar la auto-apertura mediante una feature flag o prop `autoOpen={false}`. Se descartó porque añade código muerto y complejidad innecesaria cuando el requerimiento es suprimir definitivamente la interrupción de entrada.

2. **Eliminación completa de `DiscountButton`:**
   - *Decisión:* Borrar `src/components/DiscountButton.tsx`, su re-export en `src/components/index.ts`, su renderizado, estado `showDiscount` y listener de scroll en `src/pages/Index.tsx`, así como el selector `.floating-discount` en `src/index.css`.
   - *Alternativa considerada:* Ocultarlo con CSS o un flag. Se descartó para evitar mantener un componente huérfano y un event listener de scroll innecesario en la Home.

3. **Desacoplar `ShopifyContext.tsx` del cupón automático pero conservar la API de cupones:**
   - *Decisión:* Eliminar `discountedCartId` (`useRef`), la importación de `applyCartDiscountCode` y el `useEffect` que ejecuta `applyCartDiscountCode(cartId, ['BRUTO_SOCIO_10'])` en `ShopifyContext.tsx`, dejando intactas `applyCartDiscountCode` en `src/lib/shopify/client.ts` y `CART_DISCOUNT_CODES_UPDATE_MUTATION` en `src/lib/shopify/queries.ts`.
   - *Rationale:* Evita cualquier aplicación automática de descuento al iniciar sesión o crear carrito, sin perder la capacidad técnica si en el futuro se habilitan cupones manuales o campañas puntuales.

4. **Reemplazo editorial del copy de cuenta (`NewsletterModal.tsx` y `Navigation.tsx`):**
   - *Decisión:*
     - En `NewsletterModal.tsx`: quitar la píldora `10% OFF` del tab `"Unirme"`, cambiar el CTA de registro de `"Unirme y Activar 10% OFF"` a `"Crear Cuenta"`, y actualizar los textos de éxito a mensajes sobrios de cuenta activa sin menciones de descuentos ni tarifas preferenciales (p. ej. `"Has iniciado sesión correctamente."` y `"Tu cuenta en BRUTO Atelier ha sido creada correctamente."`, y el badge inferior `"Cuenta BRUTO Atelier Activa"`).
     - En `Navigation.tsx`: eliminar el bloque `"Beneficio exclusivo / 10% OFF"` del dropdown desktop y la píldora `"✦ 10% OFF"` del footer del menú móvil, manteniendo intactos el saludo, correo, etiqueta de cuenta y botón `"Cerrar sesión"`.

## Risks / Trade-offs

- **[Cupón `BRUTO_SOCIO_10` aún activo en Shopify Admin]** → Si un cliente conoce el código y lo introduce manualmente en el checkout nativo de Shopify, Shopify podría aplicarlo hasta que el propietario lo desactive en el Admin de Shopify. Mitigación: documentar explícitamente la recomendación operativa de desactivar el cupón en Shopify Admin.
- **[Carritos preexistentes con el código ya aplicado]** → Un usuario que ya tenía una sesión y un carrito guardado en `localStorage` con `BRUTO_SOCIO_10` antes del despliegue mantendrá ese descuento en ese carrito puntual hasta completar checkout o expirar el carrito. Mitigación: aceptable dado el bajo volumen y naturaleza efímera del carrito; los nuevos carritos y sesiones nunca recibirán el código automáticamente.
