import type { ShopifyProduct } from '@/types/shopify';
import {
  extractUniqueProductImages,
  formatShopifyDescription,
} from '@/lib/shopify/collectionStore';

export interface WachiPiecePerspective {
  src: string;
  alt: string;
  width?: number;
  height?: number;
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
  width?: number;
  height?: number;
  kind: string;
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
 * Maps live Shopify products from `collection(handle: "wachi")` into WachiPiece items,
 * preserving the merchant's exact product order, media gallery order, titles, multi-line
 * descriptions, prices, and size variants while retaining fallback framing classes and
 * resilient local fallback for pieces without images yet.
 */
export function mergeWachiShopifyProducts(
  fallbackPieces: readonly WachiPiece[],
  shopifyProducts: readonly ShopifyProduct[],
): WachiPiece[] {
  if (!shopifyProducts.length) {
    return [...fallbackPieces];
  }

  const fallbackByHandle = new Map<string, WachiPiece>(
    fallbackPieces.map((piece) => [piece.shopifyHandle, piece]),
  );

  const mapped: WachiPiece[] = [];

  for (const product of shopifyProducts) {
    const fallback = fallbackByHandle.get(product.handle);
    const shopifyImages = extractUniqueProductImages(product);

    if (shopifyImages.length === 0 && !fallback) {
      continue;
    }

    const name = product.title?.trim() || fallback?.name || product.handle;
    const description = formatShopifyDescription(product, fallback?.description);

    const perspectives: WachiPiecePerspective[] =
      shopifyImages.length > 0
        ? shopifyImages.map((img, idx) => ({
            src: img.url,
            alt: img.altText?.trim() || `${name} — Perspectiva ${idx + 1}`,
            width: img.width ?? fallback?.width ?? 1200,
            height: img.height ?? fallback?.height ?? 1200,
            className: fallback?.perspectives[idx]?.className ?? fallback?.perspectives[0]?.className,
          }))
        : [...fallback!.perspectives];

    const cover = perspectives[0];
    const basePiece: WachiPiece = {
      shopifyHandle: product.handle,
      name,
      description,
      image: cover.src,
      width: cover.width,
      height: cover.height,
      kind: fallback?.kind ?? product.handle,
      priceAmount: fallback?.priceAmount ?? 0,
      price: fallback?.price ?? '',
      ...(fallback?.sizes ? { sizes: fallback.sizes } : {}),
      ...(fallback?.sizeOptions ? { sizeOptions: fallback.sizeOptions } : {}),
      perspectives,
    };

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
        mapped.push({
          ...basePiece,
          priceAmount: minAmount,
          price: formatWachiDisplayPrice(minAmount, sizeOptions),
          sizeOptions,
          sizes: sizeOptions.map((option) => option.label),
        });
        continue;
      }
    }

    const singleAmount =
      parsePositiveAmount(variantNodes[0]?.price?.amount) ??
      parsePositiveAmount(product.priceRange?.minVariantPrice?.amount);

    if (singleAmount !== null) {
      const nextSizeOptions = basePiece.sizeOptions?.map((option) => ({
        ...option,
        priceAmount: singleAmount,
        priceLabel: formatWachiClp(singleAmount),
      }));
      mapped.push({
        ...basePiece,
        priceAmount: singleAmount,
        price: formatWachiDisplayPrice(singleAmount, nextSizeOptions),
        ...(nextSizeOptions ? { sizeOptions: nextSizeOptions } : {}),
      });
      continue;
    }

    mapped.push(basePiece);
  }

  return mapped.length > 0 ? mapped : [...fallbackPieces];
}
