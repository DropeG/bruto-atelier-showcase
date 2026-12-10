import { useEffect, useMemo, useState } from 'react';
import { useShopify } from '@/contexts/ShopifyContext';
import * as shopifyClient from '@/lib/shopify/client';
import {
  fetchShopifyCollectionProducts,
  isCollectionValidatedInSession,
  mapShopifyProductsToPieces,
  readCachedCollectionProducts,
} from '@/lib/shopify/collectionStore';
import type { CollectionPiece } from '@/components/CollectionShowcase';

const LIVE_FETCH_FALLBACK_TIMEOUT_MS = 2500;

export interface UseShopifyCollectionResult {
  pieces: readonly CollectionPiece[];
  isLoading: boolean;
  isLive: boolean;
}

/**
 * Loads a Shopify collection dynamically by handle using stale-while-revalidate:
 * - Demo mode / unconfigured Shopify -> immediately returns local fallback pieces.
 * - Cached live collection -> renders cached Shopify pieces immediately and revalidates in background.
 * - Cold live visit -> waits up to 2.5s for Shopify before falling back to local pieces to avoid flashing stale local photos.
 */
export function useShopifyCollection(
  handle: string,
  fallbackPieces: readonly CollectionPiece[],
): UseShopifyCollectionResult {
  const { status, isLoading: contextIsLoading } = useShopify();

  const forcedDemo = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demoMode') === 'true';
  }, []);

  const configured = shopifyClient.isShopifyConfigured();
  const developmentFallback = import.meta.env.DEV && !contextIsLoading && !status?.isLive;
  const isDemo = forcedDemo || !configured || developmentFallback;

  const [state, setState] = useState<{
    pieces: readonly CollectionPiece[];
    isLoading: boolean;
    isLive: boolean;
  }>(() => {
    if (isDemo) {
      return { pieces: fallbackPieces, isLoading: false, isLive: false };
    }
    const cached = readCachedCollectionProducts(handle);
    if (cached) {
      const mapped = mapShopifyProductsToPieces(cached, fallbackPieces);
      if (mapped.length > 0) {
        return { pieces: mapped, isLoading: false, isLive: true };
      }
    }
    return { pieces: [], isLoading: true, isLive: false };
  });

  useEffect(() => {
    if (isDemo) {
      setState({ pieces: fallbackPieces, isLoading: false, isLive: false });
      return;
    }

    const cached = readCachedCollectionProducts(handle);
    const cachedMapped = cached ? mapShopifyProductsToPieces(cached, fallbackPieces) : [];
    const hasCachedPieces = cachedMapped.length > 0;

    if (hasCachedPieces && isCollectionValidatedInSession(handle)) {
      setState({ pieces: cachedMapped, isLoading: false, isLive: true });
      return;
    }

    if (hasCachedPieces) {
      setState({ pieces: cachedMapped, isLoading: false, isLive: true });
    } else {
      setState({ pieces: [], isLoading: true, isLive: false });
    }

    let active = true;
    let settled = false;

    const timeoutId = hasCachedPieces
      ? null
      : window.setTimeout(() => {
          if (!active || settled) return;
          setState({ pieces: fallbackPieces, isLoading: false, isLive: false });
        }, LIVE_FETCH_FALLBACK_TIMEOUT_MS);

    fetchShopifyCollectionProducts(handle).then((result) => {
      if (!active) return;
      settled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);

      if (result.isLive) {
        const mapped = mapShopifyProductsToPieces(result.products, fallbackPieces);
        if (mapped.length > 0) {
          setState({ pieces: mapped, isLoading: false, isLive: true });
          return;
        }
      }

      if (!hasCachedPieces) {
        setState({ pieces: fallbackPieces, isLoading: false, isLive: false });
      } else if (result.isLive && result.products.length === 0) {
        setState({ pieces: fallbackPieces, isLoading: false, isLive: false });
      }
    });

    return () => {
      active = false;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [handle, isDemo, fallbackPieces]);

  if (isDemo) {
    return { pieces: fallbackPieces, isLoading: false, isLive: false };
  }

  return state;
}
