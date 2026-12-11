## ADDED Requirements

### Requirement: On-add color selector in CUORO collection
When a collection uses `colorPickerMode="on-add"` (such as CUORO) and the active piece has multiple color options, the system SHALL keep the color swatches hidden initially and reveal them inline only after the user presses the `+` button.

#### Scenario: Initial piece view hides color swatches in CUORO
- **WHEN** the user opens a CUORO piece that has color options
- **THEN** the color swatches are not rendered initially, and the circular `+` button is visible

#### Scenario: Pressing `+` opens the inline color selector
- **WHEN** the user clicks the `+` button on a CUORO piece with color options
- **THEN** the inline color selector opens displaying the available color circles (`role="radiogroup"`), the active color label, a close button (`X`), and a confirmation button to add the selected color to the bag

#### Scenario: Closing the color selector restores initial view
- **WHEN** the color selector is open and the user clicks the close button (`X`) or presses `Escape`
- **THEN** the color selector closes without closing the piece detail stage

#### Scenario: Cosmos collection preserves inline swatches
- **WHEN** the user opens a piece in a collection using the default `colorPickerMode="inline"` (such as Anillo Cosmos)
- **THEN** the color swatches remain immediately visible inline without requiring a click on `+`

### Requirement: Perspective-preserving color preview before adding to bag
When the user selects a color circle inside the CUORO color selector, the system SHALL update the displayed product images to the selected color while preserving the current `perspectiveIndex` (clamped to the new color's available perspectives), without automatically adding the item to the bag.

#### Scenario: Switching color preserves active perspective
- **WHEN** the user is viewing perspective 2 of a CUORO piece, opens the color selector via `+`, and clicks another color circle (e.g. `Verde agreste`)
- **THEN** the stage updates to perspective 2 of `Verde agreste`, keeps the color selector open, and does not add the item to the bag yet

#### Scenario: Confirming adds the selected color variant to the bag
- **WHEN** the user selects `Azul rey` in the open color selector and clicks the confirmation button (`AGREGAR`)
- **THEN** the system adds the `Azul rey` variant to the Shopify cart and displays the standard adding/added feedback

#### Scenario: Navigating to another piece resets color selector state
- **WHEN** the color selector is open and the user navigates vertically to another piece
- **THEN** the color selector closes and the new piece starts on perspective 1 and its first color

### Requirement: CUORO four base colors and fallback resilience
The system SHALL define the four CUORO colors (*Rojo chilli*, *Verde agreste*, *Azul rey*, *Naranjo Hermes*) with curated swatch colors and safe fallback perspectives when color-specific photography is not yet uploaded.

#### Scenario: Fallback CUORO pieces expose all four colors
- **WHEN** CUORO is rendered using fallback data (demo mode or before Shopify color variants are created)
- **THEN** each piece exposes `Rojo chilli`, `Verde agreste`, `Azul rey`, and `Naranjo Hermes` with distinct swatch colors and valid fallback perspectives

#### Scenario: Shopify color variant without dedicated photos falls back safely
- **WHEN** a Shopify product defines `Color` variants where one or more colors do not yet have dedicated photos assigned
- **THEN** selecting that color displays valid fallback product perspectives instead of an empty or broken image

### Requirement: Intuitive Shopify Admin color variant, swatch, and multi-perspective mapping
The system SHALL map Shopify `Color` variants, optional native Shopify color swatches, and multiple perspectives per color into `CollectionColorOption[]` without requiring custom metafields or strict file renaming.

#### Scenario: Native Shopify swatch color takes priority
- **WHEN** a Shopify product option `Color` includes `optionValues[].swatch.color`
- **THEN** the system uses the Shopify-provided hex color for that color circle

#### Scenario: Compound color names resolve to curated or base swatches
- **WHEN** a Shopify product defines compound color names such as `Rojo chilli`, `Verde agreste`, `Azul rey`, `Naranjo Hermes`, or a new compound color like `Verde oliva` without a native swatch
- **THEN** the system resolves the curated hex swatch (or matching base color keyword) instead of falling back to neutral gray

#### Scenario: Contiguous gallery blocks associate multiple perspectives per color
- **WHEN** a merchant uploads product images grouped sequentially by color in Shopify Media and assigns the first image of each block as the corresponding variant's image (without filling Alt Text or renaming files)
- **THEN** the system assigns each contiguous block of untagged images between variant hero images to that color's `perspectives[]` in exact gallery order
