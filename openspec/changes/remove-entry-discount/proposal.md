## Why

Actualmente el sitio interrumpe a los visitantes al ingresar con un popup automático a los 2.5 segundos, un botón flotante `-10%` en la Home y la aplicación automática del cupón `BRUTO_SOCIO_10` en el carrito de Shopify al iniciar sesión. El negocio decidió suprimir por completo este 10% de descuento de bienvenida para que todos los clientes compren a precio full y la experiencia de ingreso sea limpia, editorial y sin fricción promocional.

## What Changes

- **Desactivar auto-apertura del modal al ingresar:** Eliminar el temporizador de 2.5 segundos y el uso de `localStorage("newsletterModalShown")` en `NewsletterModal.tsx` para que el modal solo se abra de forma manual al hacer clic en el ícono de perfil del header.
- **Eliminar botón flotante `-10%`:** Retirar `DiscountButton` de `Index.tsx`, eliminar `src/components/DiscountButton.tsx`, su exportación en `src/components/index.ts`, el estado `showDiscount` en `Index.tsx` y la regla `.floating-discount` en `src/index.css`.
- **Eliminar aplicación automática del cupón en el carrito:** Remover el `useEffect` en `ShopifyContext.tsx` que aplica automáticamente `BRUTO_SOCIO_10` vía `applyCartDiscountCode` cuando existe un usuario autenticado con carrito activo.
- **Limpiar copy y badges de `10% OFF`:** Quitar todas las referencias a `10% OFF`, descuentos automáticos y tarifas preferenciales en `NewsletterModal.tsx` (tabs, botón CTA y pantalla de éxito) y en `Navigation.tsx` (dropdown de usuario en desktop y drawer de usuario en móvil).
- **Preservar infraestructura base:** Mantener intacto el flujo manual de login/registro de cuentas Shopify y conservar `applyCartDiscountCode` en `src/lib/shopify/client.ts` para posibles campañas futuras.

## Capabilities

### New Capabilities
- `member-account-entry-experience`: Define el comportamiento limpio de entrada al sitio sin popup automático ni CTA flotante de descuento, acceso exclusivamente manual a cuentas de usuario sin copy promocional de 10% OFF, y carrito sin inyección automática de códigos de descuento.

### Modified Capabilities
<!-- No existing spec requirements are modified; auth-modal-image-performance remains unchanged. -->

## Impact

- **Archivos modificados:**
  - `src/components/NewsletterModal.tsx`
  - `src/pages/Index.tsx`
  - `src/contexts/ShopifyContext.tsx`
  - `src/components/Navigation.tsx`
  - `src/components/index.ts`
  - `src/index.css`
- **Archivos eliminados:**
  - `src/components/DiscountButton.tsx`
- **Sin cambios en:** `src/lib/shopify/client.ts`, `src/lib/shopify/queries.ts`, `src/contexts/AuthContext.tsx`, ni en la configuración del Admin de Shopify (desactivar el código `BRUTO_SOCIO_10` en Shopify Admin queda como acción operativa manual del usuario).
