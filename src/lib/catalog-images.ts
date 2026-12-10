import manifest from '@/data/catalog-images.json';

const SHOPIFY_CDN_WIDTHS = [480, 800, 1200, 1600] as const;

export function isShopifyCdnUrl(source: string): boolean {
  return /^https?:\/\/cdn\.shopify\.com\//i.test(source);
}

export function buildShopifyCdnUrl(source: string, width: number): string {
  try {
    const url = new URL(source);
    url.searchParams.set('width', String(width));
    return url.toString();
  } catch {
    return source;
  }
}

function getShopifyWidths(intrinsicWidth?: number | null): number[] {
  if (typeof intrinsicWidth === 'number' && Number.isFinite(intrinsicWidth) && intrinsicWidth > 0) {
    const capped = SHOPIFY_CDN_WIDTHS.filter((w) => w <= intrinsicWidth);
    if (capped.length === 0) return [Math.round(intrinsicWidth)];
    const maxIntrinsic = Math.round(intrinsicWidth);
    if (maxIntrinsic < SHOPIFY_CDN_WIDTHS[SHOPIFY_CDN_WIDTHS.length - 1] && !capped.includes(maxIntrinsic as (typeof SHOPIFY_CDN_WIDTHS)[number])) {
      return [...capped, maxIntrinsic].sort((a, b) => a - b);
    }
    return [...capped];
  }
  return [...SHOPIFY_CDN_WIDTHS];
}

/** Match the framed gallery's CSS width so preparation and display share one download. */
export function galleryDetailSource(source: string) {
  const entry = manifest[source as keyof typeof manifest];
  if (typeof window === 'undefined') return source;
  const width = window.innerWidth < 768
    ? Math.min(window.innerWidth * .88, 390)
    : Math.min(window.innerWidth * .7, window.innerHeight * .64);
  const target = width * Math.min(window.devicePixelRatio || 1, 3);
  if (entry) {
    return (entry.variants.find(variant => variant.width >= target) || entry.variants.at(-1)!).src;
  }
  if (isShopifyCdnUrl(source)) {
    const chosenWidth = SHOPIFY_CDN_WIDTHS.find((w) => w >= target) ?? SHOPIFY_CDN_WIDTHS[SHOPIFY_CDN_WIDTHS.length - 1];
    return buildShopifyCdnUrl(source, chosenWidth);
  }
  return source;
}

export interface CatalogImageIntrinsicSize {
  width?: number | null;
  height?: number | null;
}

/** Responsive, uncropped copies; Shopify CDN URLs receive native width transforms. */
export function catalogImageProps(source: string, sizes: string, intrinsic?: CatalogImageIntrinsicSize) {
  const entry = manifest[source as keyof typeof manifest];
  if (entry) {
    const fallback = entry.variants.find(variant => variant.width >= 800) || entry.variants.at(-1)!;
    return {
      src: fallback.src,
      srcSet: entry.variants.map(variant => `${variant.src} ${variant.width}w`).join(', '),
      sizes,
      width: entry.width,
      height: entry.height,
    };
  }

  if (isShopifyCdnUrl(source)) {
    const widths = getShopifyWidths(intrinsic?.width);
    const fallbackWidth = widths.find((w) => w >= 800) ?? widths[widths.length - 1];
    return {
      src: buildShopifyCdnUrl(source, fallbackWidth),
      srcSet: widths.map((w) => `${buildShopifyCdnUrl(source, w)} ${w}w`).join(', '),
      sizes,
      ...(typeof intrinsic?.width === 'number' && intrinsic.width > 0 ? { width: intrinsic.width } : {}),
      ...(typeof intrinsic?.height === 'number' && intrinsic.height > 0 ? { height: intrinsic.height } : {}),
    };
  }

  return {
    src: source,
    ...(typeof intrinsic?.width === 'number' && intrinsic.width > 0 ? { width: intrinsic.width } : {}),
    ...(typeof intrinsic?.height === 'number' && intrinsic.height > 0 ? { height: intrinsic.height } : {}),
  };
}
