## 1. Desactivar auto-apertura y copy promocional del modal de cuenta

- [x] 1.1 Eliminar la auto-apertura por temporizador (2.5s) y la lectura/escritura de `localStorage("newsletterModalShown")` en `src/components/NewsletterModal.tsx`, manteniendo únicamente la apertura manual cuando `shouldOpen` sea `true`.
- [x] 1.2 Limpiar las referencias a `10% OFF`, descuento automático y tarifas preferenciales en `src/components/NewsletterModal.tsx` (quitar badge `10% OFF` del tab `"Unirme"`, cambiar CTA a `"Crear Cuenta"`, y actualizar el texto y badge de la pantalla de éxito).

## 2. Retirar botón flotante de descuento en la Home

- [x] 2.1 Eliminar `DiscountButton`, el estado `showDiscount` y su `useEffect` de scroll listener en `src/pages/Index.tsx` (junto con imports no usados como `useAuth` si dejan de utilizarse).
- [x] 2.2 Eliminar el archivo `src/components/DiscountButton.tsx`, su exportación en `src/components/index.ts` y el selector `.floating-discount` en `src/index.css`.

## 3. Eliminar aplicación automática del cupón y badges en navegación

- [x] 3.1 Remover el `useEffect` que aplica `BRUTO_SOCIO_10`, la ref `discountedCartId` y la importación de `applyCartDiscountCode` en `src/contexts/ShopifyContext.tsx` (conservando `applyCartDiscountCode` en `src/lib/shopify/client.ts`).
- [x] 3.2 Eliminar los bloques/insignias de `10% OFF` en el dropdown de usuario desktop y en el footer del menú móvil en `src/components/Navigation.tsx`.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run test` y `npm run build` para confirmar que no hay errores de compilación, imports rotos ni tests fallidos.
- [x] 4.2 Verificar mediante búsqueda en `src/` que no quedan referencias residuales a `BRUTO_SOCIO_10`, `10% OFF`, `DiscountButton` ni `newsletterModalShown`.
