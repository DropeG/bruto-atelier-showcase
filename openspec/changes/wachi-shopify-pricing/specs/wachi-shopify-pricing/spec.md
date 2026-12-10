## ADDED Requirements

### Requirement: WACHI prices and size variants are sourced live from Shopify
The system SHALL load WACHI product prices and size variants dynamically from the Shopify Storefront API collection `wachi` (`set-wachi`, `mesa-wachi`, `silla-wachi`, `banqueta-wachi`) and fall back to updated local pricing when Shopify is unavailable or demo mode is active.

#### Scenario: Live Shopify prices override local fallback prices
- **WHEN** the user opens `/coleccion/wachi` while Shopify is configured and reachable
- **THEN** each WACHI piece (`Set`, `Mesa`, `Silla`, `Banqueta`) displays prices and size variants hydrated from its matching Shopify product handle in the `wachi` collection
- **AND** if a merchant updates any variant price in Shopify Admin, the storefront reflects the updated price without requiring a code deployment

#### Scenario: Demo mode or unreachable Shopify uses updated fallback prices
- **WHEN** `/coleccion/wachi` is loaded with `?demoMode=true` or when the Shopify Storefront API is unreachable
- **THEN** the system renders the updated local fallback prices (`Set`: `$3.490.000`, `Mesa`: `$2.190.000` / `$2.390.000` / `$2.690.000`, `Banqueta`: `$590.000` / `$640.000` / `$690.000`, `Silla`: `$270.000`)

### Requirement: Multi-variant WACHI pieces display starting price and per-size prices
The system SHALL display a `"Desde $..."` starting price calculated from the lowest variant price whenever a WACHI piece has multiple variants with different prices, and SHALL display each variant's exact price inside the size picker.

#### Scenario: Viewing a piece with multiple size prices before selecting a size
- **WHEN** the user opens the detail stage for `Mesa` or `Banqueta`
- **THEN** the primary price display shows `"Desde $2.190.000"` for `Mesa` and `"Desde $590.000"` for `Banqueta` (derived dynamically from the minimum variant price)

#### Scenario: Opening the size picker shows exact price per measure
- **WHEN** the user clicks `"ELEGIR MEDIDAS Y SOLICITAR"` on `Mesa` or `Banqueta`
- **THEN** each size option button displays both the measure label and its exact CLP price from Shopify (e.g., `130 X 45 X 45` with `$590.000`, `150 X 45 X 45` with `$640.000`, `160 X 45 X 45` with `$690.000`)

#### Scenario: Viewing a single-price piece
- **WHEN** the user opens the detail stage for `Silla` or `Set`
- **THEN** the primary price display shows the exact price (`$270.000` for `Silla`, `$3.490.000` for `Set`) without a `"Desde"` prefix

### Requirement: Selected variant price propagates to request summary and Shopify Draft Order
The system SHALL persist the exact unit price of the selected size variant on each request line item and transmit that exact `priceAmount` to `/api/wachi-draft-order`.

#### Scenario: Adding a specific size variant to the request summary
- **WHEN** the user selects `Mesa` with measure `Largo entre 190-220 cm Ancho entre 80-120 cm` (`$2.690.000`)
- **THEN** `WachiRequestDrawer` displays `$2.690.000` as the line item price, subtotal, and total (multiplied by quantity)
- **AND** submitting the request sends `priceAmount: 2690000` and `selectedSize: "Largo entre 190-220 cm Ancho entre 80-120 cm"` to `/api/wachi-draft-order`

#### Scenario: Multiple sizes of the same piece coexist with independent prices
- **WHEN** the user has two different sizes of `Banqueta` (e.g. `130 X 45 X 45` at `$590.000` and `160 X 45 X 45` at `$690.000`) in the same request
- **THEN** each line item calculates its own line total using its respective variant price and the request subtotal equals the sum of both (`$1.280.000`)

### Requirement: Shopify Admin catalog contains updated WACHI variants and list prices
The Shopify `wachi` collection products SHALL be updated with the official CLP list prices and size variants so the storefront and merchant admin start in sync.

#### Scenario: Storefront API returns updated WACHI catalog
- **WHEN** querying `collection(handle: "wachi")` via Shopify Storefront API
- **THEN** `mesa-wachi` returns 3 variants (`$2.190.000`, `$2.390.000`, `$2.690.000`), `banqueta-wachi` returns 3 variants (`$590.000`, `$640.000`, `$690.000`), `silla-wachi` returns `$270.000`, and `set-wachi` returns `$3.490.000`
