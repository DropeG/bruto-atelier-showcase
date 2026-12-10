import * as shopifyClient from '@/lib/shopify/client';
import type { ShopifyImage, ShopifyProduct } from '@/types/shopify';
import type {
  CollectionColorOption,
  CollectionPerspective,
  CollectionPiece,
} from '@/components/CollectionShowcase';

const SESSION_KEY_PREFIX = 'bruto_shopify_collection_v1_';

const memoryCache = new Map<string, ShopifyProduct[]>();
const validatedHandles = new Set<string>();
const inflightRequests = new Map<string, Promise<{ products: ShopifyProduct[]; isLive: boolean }>>();

function sessionKey(handle: string): string {
  return `${SESSION_KEY_PREFIX}${handle}`;
}

export function readCachedCollectionProducts(handle: string): ShopifyProduct[] | null {
  const inMemory = memoryCache.get(handle);
  if (inMemory && inMemory.length > 0) return inMemory;

  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(sessionKey(handle));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCache.set(handle, parsed as ShopifyProduct[]);
      return parsed as ShopifyProduct[];
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  return null;
}

function writeCachedCollectionProducts(handle: string, products: ShopifyProduct[]): void {
  if (products.length > 0) {
    memoryCache.set(handle, products);
  } else {
    memoryCache.delete(handle);
  }

  if (typeof window === 'undefined') return;
  try {
    if (products.length > 0) {
      window.sessionStorage.setItem(sessionKey(handle), JSON.stringify(products));
    } else {
      window.sessionStorage.removeItem(sessionKey(handle));
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function isCollectionValidatedInSession(handle: string): boolean {
  return validatedHandles.has(handle);
}

/**
 * Fetches products for a Shopify collection by handle with in-flight deduplication
 * and sessionStorage persistence for fast subsequent navigations.
 */
export async function fetchShopifyCollectionProducts(
  handle: string,
  first = 24,
): Promise<{ products: ShopifyProduct[]; isLive: boolean }> {
  const existing = inflightRequests.get(handle);
  if (existing) return existing;

  const request = shopifyClient
    .getShopifyCollectionByHandle(handle, first)
    .then((result) => {
      if (result.isLive) {
        validatedHandles.add(handle);
        writeCachedCollectionProducts(handle, result.products);
      }
      return { products: result.products, isLive: result.isLive };
    })
    .catch(() => ({ products: [], isLive: false }))
    .finally(() => {
      inflightRequests.delete(handle);
    });

  inflightRequests.set(handle, request);
  return request;
}

function formatClpAmount(amount?: string, fallback?: string): string {
  if (!amount) return fallback ?? '';
  const num = Number(amount);
  if (Number.isNaN(num)) return fallback ?? '';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatShopifyDescription(product: ShopifyProduct, fallback?: string): string {
  const html = product.descriptionHtml?.trim();
  if (html) {
    const normalized = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/(?:&#39;|&apos;)/gi, "'")
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n');

    if (normalized) return normalized;
  }

  return product.description?.trim() || fallback || '';
}

export function extractUniqueProductImages(product: ShopifyProduct): ShopifyImage[] {
  const seen = new Set<string>();
  const images: ShopifyImage[] = [];

  for (const edge of product.images?.edges ?? []) {
    const node = edge?.node;
    if (node?.url && !seen.has(node.url)) {
      seen.add(node.url);
      images.push(node);
    }
  }

  if (images.length === 0 && product.featuredImage?.url) {
    images.push(product.featuredImage);
  }

  return images;
}

const COLOR_SWATCH_MAP: Record<string, string> = {
  blanco: '#ffffff',
  blanca: '#ffffff',
  white: '#ffffff',
  negro: '#171715',
  negra: '#171715',
  black: '#171715',
  plata: '#d4d4d0',
  silver: '#d4d4d0',
  oro: '#c9a96e',
  dorado: '#c9a96e',
  gold: '#c9a96e',
  verde: '#1f5e3b',
  green: '#1f5e3b',
  azul: '#1d4d8f',
  blue: '#1d4d8f',
  cafe: '#7a5230',
  conac: '#b87643',
  cognac: '#b87643',
  rojo: '#8f2424',
  red: '#8f2424',
  gris: '#8c8a85',
  gray: '#8c8a85',
  beige: '#d8cfc0',
  arena: '#d8cfc0',
};

function normalizeToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function colorTokenStem(label: string): string {
  const normalized = normalizeToken(label);
  if (normalized.length >= 4 && (normalized.endsWith('o') || normalized.endsWith('a'))) {
    return normalized.slice(0, -1);
  }
  return normalized;
}

function imageMatchesColorStem(img: ShopifyImage, stem: string): boolean {
  if (!stem || stem.length < 3) return false;
  const altNorm = normalizeToken(img.altText ?? '');
  const pathNorm = normalizeToken(img.url.split('?')[0].split('/').pop() ?? '');
  // Avoid matching generic "-fondo-blanco" filename suffixes as color "blanco"
  const cleanedPath = pathNorm.replace(/fondo[-_]?blanco/g, '');
  const pattern = new RegExp(`(?:^|[^a-z])${stem}[oa]?(?:[^a-z]|$)`, 'i');
  return pattern.test(altNorm) || pattern.test(cleanedPath);
}

function resolveColorSwatch(label: string, fallbackColor?: CollectionColorOption): string {
  if (fallbackColor?.swatch) return fallbackColor.swatch;
  const norm = normalizeToken(label);
  return COLOR_SWATCH_MAP[norm] ?? '#d8d5cf';
}

function buildColorOptions(
  product: ShopifyProduct,
  shopifyImages: readonly ShopifyImage[],
  title: string,
  fallback?: CollectionPiece,
): CollectionColorOption[] | undefined {
  const variants = (product.variants?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => Boolean(node));

  const colorEntries: Array<{
    label: string;
    variantTitle: string;
    imageUrl?: string;
  }> = [];
  const seenLabels = new Set<string>();

  for (const variant of variants) {
    const colorOption = variant.selectedOptions?.find((opt) => {
      const name = normalizeToken(opt.name);
      return name === 'color' || name === 'colour';
    });
    if (!colorOption?.value?.trim()) continue;
    const label = colorOption.value.trim();
    const key = normalizeToken(label);
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    colorEntries.push({
      label,
      variantTitle: variant.title?.trim() || label,
      imageUrl: variant.image?.url,
    });
  }

  if (colorEntries.length <= 1) {
    return undefined;
  }

  const imageByUrl = new Map(shopifyImages.map((img) => [img.url, img]));
  const allVariantImageUrls = new Set(
    colorEntries.map((entry) => entry.imageUrl).filter((url): url is string => Boolean(url)),
  );
  const allStems = colorEntries.map((entry) => colorTokenStem(entry.label));
  const perspectiveClassName = fallback?.perspectives[0]?.className;

  const toPerspective = (img: ShopifyImage, idx: number, colorLabel: string): CollectionPerspective => ({
    src: img.url,
    alt: img.altText?.trim() || `${title} (${colorLabel}) — Perspectiva ${idx + 1}`,
    width: img.width ?? fallback?.width ?? 1200,
    height: img.height ?? fallback?.height ?? 1200,
    className: perspectiveClassName,
  });

  return colorEntries.map((entry, entryIdx) => {
    const entryNorm = normalizeToken(entry.label);
    const stem = allStems[entryIdx];
    const otherStems = allStems.filter((_, idx) => idx !== entryIdx);
    const fallbackColor = fallback?.colors?.find(
      (fc) =>
        normalizeToken(fc.label) === entryNorm ||
        normalizeToken(fc.variantTitle ?? '') === entryNorm ||
        normalizeToken(fc.id) === entryNorm,
    );

    const matchedImages: ShopifyImage[] = [];
    const seenUrls = new Set<string>();

    if (entry.imageUrl) {
      const heroImg = imageByUrl.get(entry.imageUrl) ?? {
        id: `variant-${entryNorm}`,
        url: entry.imageUrl,
        altText: `${title} — ${entry.label}`,
        width: fallback?.width ?? 1200,
        height: fallback?.height ?? 1200,
      };
      matchedImages.push(heroImg);
      seenUrls.add(heroImg.url);
    }

    for (const img of shopifyImages) {
      if (seenUrls.has(img.url)) continue;
      // Skip images explicitly bound as another variant's hero image
      if (allVariantImageUrls.has(img.url) && img.url !== entry.imageUrl) continue;

      const matchesSelf = imageMatchesColorStem(img, stem);
      const matchesOther = otherStems.some((otherStem) => imageMatchesColorStem(img, otherStem));

      if (matchesSelf && !matchesOther) {
        matchedImages.push(img);
        seenUrls.add(img.url);
      } else if (entryIdx === 0 && !matchesOther) {
        // Assign neutral/untagged perspectives to the primary color so no uploaded photo is dropped
        matchedImages.push(img);
        seenUrls.add(img.url);
      }
    }

    const perspectives =
      matchedImages.length > 0
        ? matchedImages.map((img, idx) => toPerspective(img, idx, entry.label))
        : (fallbackColor?.perspectives ??
          shopifyImages.map((img, idx) => toPerspective(img, idx, entry.label)));

    return {
      id: entryNorm.replace(/\s+/g, '-'),
      label: entry.label,
      swatch: resolveColorSwatch(entry.label, fallbackColor),
      variantTitle: entry.variantTitle,
      ...(fallbackColor?.specs ? { specs: fallbackColor.specs } : {}),
      perspectives,
    };
  });
}

/**
 * Maps live Shopify products from a collection into CollectionPiece items,
 * preserving the merchant's exact product order and media gallery order.
 *
 * - 1st image in Shopify Media -> grid cover image
 * - All images in Shopify Media in order -> detail stage perspectives
 * - If a product has multiple `Color` variants -> builds `colors[]` with per-color perspectives
 * - If a product matches a local fallback handle but has no images yet -> uses local fallback images
 * - If a brand-new product has no images yet -> omitted until at least 1 photo is uploaded
 */
export function mapShopifyProductsToPieces(
  products: readonly ShopifyProduct[],
  fallbackPieces: readonly CollectionPiece[] = [],
): CollectionPiece[] {
  const fallbackByHandle = new Map<string, CollectionPiece>(
    fallbackPieces.map((piece) => [piece.id, piece]),
  );

  const mapped: CollectionPiece[] = [];

  for (const product of products) {
    const fallback = fallbackByHandle.get(product.handle);
    const shopifyImages = extractUniqueProductImages(product);
    const title = product.title?.trim() || fallback?.name || product.handle;
    const description = formatShopifyDescription(product, fallback?.description);
    const price = formatClpAmount(product.priceRange?.minVariantPrice?.amount, fallback?.price);
    const colors = buildColorOptions(product, shopifyImages, title, fallback);

    const sharedMeta = {
      ...(fallback?.specs ? { specs: fallback.specs } : {}),
      ...(fallback?.pricePrefix ? { pricePrefix: fallback.pricePrefix } : {}),
      ...(fallback?.priceNote ? { priceNote: fallback.priceNote } : {}),
      ...(colors ? { colors } : {}),
    };

    if (shopifyImages.length > 0) {
      const perspectives: CollectionPerspective[] = shopifyImages.map((img, idx) => ({
        src: img.url,
        alt: img.altText?.trim() || `${title} — Perspectiva ${idx + 1}`,
        width: img.width ?? fallback?.width ?? 1200,
        height: img.height ?? fallback?.height ?? 1200,
        className: fallback?.perspectives[0]?.className,
      }));

      const coverPerspective = colors?.[0]?.perspectives[0] ?? perspectives[0];

      mapped.push({
        id: product.handle,
        name: title,
        description,
        image: coverPerspective.src,
        width: coverPerspective.width,
        height: coverPerspective.height,
        price,
        perspectives,
        ...sharedMeta,
        shopifyProduct: product,
      });
      continue;
    }

    if (fallback) {
      mapped.push({
        ...fallback,
        name: title,
        description,
        price,
        ...(colors ? { colors } : {}),
        shopifyProduct: product,
      });
    }
  }

  return mapped;
}

export function resetCollectionStoreForTests(): void {
  memoryCache.clear();
  validatedHandles.clear();
  inflightRequests.clear();
  if (typeof window !== 'undefined') {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const key = window.sessionStorage.key(i);
        if (key?.startsWith(SESSION_KEY_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => window.sessionStorage.removeItem(key));
    } catch {
      // Ignore storage access errors in tests.
    }
  }
}
