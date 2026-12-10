import { useEffect, useMemo, useState } from 'react';
import { useShopify } from '@/contexts/ShopifyContext';
import * as shopifyClient from '@/lib/shopify/client';
import { mergeWachiShopifyProducts, type WachiPiece } from '@/lib/shopify/wachiPricing';
import type { ShopifyProduct } from '@/types/shopify';

const WACHI_COLLECTION_HANDLE = 'wachi';
const WACHI_SESSION_KEY = 'bruto_shopify_collection_v1_wachi';

let memoryCache: ShopifyProduct[] | null = null;
let validatedInSession = false;
let inflightRequest: Promise<{ products: ShopifyProduct[]; isLive: boolean }> | null = null;

function readCachedWachiProducts(): ShopifyProduct[] | null {
  if (memoryCache && memoryCache.length > 0) return memoryCache;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(WACHI_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCache = parsed as ShopifyProduct[];
      return memoryCache;
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  return null;
}

function writeCachedWachiProducts(products: ShopifyProduct[]): void {
  memoryCache = products.length > 0 ? products : null;
  if (typeof window === 'undefined') return;
  try {
    if (products.length > 0) {
      window.sessionStorage.setItem(WACHI_SESSION_KEY, JSON.stringify(products));
    } else {
      window.sessionStorage.removeItem(WACHI_SESSION_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function fetchWachiCollectionProducts(): Promise<{ products: ShopifyProduct[]; isLive: boolean }> {
  if (inflightRequest) return inflightRequest;
  inflightRequest = shopifyClient
    .getShopifyCollectionByHandle(WACHI_COLLECTION_HANDLE, 24)
    .then((result) => {
      if (result.isLive) {
        validatedInSession = true;
        writeCachedWachiProducts(result.products);
      }
      return { products: result.products, isLive: result.isLive };
    })
    .catch(() => ({ products: [], isLive: false }))
    .finally(() => {
      inflightRequest = null;
    });
  return inflightRequest;
}

export interface UseWachiCollectionResult {
  pieces: readonly WachiPiece[];
  isLive: boolean;
}

/**
 * Loads live WACHI prices and size variants from Shopify (`collection(handle: "wachi")`)
 * using stale-while-revalidate while preserving local fallback pieces for instant render
 * and demo/offline resilience.
 */
export function useWachiCollection(
  fallbackPieces: readonly WachiPiece[],
): UseWachiCollectionResult {
  const { status, isLoading: contextIsLoading } = useShopify();

  const forcedDemo = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demoMode') === 'true';
  }, []);

  const configured = shopifyClient.isShopifyConfigured();
  const developmentFallback = import.meta.env.DEV && !contextIsLoading && !status?.isLive;
  const isDemo = forcedDemo || !configured || developmentFallback;

  const [state, setState] = useState<UseWachiCollectionResult>(() => {
    if (isDemo) {
      return { pieces: fallbackPieces, isLive: false };
    }
    const cached = readCachedWachiProducts();
    if (cached && cached.length > 0) {
      return {
        pieces: mergeWachiShopifyProducts(fallbackPieces, cached),
        isLive: true,
      };
    }
    return { pieces: fallbackPieces, isLive: false };
  });

  useEffect(() => {
    if (isDemo) {
      setState({ pieces: fallbackPieces, isLive: false });
      return;
    }

    const cached = readCachedWachiProducts();
    if (cached && cached.length > 0) {
      setState({
        pieces: mergeWachiShopifyProducts(fallbackPieces, cached),
        isLive: true,
      });
      if (validatedInSession) {
        return;
      }
    }

    let active = true;
    fetchWachiCollectionProducts().then((result) => {
      if (!active) return;
      if (result.isLive && result.products.length > 0) {
        setState({
          pieces: mergeWachiShopifyProducts(fallbackPieces, result.products),
          isLive: true,
        });
      }
    });

    return () => {
      active = false;
    };
  }, [isDemo, fallbackPieces]);

  if (isDemo) {
    return { pieces: fallbackPieces, isLive: false };
  }

  return state;
}
