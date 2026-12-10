## ADDED Requirements

### Requirement: Entrada limpia sin popup automático ni botón flotante de descuento
The system SHALL NOT open the account/newsletter modal automatically upon entering the site and SHALL NOT render any floating `-10%` discount trigger on the Home page.

#### Scenario: Visitante anónimo ingresa a la Home
- **WHEN** un visitante no autenticado carga la página de inicio (`/`) y permanece más de 5 segundos sin interactuar con el ícono de perfil
- **THEN** el modal de cuenta (`NewsletterModal`) permanece cerrado y no se muestra ningún botón flotante `-10%` en la esquina inferior izquierda

#### Scenario: Apertura manual del modal de cuenta desde la navegación
- **WHEN** un visitante no autenticado hace clic en el ícono de perfil en la barra de navegación
- **THEN** el modal de cuenta (`NewsletterModal`) se abre normalmente en el modo solicitado (`login` o `register`)

### Requirement: Interfaz de cuenta libre de referencias al 10% OFF
The system SHALL NOT display `10% OFF`, automatic discount promises, or preferential pricing claims anywhere in the account modal or navigation user menus (desktop and mobile).

#### Scenario: Registro de nueva cuenta en el modal
- **WHEN** un visitante abre el modal de cuenta y selecciona la pestaña de registro
- **THEN** la pestaña muestra `"Unirme"` sin insignia `10% OFF`, el botón de envío muestra `"Crear Cuenta"` sin referencia a descuentos, y la pantalla de éxito confirma la creación de la cuenta sin mencionar descuentos ni tarifas preferenciales

#### Scenario: Visualización del menú de usuario autenticado
- **WHEN** un usuario autenticado abre su menú de perfil en escritorio o el menú lateral en móvil
- **THEN** se muestran su nombre, correo electrónico y la opción `"Cerrar sesión"`, sin ningún bloque o insignia de `10% OFF`

### Requirement: Carrito a precio full sin inyección automática de cupones
The system SHALL NOT automatically apply the `BRUTO_SOCIO_10` discount code (or any other welcome discount code) to a Shopify cart when a user logs in, signs up, or modifies their cart.

#### Scenario: Usuario autenticado agrega un producto al carrito
- **WHEN** un usuario autenticado crea o actualiza un carrito de Shopify agregando un producto
- **THEN** el contexto de Shopify (`ShopifyContext`) no invoca `applyCartDiscountCode` automáticamente y el carrito mantiene los precios íntegros (precio full)
