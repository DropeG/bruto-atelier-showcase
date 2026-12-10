# Alineación Validada: Supresión del 10% de Descuento al Ingresar

- **Fecha:** 2026-12-10
- **Estado:** Aprobado por el usuario (Listo para Etapa de Propuesta)

## 1. Intención y Objetivo (El Qué y el Porqué)
Eliminar por completo la experiencia promocional y el beneficio del **10% de descuento al ingresar** (popup automático de entrada, botón flotante `-10%`, textos/badges promocionales y aplicación automática del cupón en Shopify) para que los clientes paguen precio full y el ingreso al sitio sea limpio, sin interrupciones comerciales.

## 2. Contexto del Proyecto
El beneficio del 10% está distribuido actualmente en 4 puntos de la aplicación:
- `src/components/NewsletterModal.tsx`: Se auto-abre automáticamente a los 2.5 segundos de entrar (vía `localStorage.getItem("newsletterModalShown")`) si el usuario no ha iniciado sesión, y contiene textos y badges de `10% OFF`, `"Unirme y Activar 10% OFF"` y mensajes de éxito prometiendo el descuento automático y tarifas preferenciales.
- `src/components/DiscountButton.tsx` y `src/pages/Index.tsx`: Botón flotante `-10%` en la esquina inferior izquierda de la Home (más la regla CSS `.floating-discount` en `src/index.css`).
- `src/contexts/ShopifyContext.tsx`: Efecto que aplica automáticamente el cupón `'BRUTO_SOCIO_10'` al carrito mediante `applyCartDiscountCode(cartId, ['BRUTO_SOCIO_10'])` cuando hay un usuario autenticado con carrito activo.
- `src/components/Navigation.tsx`: Badges de `"Beneficio exclusivo / 10% OFF"` en el dropdown de usuario (desktop) y `"✦ 10% OFF"` en el drawer de usuario (móvil).

## 3. Alcance Validado
### ✅ Entra (Goals / In-Scope)
- Desactivar por completo la auto-apertura del modal (`NewsletterModal`) al ingresar al sitio.
- Retirar el botón flotante `DiscountButton` (`-10%`) de la Home y limpiar sus referencias/estilos asociados.
- Eliminar la aplicación automática del código de descuento `BRUTO_SOCIO_10` en `ShopifyContext.tsx`.
- Limpiar toda mención, badge o copy de `10% OFF`, descuento automático o tarifas preferenciales en `NewsletterModal.tsx` y `Navigation.tsx` (desktop y móvil).

### ❌ No Entra (Non-Goals / Anti-Goals)
- Eliminar el sistema de autenticación (registro e inicio de sesión de clientes de Shopify).
- Agregar un campo manual de ingreso de códigos de descuento en el carrito (`CartDrawer`).
- Desactivar o eliminar el cupón `BRUTO_SOCIO_10` directamente en el panel Admin de Shopify (acción operativa fuera del código).

## 4. Decisiones y Supuestos Aprobados
- **Autenticación manual intacta:** El modal de cuenta ("Selectos" / `NewsletterModal`) sigue existiendo únicamente bajo demanda cuando el usuario hace clic en el ícono de perfil en la barra de navegación, pero sin prometer ni aplicar ningún 10% de descuento.
- **Infraestructura de cupones conservada:** La función `applyCartDiscountCode` en `src/lib/shopify/client.ts` y la mutación GraphQL en `src/lib/shopify/queries.ts` se mantienen disponibles para futuras campañas promocionales, simplemente sin invocación automática.

## 5. Notas para la Etapa de Propuesta
- Revisar si existen tests unitarios que verifiquen el comportamiento del descuento automático, `DiscountButton` o `NewsletterModal` para actualizarlos o limpiarlos en consecuencia.
- Mantener la estética minimalista cálida y editorial en el copy actualizado del modal de registro/login y menú de usuario (sin dejar espacios vacíos rotos al quitar los badges de `10% OFF`).
