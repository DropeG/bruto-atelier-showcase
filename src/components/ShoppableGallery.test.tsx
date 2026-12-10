import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ShoppableGallery from './ShoppableGallery';
import type { ShopifyCollection } from '@/types/shopify';

const { homepageState } = vi.hoisted(() => ({
  homepageState: {
    collections: [] as ShopifyCollection[],
    isLoading: false,
    isDemo: false,
  },
}));

vi.mock('@/hooks/useHomepageProducts', () => ({
  useHomepageCollections: () => homepageState,
}));

vi.mock('@/hooks/useCollectionSnap', () => ({
  useCollectionSnap: () => undefined,
}));

vi.mock('@/contexts/ScrollContext', () => ({
  useScroll: () => ({ saveSectionId: vi.fn() }),
}));

describe('ShoppableGallery — Shopify collection cover image priority', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('prioritizes Shopify collection.image.url with CDN srcSet in Live mode over local fallback', () => {
    homepageState.isDemo = false;
    homepageState.collections = [
      {
        id: 'col-wachi',
        handle: 'wachi',
        title: 'WACHI',
        description: 'En Lenga, a medida.',
        image: null,
      },
      {
        id: 'col-cuoro',
        handle: 'cuoro',
        title: 'CUORO',
        description: 'Nuestra expresión en pelle.',
        image: {
          url: 'https://cdn.shopify.com/s/files/1/0812/files/cuoro-cover-nueva.jpg?v=5',
          altText: 'Nueva portada CUORO',
          width: 2400,
          height: 1800,
        },
      },
    ];

    render(
      <MemoryRouter>
        <ShoppableGallery />
      </MemoryRouter>,
    );

    const cuoroImg = screen.getByAltText('Nueva portada CUORO');
    expect(cuoroImg.getAttribute('src')).toBe(
      'https://cdn.shopify.com/s/files/1/0812/files/cuoro-cover-nueva.jpg?v=5&width=800',
    );
    expect(cuoroImg.getAttribute('srcset')).toContain('width=1200 1200w');

    // WACHI has image: null in Shopify -> falls back cleanly to local hero
    const wachiImg = screen.getByAltText('WACHI');
    expect(wachiImg.getAttribute('src')).toContain('wachi-hero-horizontal');
  });

  it('uses local fallback images in demo mode', () => {
    homepageState.isDemo = true;
    homepageState.collections = [
      {
        id: 'col-cuoro',
        handle: 'cuoro',
        title: 'CUORO',
        description: 'Demo',
        image: {
          url: 'https://cdn.shopify.com/s/files/1/0812/files/should-not-override-demo.jpg',
          altText: 'CUORO Demo',
          width: 1200,
          height: 1200,
        },
      },
    ];

    render(
      <MemoryRouter>
        <ShoppableGallery />
      </MemoryRouter>,
    );

    const cuoroImg = screen.getByAltText('CUORO Demo');
    expect(cuoroImg.getAttribute('src')).toContain('accesorios-tarjetero');
  });
});
