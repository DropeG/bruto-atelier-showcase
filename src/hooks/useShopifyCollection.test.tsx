import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AccessoriesCollection, { FALLBACK_CUORO_PIECES } from '@/pages/AccessoriesCollection';
import { FALLBACK_COSMOS_PIECES } from '@/pages/CosmosCollection';
import {
  formatShopifyDescription,
  mapShopifyProductsToPieces,
  resetCollectionStoreForTests,
} from '@/lib/shopify/collectionStore';
import * as shopifyClient from '@/lib/shopify/client';
import type { ShopifyProduct } from '@/types/shopify';

const { addToCartMock, shopifyContextState } = vi.hoisted(() => ({
  addToCartMock: vi.fn().mockResolvedValue({ ok: true, data: { totalQuantity: 1 } }),
  shopifyContextState: {
    status: { isConnected: true, isLive: true, domain: 'bruto-atelier.myshopify.com', apiVersion: '2024-07', error: null },
    isLoading: false,
    products: [] as ShopifyProduct[],
  },
}));

vi.mock('@/contexts/ShopifyContext', () => ({
  useShopify: () => ({
    status: shopifyContextState.status,
    isLoading: shopifyContextState.isLoading,
    cart: { totalQuantity: 0 },
    isCartOpen: false,
    openCart: vi.fn(),
    products: shopifyContextState.products,
    addToCart: addToCartMock,
    isCartLoading: false,
  }),
}));

function makeShopifyProduct(overrides: Partial<ShopifyProduct> & { handle: string; title: string }): ShopifyProduct {
  return {
    id: `gid://shopify/Product/${overrides.handle}`,
    handle: overrides.handle,
    title: overrides.title,
    description: overrides.description ?? `Descripción de ${overrides.title}`,
    availableForSale: true,
    tags: ['Cuoro'],
    vendor: 'Bruto Atelier',
    productType: 'Accesorios',
    priceRange: overrides.priceRange ?? {
      minVariantPrice: { amount: '95000', currencyCode: 'CLP' },
      maxVariantPrice: { amount: '95000', currencyCode: 'CLP' },
    },
    featuredImage: overrides.featuredImage ?? null,
    images: overrides.images ?? { edges: [] },
    options: [{ id: 'opt-1', name: 'Title', values: ['Default Title'] }],
    variants: overrides.variants ?? {
      edges: [
        {
          node: {
            id: `gid://shopify/ProductVariant/${overrides.handle}-v1`,
            title: 'Default Title',
            availableForSale: true,
            price: { amount: '95000', currencyCode: 'CLP' },
            selectedOptions: [{ name: 'Title', value: 'Default Title' }],
            image: null,
          },
        },
      ],
    },
  };
}

describe('mapShopifyProductsToPieces & CUORO dynamic Shopify loading', () => {
  beforeEach(() => {
    resetCollectionStoreForTests();
    addToCartMock.mockResolvedValue({ ok: true, data: { totalQuantity: 1 } });
    shopifyContextState.status = {
      isConnected: true,
      isLive: true,
      domain: 'bruto-atelier.myshopify.com',
      apiVersion: '2024-07',
      error: null,
    };
    shopifyContextState.isLoading = false;
    shopifyContextState.products = [];
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    addToCartMock.mockClear();
  });

  it('maps Shopify products preserving product order, media order, fallback alt text, and omits brand-new photo-less products', () => {
    const products: ShopifyProduct[] = [
      makeShopifyProduct({
        handle: 'porta-pasaporte',
        title: 'Porta Pasaporte',
        images: {
          edges: [
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/pp-1.jpg?v=1', altText: null, width: 2000, height: 2000 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/pp-2.jpg?v=1', altText: 'Interior', width: 2000, height: 2000 } },
          ],
        },
      }),
      makeShopifyProduct({
        handle: 'tabaquera',
        title: 'Tabaquera Editada',
        images: { edges: [] }, // Matches fallback handle without photos yet
      }),
      makeShopifyProduct({
        handle: 'borrador-sin-fotos',
        title: 'Borrador Sin Fotos',
        images: { edges: [] }, // Brand-new without photos -> omitted
      }),
    ];

    const mapped = mapShopifyProductsToPieces(products, FALLBACK_CUORO_PIECES);

    expect(mapped).toHaveLength(2);
    expect(mapped[0].id).toBe('porta-pasaporte');
    expect(mapped[0].image).toBe('https://cdn.shopify.com/s/files/1/files/pp-1.jpg?v=1');
    expect(mapped[0].perspectives).toHaveLength(2);
    expect(mapped[0].perspectives[0].alt).toBe('Porta Pasaporte — Perspectiva 1');
    expect(mapped[0].perspectives[1].alt).toBe('Interior');
    expect(mapped[0].shopifyProduct?.handle).toBe('porta-pasaporte');

    // Tabaquera fell back to local images while keeping live Shopify title/product ref
    expect(mapped[1].id).toBe('tabaquera');
    expect(mapped[1].name).toBe('Tabaquera Editada');
    expect(mapped[1].image).toBe('/images/shopify-demo/accesorios/tabaquera-fondo-blanco.webp');
    expect(mapped[1].shopifyProduct?.handle).toBe('tabaquera');
  });

  it('renders 4 dynamic Shopify products in CUORO with CDN srcSet, hides arrows on 1-photo product, and adds new product to cart', async () => {
    const liveProducts: ShopifyProduct[] = [
      makeShopifyProduct({
        handle: 'tabaquera',
        title: 'Tabaquera Nueva',
        images: {
          edges: [
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-1.jpg?v=2', altText: 'Tabaquera portada', width: 2400, height: 2400 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-2.jpg?v=2', altText: 'Tabaquera detalle', width: 2400, height: 2400 } },
          ],
        },
      }),
      makeShopifyProduct({
        handle: 'sleeve',
        title: 'Sleeve Cuoro',
        images: {
          edges: [{ node: { url: 'https://cdn.shopify.com/s/files/1/files/sleeve-1.jpg?v=2', altText: 'Sleeve portada', width: 2400, height: 2400 } }],
        },
      }),
      makeShopifyProduct({
        handle: 'tarjetero',
        title: 'Tarjetero Cuoro',
        images: {
          edges: [{ node: { url: 'https://cdn.shopify.com/s/files/1/files/tarj-1.jpg?v=2', altText: 'Tarjetero portada', width: 2400, height: 2400 } }],
        },
      }),
      makeShopifyProduct({
        handle: 'llavero-cuoro',
        title: 'Llavero Cuoro',
        images: {
          edges: [{ node: { url: 'https://cdn.shopify.com/s/files/1/files/llavero-1.jpg?v=2', altText: 'Llavero único', width: 2000, height: 2000 } }],
        },
      }),
    ];

    vi.spyOn(shopifyClient, 'isShopifyConfigured').mockReturnValue(true);
    vi.spyOn(shopifyClient, 'getShopifyCollectionByHandle').mockResolvedValue({
      collection: { id: 'col-cuoro', handle: 'cuoro', title: 'CUORO', description: '' },
      products: liveProducts,
      isLive: true,
    });

    const { container } = render(
      <MemoryRouter>
        <AccessoriesCollection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Ver Llavero Cuoro' })).toBeTruthy();
    });

    const grid = container.querySelector('.wachi-collection__grid');
    expect(grid?.getAttribute('data-piece-count')).toBe('4');
    expect(grid?.getAttribute('data-piece-parity')).toBe('even');

    // Grid image uses Shopify CDN responsive width transform
    const tabImg = screen.getByAltText('Tabaquera Nueva');
    expect(tabImg.getAttribute('src')).toBe('https://cdn.shopify.com/s/files/1/files/tab-1.jpg?v=2&width=800');
    expect(tabImg.getAttribute('srcset')).toContain('width=1600 1600w');

    // Open new single-photo product -> no perspective arrows, and + adds its real variant to cart
    fireEvent.click(screen.getByRole('button', { name: 'Ver Llavero Cuoro' }));
    expect(screen.queryByRole('button', { name: 'Siguiente perspectiva' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar Llavero Cuoro' }));
    expect(addToCartMock).toHaveBeenCalledWith('gid://shopify/ProductVariant/llavero-cuoro-v1', 1);
    await screen.findByText('Agregado');
  });

  it('falls back cleanly to local CUORO pieces when Shopify collection is empty or fails', async () => {
    vi.spyOn(shopifyClient, 'isShopifyConfigured').mockReturnValue(true);
    vi.spyOn(shopifyClient, 'getShopifyCollectionByHandle').mockResolvedValue({
      collection: null,
      products: [],
      isLive: false,
    });

    render(
      <MemoryRouter>
        <AccessoriesCollection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Ver Tabaquera/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Ver Sleeve/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Ver Tarjetero/i })).toBeTruthy();
    });
  });

  it('preserves multi-line structure from descriptionHtml (<p> and <br>) in formatShopifyDescription', () => {
    const product = makeShopifyProduct({
      handle: 'tarjetero',
      title: 'Tarjetero',
      description: 'Cuero nacional encerado. Hecho a mano.Perfil delgado, costura a la vista.Unidad seriada.',
    });
    product.descriptionHtml =
      '<p>Cuero nacional encerado. Hecho a mano.</p><p>Perfil delgado, costura a la vista.<br>Unidad seriada.</p>';

    expect(formatShopifyDescription(product)).toBe(
      'Cuero nacional encerado. Hecho a mano.\nPerfil delgado, costura a la vista.\nUnidad seriada.',
    );
  });

  it('hydrates COSMOS color variants (Blanco/Negro) with per-color Shopify CDN perspectives and preserves specs/price meta', () => {
    const ringProduct: ShopifyProduct = {
      ...makeShopifyProduct({
        handle: 'anillo-cosmos',
        title: 'Anillo Cosmos',
        priceRange: {
          minVariantPrice: { amount: '560000', currencyCode: 'CLP' },
          maxVariantPrice: { amount: '560000', currencyCode: 'CLP' },
        },
        images: {
          edges: [
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-fondo-blanco.webp?v=1', altText: 'Anillo Cosmos piedra blanca', width: 896, height: 896 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-negro-fondo-blanco.webp?v=1', altText: 'Anillo Cosmos piedra negra', width: 896, height: 896 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-perspectiva-2.webp?v=1', altText: 'Anillo Cosmos — Vista frontal macro', width: 896, height: 896 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-perspectiva-3.webp?v=1', altText: 'Anillo Cosmos — Vista de perfil', width: 896, height: 896 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-negro-perspectiva-2.webp?v=1', altText: 'Anillo Cosmos — Macro piedra negra', width: 896, height: 896 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-negro-perspectiva-3.webp?v=1', altText: 'Anillo Cosmos — Perfil piedra negra', width: 896, height: 896 } },
          ],
        },
        variants: {
          edges: [
            {
              node: {
                id: 'gid://shopify/ProductVariant/ring-blanco',
                title: 'Blanco',
                availableForSale: true,
                price: { amount: '560000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Blanco' }],
                image: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-fondo-blanco.webp?v=1', altText: 'Blanco', width: 896, height: 896 },
              },
            },
            {
              node: {
                id: 'gid://shopify/ProductVariant/ring-negro',
                title: 'Negro',
                availableForSale: true,
                price: { amount: '560000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Negro' }],
                image: { url: 'https://cdn.shopify.com/s/files/1/files/anillo-negro-fondo-blanco.webp?v=1', altText: 'Negro', width: 896, height: 896 },
              },
            },
          ],
        },
      }),
      descriptionHtml: '<p>Plata 950 cepillada.</p><p>Edición numerada.</p>',
    };

    const mapped = mapShopifyProductsToPieces([ringProduct], FALLBACK_COSMOS_PIECES);

    expect(mapped).toHaveLength(1);
    expect(mapped[0].description).toBe('Plata 950 cepillada.\nEdición numerada.');
    expect(mapped[0].pricePrefix).toBe('DESDE');
    expect(mapped[0].priceNote).toBe('Valor final sujeto a definición bespoke');
    expect(mapped[0].colors).toHaveLength(2);

    const [blanco, negro] = mapped[0].colors!;
    expect(blanco.label).toBe('Blanco');
    expect(blanco.swatch).toBe('#ffffff');
    expect(blanco.perspectives.map((p) => p.src)).toEqual([
      'https://cdn.shopify.com/s/files/1/files/anillo-fondo-blanco.webp?v=1',
      'https://cdn.shopify.com/s/files/1/files/anillo-perspectiva-2.webp?v=1',
      'https://cdn.shopify.com/s/files/1/files/anillo-perspectiva-3.webp?v=1',
    ]);
    expect(blanco.specs?.find((s) => s.label === 'PIEDRA')?.value).toContain('blanca');

    expect(negro.label).toBe('Negro');
    expect(negro.swatch).toBe('#171715');
    expect(negro.perspectives.map((p) => p.src)).toEqual([
      'https://cdn.shopify.com/s/files/1/files/anillo-negro-fondo-blanco.webp?v=1',
      'https://cdn.shopify.com/s/files/1/files/anillo-negro-perspectiva-2.webp?v=1',
      'https://cdn.shopify.com/s/files/1/files/anillo-negro-perspectiva-3.webp?v=1',
    ]);
    expect(negro.specs?.find((s) => s.label === 'PIEDRA')?.value).toContain('negra');
  });

  it('maps 4 CUORO color variants with curated/native/base swatches, contiguous gallery blocks, and fallback perspectives', () => {
    const cuoroProduct: ShopifyProduct = {
      ...makeShopifyProduct({
        handle: 'tabaquera',
        title: 'Tabaquera',
        images: {
          edges: [
            // Block 1: Rojo chilli (no altText, generic camera filenames)
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0001.jpg?v=1', altText: null, width: 1200, height: 1200 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0002.jpg?v=1', altText: null, width: 1200, height: 1200 } },
            // Block 2: Verde agreste
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0003.jpg?v=1', altText: null, width: 1200, height: 1200 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0004.jpg?v=1', altText: null, width: 1200, height: 1200 } },
            // Block 3: Azul rey
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0005.jpg?v=1', altText: null, width: 1200, height: 1200 } },
            { node: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0006.jpg?v=1', altText: null, width: 1200, height: 1200 } },
          ],
        },
        variants: {
          edges: [
            {
              node: {
                id: 'gid://shopify/ProductVariant/tab-rojo',
                title: 'Rojo chilli',
                availableForSale: true,
                price: { amount: '129000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Rojo chilli' }],
                image: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0001.jpg?v=1', altText: null, width: 1200, height: 1200 },
              },
            },
            {
              node: {
                id: 'gid://shopify/ProductVariant/tab-verde',
                title: 'Verde agreste',
                availableForSale: true,
                price: { amount: '129000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Verde agreste' }],
                image: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0003.jpg?v=1', altText: null, width: 1200, height: 1200 },
              },
            },
            {
              node: {
                id: 'gid://shopify/ProductVariant/tab-azul',
                title: 'Azul rey',
                availableForSale: true,
                price: { amount: '129000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Azul rey' }],
                image: { url: 'https://cdn.shopify.com/s/files/1/files/IMG_0005.jpg?v=1', altText: null, width: 1200, height: 1200 },
              },
            },
            {
              node: {
                id: 'gid://shopify/ProductVariant/tab-naranjo',
                title: 'Naranjo Hermes',
                availableForSale: true,
                price: { amount: '129000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Naranjo Hermes' }],
                image: null, // No photo uploaded yet -> falls back safely
              },
            },
            {
              node: {
                id: 'gid://shopify/ProductVariant/tab-nuevo',
                title: 'Burdeo editorial',
                availableForSale: true,
                price: { amount: '129000', currencyCode: 'CLP' },
                selectedOptions: [{ name: 'Color', value: 'Burdeo editorial' }],
                image: null,
              },
            },
          ],
        },
      }),
      options: [
        {
          id: 'opt-color',
          name: 'Color',
          values: ['Rojo chilli', 'Verde agreste', 'Azul rey', 'Naranjo Hermes', 'Burdeo editorial'],
          optionValues: [
            { id: 'ov-1', name: 'Rojo chilli', swatch: { color: '#C41E3A' } }, // Native Shopify swatch wins
            { id: 'ov-2', name: 'Verde agreste', swatch: null },
            { id: 'ov-3', name: 'Azul rey', swatch: null },
            { id: 'ov-4', name: 'Naranjo Hermes', swatch: null },
            { id: 'ov-5', name: 'Burdeo editorial', swatch: null }, // Resolves via base word "burdeo"
          ],
        },
      ],
    };

    const mapped = mapShopifyProductsToPieces([cuoroProduct], FALLBACK_CUORO_PIECES);
    expect(mapped).toHaveLength(1);
    const colors = mapped[0].colors!;
    expect(colors).toHaveLength(5);

    expect(colors[0].swatch).toBe('#C41E3A');
    expect(colors[0].perspectives.map((p) => p.src)).toEqual([
      'https://cdn.shopify.com/s/files/1/files/IMG_0001.jpg?v=1',
      'https://cdn.shopify.com/s/files/1/files/IMG_0002.jpg?v=1',
    ]);

    expect(colors[1].swatch).toBe('#2F5233');
    expect(colors[1].perspectives.map((p) => p.src)).toEqual([
      'https://cdn.shopify.com/s/files/1/files/IMG_0003.jpg?v=1',
      'https://cdn.shopify.com/s/files/1/files/IMG_0004.jpg?v=1',
    ]);

    expect(colors[2].swatch).toBe('#1B3B8C');
    expect(colors[2].perspectives.map((p) => p.src)).toEqual([
      'https://cdn.shopify.com/s/files/1/files/IMG_0005.jpg?v=1',
      'https://cdn.shopify.com/s/files/1/files/IMG_0006.jpg?v=1',
    ]);

    expect(colors[3].swatch).toBe('#D9621B');
    expect(colors[3].perspectives.length).toBeGreaterThan(0);

    expect(colors[4].swatch).toBe('#6E1F2A');
  });

  it('CUORO on-add color picker: hides swatches initially, opens on +, preserves perspective when switching color, adds selected variant on AGREGAR, and closes on Escape', async () => {
    const cuoroLiveProduct: ShopifyProduct = makeShopifyProduct({
      handle: 'tabaquera',
      title: 'Tabaquera',
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-rojo-1.jpg?v=1', altText: 'Tabaquera Rojo chilli 1', width: 1200, height: 1200 } },
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-rojo-2.jpg?v=1', altText: 'Tabaquera Rojo chilli 2', width: 1200, height: 1200 } },
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-verde-1.jpg?v=1', altText: 'Tabaquera Verde agreste 1', width: 1200, height: 1200 } },
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/tab-verde-2.jpg?v=1', altText: 'Tabaquera Verde agreste 2', width: 1200, height: 1200 } },
        ],
      },
      variants: {
        edges: [
          {
            node: {
              id: 'gid://shopify/ProductVariant/tab-rojo',
              title: 'Rojo chilli',
              availableForSale: true,
              price: { amount: '129000', currencyCode: 'CLP' },
              selectedOptions: [{ name: 'Color', value: 'Rojo chilli' }],
              image: { url: 'https://cdn.shopify.com/s/files/1/files/tab-rojo-1.jpg?v=1', altText: null, width: 1200, height: 1200 },
            },
          },
          {
            node: {
              id: 'gid://shopify/ProductVariant/tab-verde',
              title: 'Verde agreste',
              availableForSale: true,
              price: { amount: '129000', currencyCode: 'CLP' },
              selectedOptions: [{ name: 'Color', value: 'Verde agreste' }],
              image: { url: 'https://cdn.shopify.com/s/files/1/files/tab-verde-1.jpg?v=1', altText: null, width: 1200, height: 1200 },
            },
          },
          {
            node: {
              id: 'gid://shopify/ProductVariant/tab-azul',
              title: 'Azul rey',
              availableForSale: true,
              price: { amount: '129000', currencyCode: 'CLP' },
              selectedOptions: [{ name: 'Color', value: 'Azul rey' }],
              image: null,
            },
          },
          {
            node: {
              id: 'gid://shopify/ProductVariant/tab-naranjo',
              title: 'Naranjo Hermes',
              availableForSale: true,
              price: { amount: '129000', currencyCode: 'CLP' },
              selectedOptions: [{ name: 'Color', value: 'Naranjo Hermes' }],
              image: null,
            },
          },
        ],
      },
    });

    vi.spyOn(shopifyClient, 'isShopifyConfigured').mockReturnValue(true);
    vi.spyOn(shopifyClient, 'getShopifyCollectionByHandle').mockResolvedValue({
      collection: { id: 'col-cuoro', handle: 'cuoro', title: 'CUORO', description: '' },
      products: [cuoroLiveProduct],
      isLive: true,
    });

    render(
      <MemoryRouter>
        <AccessoriesCollection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Ver Tabaquera' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ver Tabaquera' }));

    // Swatches are hidden initially in CUORO on-add mode
    expect(screen.queryByRole('radiogroup', { name: /color/i })).toBeNull();

    // Advance to perspective 2 before opening color selector
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente perspectiva' }));
    expect(screen.getByAltText('Tabaquera Rojo chilli 2').getAttribute('aria-hidden')).toBe('false');

    // Click + to open color selector
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar color de Tabaquera' }));
    expect(screen.getByText('Color:')).toBeTruthy();
    expect(await screen.findByRole('radiogroup', { name: 'Seleccionar color' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Rojo chilli' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Verde agreste' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Azul rey' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Naranjo Hermes' })).toBeTruthy();

    // Clicking a color switches image in the SAME perspective (perspective 2) without adding to cart
    fireEvent.click(screen.getByRole('radio', { name: 'Verde agreste' }));
    expect(screen.getByAltText('Tabaquera Verde agreste 2').getAttribute('aria-hidden')).toBe('false');
    expect(addToCartMock).not.toHaveBeenCalled();

    // Clicking AGREGAR adds the Verde agreste variant to Shopify cart
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Tabaquera Verde agreste a la bolsa' }));
    expect(addToCartMock).toHaveBeenCalledWith('gid://shopify/ProductVariant/tab-verde', 1);
    await screen.findByText('AGREGADO');

    // Escape closes the color selector without leaving the piece stage
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('radiogroup', { name: 'Seleccionar color' })).toBeNull();
    });
    expect(screen.getByRole('button', { name: 'Seleccionar color de Tabaquera' })).toBeTruthy();
  });
});
