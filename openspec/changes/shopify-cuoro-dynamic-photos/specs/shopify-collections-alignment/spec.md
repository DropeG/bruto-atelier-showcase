## ADDED Requirements

### Requirement: Prioridad de imagen de portada subida en Shopify sobre el respaldo local
En modo Live (`!isDemo`), cada tarjeta de colección en `ShoppableGallery` SHALL priorizar `collection.image.url` proveniente de Shopify Storefront API como imagen de portada, utilizando la imagen local únicamente como respaldo cuando `collection.image?.url` no esté definida o cuando se navegue en `?demoMode=true`.

#### Scenario: Cliente actualiza la imagen de portada de la colección CUORO en Shopify
- **WHEN** la tienda está conectada en vivo y la colección `cuoro` en Shopify tiene una imagen de portada configurada (`collection.image.url`)
- **THEN** la tarjeta de `CUORO` en `ShoppableGallery` renderiza la URL de Shopify (optimizada con `catalogImageProps`) en lugar de `/images/shopify-demo/accesorios-tarjetero.jpeg`

#### Scenario: Colección en Shopify sin imagen de portada configurada
- **WHEN** la tienda está conectada en vivo pero una colección activa (`wachi`, `cuoro` o `cosmos`) tiene `collection.image` en `null`
- **THEN** `ShoppableGallery` utiliza automáticamente la imagen de portada local de respaldo correspondiente para evitar espacios vacíos
