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
  // Curated CUORO palette
  'rojo chilli': '#B22222',
  'rojo chili': '#B22222',
  'verde agreste': '#2F5233',
  'azul rey': '#1B3B8C',
  'naranjo hermes': '#D9621B',
  'naranja hermes': '#D9621B',
  // Base colors & common future tones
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
  verde: '#2F5233',
  green: '#2F5233',
  azul: '#1B3B8C',
  blue: '#1B3B8C',
  naranjo: '#D9621B',
  naranja: '#D9621B',
  orange: '#D9621B',
  cafe: '#7a5230',
  marron: '#6B4423',
  camel: '#C19A6B',
  conac: '#b87643',
  cognac: '#b87643',
  terracota: '#B85D3B',
  rojo: '#B22222',
  red: '#B22222',
  burdeo: '#6E1F2A',
  gris: '#8c8a85',
  gray: '#8c8a85',
  beige: '#d8cfc0',
  arena: '#d8cfc0',
  crema: '#EFECE6',
  oliva: '#556B2F',
  celeste: '#6CA6CD',
  mostaza: '#C89B2B',
  rosa: '#D4A5A5',
};

function normalizeToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function colorWordStem(word: string): string {
  const normalized = normalizeToken(word);
  if (normalized.length >= 4 && (normalized.endsWith('o') || normalized.endsWith('a'))) {
    return normalized.slice(0, -1);
  }
  return normalized;
}

function extractColorWords(label: string): string[] {
  return normalizeToken(label)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3);
}

function imageMatchesColorTokens(
  img: ShopifyImage,
  fullPhraseWords: readonly string[],
  distinctiveStems: readonly string[],
): boolean {
  const altNorm = normalizeToken(img.altText ?? '');
  const pathNorm = normalizeToken(img.url.split('?')[0].split('/').pop() ?? '');
  // Avoid matching generic "-fondo-blanco" filename suffixes as color "blanco"
  const cleanedPath = pathNorm.replace(/fondo[-_]?blanco/g, '');

  if (fullPhraseWords.length >= 2) {
    const phrasePattern = new RegExp(
      `(?:^|[^a-z0-9])${fullPhraseWords.map(escapeRegExp).join('[-_\\s]+')}(?:[^a-z0-9]|$)`,
      'i',
    );
    if (phrasePattern.test(altNorm) || phrasePattern.test(cleanedPath)) {
      return true;
    }
  }

  for (const stem of distinctiveStems) {
    if (!stem || stem.length < 3) continue;
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(stem)}[oa]?(?:[^a-z0-9]|$)`, 'i');
    if (pattern.test(altNorm) || pattern.test(cleanedPath)) {
      return true;
    }
  }

  return false;
}

function extractShopifySwatchMap(product: ShopifyProduct): Map<string, string> {
  const swatches = new Map<string, string>();
  for (const option of product.options ?? []) {
    const optionName = normalizeToken(option.name);
    if (optionName !== 'color' && optionName !== 'colour') continue;
    for (const optionValue of option.optionValues ?? []) {
      const hex = optionValue.swatch?.color?.trim();
      if (optionValue.name && hex && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) {
        swatches.set(normalizeToken(optionValue.name), hex);
      }
    }
  }
  return swatches;
}

function resolveColorSwatch(
  label: string,
  shopifySwatch?: string,
  fallbackColor?: CollectionColorOption,
): string {
  if (shopifySwatch) return shopifySwatch;
  const norm = normalizeToken(label);
  if (COLOR_SWATCH_MAP[norm]) return COLOR_SWATCH_MAP[norm];
  if (fallbackColor?.swatch) return fallbackColor.swatch;

  // Base-keyword fallback for future compound colors (e.g., "Verde oliva", "Azul petróleo")
  for (const word of extractColorWords(label)) {
    if (COLOR_SWATCH_MAP[word]) return COLOR_SWATCH_MAP[word];
  }

  return '#d8d5cf';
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

  const shopifySwatches = extractShopifySwatchMap(product);
  const imageByUrl = new Map(shopifyImages.map((img) => [img.url, img]));
  const imageIndexByUrl = new Map(shopifyImages.map((img, idx) => [img.url, idx]));
  const allVariantImageUrls = new Set(
    colorEntries.map((entry) => entry.imageUrl).filter((url): url is string => Boolean(url)),
  );

  // Precompute word tokens and distinctive stems (words not shared by other colors)
  const entryWords = colorEntries.map((entry) => extractColorWords(entry.label));
  const entryStems = entryWords.map((words) => words.map(colorWordStem));
  const stemFrequency = new Map<string, number>();
  for (const stems of entryStems) {
    for (const stem of new Set(stems)) {
      stemFrequency.set(stem, (stemFrequency.get(stem) ?? 0) + 1);
    }
  }
  const distinctiveStemsByEntry = entryStems.map((stems) =>
    stems.filter((stem) => (stemFrequency.get(stem) ?? 0) === 1),
  );

  // Detect contiguous gallery blocks when variant hero images are spaced apart in Shopify Media
  const heroPositions = colorEntries
    .map((entry, entryIdx) => ({
      entryIdx,
      imgIdx: entry.imageUrl ? imageIndexByUrl.get(entry.imageUrl) : undefined,
    }))
    .filter((item): item is { entryIdx: number; imgIdx: number } => item.imgIdx !== undefined)
    .sort((a, b) => a.imgIdx - b.imgIdx);

  const hasSpacedHeroBlocks =
    heroPositions.length >= 2 &&
    heroPositions.some(
      (hero, idx) => idx + 1 < heroPositions.length && heroPositions[idx + 1].imgIdx - hero.imgIdx > 1,
    );

  const resolveBlockOwnerForImageIndex = (imgIdx: number): number | null => {
    if (!hasSpacedHeroBlocks) return null;
    let owner: number | null = null;
    for (const hero of heroPositions) {
      if (hero.imgIdx <= imgIdx) {
        owner = hero.entryIdx;
      } else {
        break;
      }
    }
    return owner;
  };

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

    for (let imgIdx = 0; imgIdx < shopifyImages.length; imgIdx += 1) {
      const img = shopifyImages[imgIdx];
      if (seenUrls.has(img.url)) continue;
      // Skip images explicitly bound as another variant's hero image
      if (allVariantImageUrls.has(img.url) && img.url !== entry.imageUrl) continue;

      const matchesSelf = imageMatchesColorTokens(
        img,
        entryWords[entryIdx],
        distinctiveStemsByEntry[entryIdx],
      );
      const matchesOther = colorEntries.some(
        (_, otherIdx) =>
          otherIdx !== entryIdx &&
          imageMatchesColorTokens(img, entryWords[otherIdx], distinctiveStemsByEntry[otherIdx]),
      );

      if (matchesSelf && !matchesOther) {
        matchedImages.push(img);
        seenUrls.add(img.url);
      } else if (!matchesOther) {
        const blockOwner = resolveBlockOwnerForImageIndex(imgIdx);
        if (blockOwner === entryIdx) {
          matchedImages.push(img);
          seenUrls.add(img.url);
        } else if (blockOwner === null && entryIdx === 0) {
          // Assign neutral/untagged perspectives to the primary color when heroes are not block-spaced
          matchedImages.push(img);
          seenUrls.add(img.url);
        }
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
      swatch: resolveColorSwatch(entry.label, shopifySwatches.get(entryNorm), fallbackColor),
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
