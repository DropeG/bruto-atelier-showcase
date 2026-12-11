## 1. Shopify Storefront API & Dynamic Color Mapping

- [x] 1.1 Update `ShopifyProductOption` in `src/types/shopify.ts` and `PRODUCT_FIELDS` in `src/lib/shopify/queries.ts` to optionally request `optionValues { id name swatch { color } }` alongside `values`.
- [x] 1.2 Extend `COLOR_SWATCH_MAP` and `resolveColorSwatch` in `src/lib/shopify/collectionStore.ts` with curated swatches for *Rojo chilli* (`#B22222`), *Verde agreste* (`#2F5233`), *Azul rey* (`#1B3B8C`), and *Naranjo Hermes* (`#D9621B`), native Shopify swatch priority, and base-keyword fallback for future compound colors.
- [x] 1.3 Enhance `buildColorOptions` in `src/lib/shopify/collectionStore.ts` with multi-word color token matching and contiguous gallery block grouping by variant hero image (with safe fallback perspectives when a color has no dedicated photos yet).

## 2. CUORO Fallback Data & On-Add Color Selector UI

- [x] 2.1 Add the four CUORO base colors (*Rojo chilli*, *Verde agreste*, *Azul rey*, *Naranjo Hermes*) with fallback perspectives to `FALLBACK_CUORO_PIECES` and pass `colorPickerMode="on-add"` in `src/pages/AccessoriesCollection.tsx`.
- [x] 2.2 Implement `colorPickerMode?: 'inline' | 'on-add'` (default `'inline'`) in `src/components/CollectionShowcase.tsx`: hide swatches initially in `'on-add'` mode, open inline color picker on `+` click with active color label + `X` close button, preserve `perspectiveIndex` on swatch click without adding to bag, and render the confirmation button (`AGREGAR`) wired to `handleAddToCart()`.
- [x] 2.3 Handle keyboard `Escape` (closes color picker first before closing the piece), piece change reset, and close reset cleanly in `src/components/CollectionShowcase.tsx`.
- [x] 2.4 Add minimal editorial CSS styles for the inline `'on-add'` color picker panel, active color label, and confirmation button in `src/styles/wachi-collection.css` / `src/styles/accessories-collection.css`.

## 3. Verification & Shopify Admin Guide

- [x] 3.1 Add unit tests in `src/hooks/useShopifyCollection.test.tsx` covering native Shopify swatches, compound CUORO color swatch resolution, contiguous gallery block grouping across 4 colors, and fallback perspectives when photos are missing.
- [x] 3.2 Add component tests verifying CUORO `on-add` flow (`+` opens color picker → clicking color changes perspective-aligned image without adding to cart → clicking `AGREGAR` adds the selected color variant to cart → `Escape` / `X` closes picker) and confirming Cosmos keeps `inline` swatches.
- [x] 3.3 Run full test suite (`npm test`) and production build (`npm run build`) to confirm zero regressions.
- [x] 3.4 Provide a clear step-by-step Shopify Admin guide in Spanish for the developer and client to upload color variants and grouped perspectives.
