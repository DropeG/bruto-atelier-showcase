import type { ShopifyProduct } from '@/types/shopify';

export interface WachiPiecePerspective {
  src: string;
  alt: string;
  className?: string;
}

export interface WachiSizeOption {
  label: string;
  priceAmount: number;
  priceLabel: string;
  variantId?: string;
}

export interface WachiPiece {
  shopifyHandle: string;
  name: string;
  description: string;
  image: string;
  kind: 'ensemble' | 'table' | 'chair' | 'bench';
  price: string;
  priceAmount: number;
  sizes?: readonly string[];
  sizeOptions?: readonly WachiSizeOption[];
  perspectives: readonly WachiPiecePerspective[];
}

export function formatWachiClp(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CL')}`;
}

export function formatWachiDisplayPrice(
  priceAmount: number,
  sizeOptions?: readonly WachiSizeOption[],
): string {
  if (sizeOptions && sizeOptions.length > 1) {
    const validPrices = sizeOptions
      .map((option) => option.priceAmount)
      .filter((amount) => Number.isFinite(amount) && amount > 0);
    if (validPrices.length > 0) {
      const min = Math.min(...validPrices);
      const max = Math.max(...validPrices);
      if (min !== max) {
        return `Desde ${formatWachiClp(min)}`;
      }
      return formatWachiClp(min);
    }
  }
  return formatWachiClp(priceAmount);
}

function parsePositiveAmount(raw: string | number | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed);
}

function isDefaultVariantTitle(title: string): boolean {
  return title.trim().toLowerCase() === 'default title';
}

/**
 * Hydrates fallback WACHI pieces with live prices and size variants from Shopify
 * while preserving the curated local perspectives, CSS framing classes, and editorial order.
 */
export function mergeWachiShopifyProducts(
  fallbackPieces: readonly WachiPiece[],
  shopifyProducts: readonly ShopifyProduct[],
): WachiPiece[] {
  if (!shopifyProducts.length) {
    return [...fallbackPieces];
  }

  const productByHandle = new Map<string, ShopifyProduct>(
    shopifyProducts.map((product) => [product.handle, product]),
  );

  return fallbackPieces.map((fallback) => {
    const product = productByHandle.get(fallback.shopifyHandle);
    if (!product) return fallback;

    const variantNodes = (product.variants?.edges ?? [])
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node));

    const nonDefaultVariants = variantNodes.filter(
      (variant) => !isDefaultVariantTitle(variant.title || ''),
    );

    if (nonDefaultVariants.length > 0) {
      const sizeOptions: WachiSizeOption[] = [];
      for (const variant of nonDefaultVariants) {
        const amount = parsePositiveAmount(variant.price?.amount);
        if (amount === null) continue;
        const label =
          variant.selectedOptions?.[0]?.value?.trim() ||
          variant.title.trim();
        if (!label) continue;
        sizeOptions.push({
          label,
          priceAmount: amount,
          priceLabel: formatWachiClp(amount),
          variantId: variant.id,
        });
      }

      if (sizeOptions.length > 0) {
        const minAmount = Math.min(...sizeOptions.map((option) => option.priceAmount));
        return {
          ...fallback,
          priceAmount: minAmount,
          price: formatWachiDisplayPrice(minAmount, sizeOptions),
          sizeOptions,
          sizes: sizeOptions.map((option) => option.label),
        };
      }
    }

    const singleAmount =
      parsePositiveAmount(variantNodes[0]?.price?.amount) ??
      parsePositiveAmount(product.priceRange?.minVariantPrice?.amount);

    if (singleAmount !== null) {
      const nextSizeOptions = fallback.sizeOptions?.map((option) => ({
        ...option,
        priceAmount: singleAmount,
        priceLabel: formatWachiClp(singleAmount),
      }));
      return {
        ...fallback,
        priceAmount: singleAmount,
        price: formatWachiDisplayPrice(singleAmount, nextSizeOptions),
        ...(nextSizeOptions ? { sizeOptions: nextSizeOptions } : {}),
      };
    }

    return fallback;
  });
}
