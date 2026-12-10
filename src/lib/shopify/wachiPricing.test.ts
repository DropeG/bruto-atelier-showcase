import { describe, expect, it } from 'vitest';
import {
  formatWachiDisplayPrice,
  mergeWachiShopifyProducts,
  type WachiPiece,
} from './wachiPricing';
import type { ShopifyProduct } from '@/types/shopify';

const FALLBACK_PIECES: readonly WachiPiece[] = [
  {
    shopifyHandle: 'set-wachi',
    name: 'Set',
    description: 'Set WACHI',
    image: '/set.png',
    kind: 'ensemble',
    priceAmount: 3490000,
    price: '$3.490.000',
    perspectives: [{ src: '/set.png', alt: 'Set' }],
  },
  {
    shopifyHandle: 'mesa-wachi',
    name: 'Mesa',
    description: 'Mesa WACHI',
    image: '/mesa.png',
    kind: 'table',
    priceAmount: 2190000,
    price: 'Desde $2.190.000',
    sizes: ['140-156', '157-189', '190-220'],
    sizeOptions: [
      { label: '140-156', priceAmount: 2190000, priceLabel: '$2.190.000' },
      { label: '157-189', priceAmount: 2390000, priceLabel: '$2.390.000' },
      { label: '190-220', priceAmount: 2690000, priceLabel: '$2.690.000' },
    ],
    perspectives: [{ src: '/mesa.png', alt: 'Mesa' }],
  },
  {
    shopifyHandle: 'silla-wachi',
    name: 'Silla',
    description: 'Silla WACHI',
    image: '/silla.png',
    kind: 'chair',
    priceAmount: 270000,
    price: '$270.000',
    perspectives: [{ src: '/silla.png', alt: 'Silla' }],
  },
];

function makeShopifyProduct(
  handle: string,
  variants: Array<{ id: string; title: string; amount: string; optionName?: string }>,
): ShopifyProduct {
  const prices = variants.map((v) => Number(v.amount));
  return {
    id: `gid://shopify/Product/${handle}`,
    handle,
    title: handle,
    description: '',
    descriptionHtml: '',
    availableForSale: true,
    tags: ['WACHI'],
    vendor: 'Bruto Atelier',
    productType: 'Mobiliario',
    priceRange: {
      minVariantPrice: { amount: String(Math.min(...prices)), currencyCode: 'CLP' },
      maxVariantPrice: { amount: String(Math.max(...prices)), currencyCode: 'CLP' },
    },
    featuredImage: null,
    images: { edges: [] },
    options: [],
    variants: {
      edges: variants.map((variant) => ({
        node: {
          id: variant.id,
          title: variant.title,
          availableForSale: true,
          price: { amount: variant.amount, currencyCode: 'CLP' },
          compareAtPrice: null,
          selectedOptions: [
            { name: variant.optionName ?? 'Medida', value: variant.title },
          ],
          image: null,
        },
      })),
    },
  };
}

describe('wachiPricing', () => {
  it('formats single-price pieces without "Desde" and multi-price pieces with "Desde"', () => {
    expect(formatWachiDisplayPrice(270000)).toBe('$270.000');
    expect(
      formatWachiDisplayPrice(590000, [
        { label: '130', priceAmount: 590000, priceLabel: '$590.000' },
        { label: '150', priceAmount: 640000, priceLabel: '$640.000' },
      ]),
    ).toBe('Desde $590.000');
    expect(
      formatWachiDisplayPrice(590000, [
        { label: '130', priceAmount: 590000, priceLabel: '$590.000' },
        { label: '150', priceAmount: 590000, priceLabel: '$590.000' },
      ]),
    ).toBe('$590.000');
  });

  it('hydrates live prices and size variants from Shopify while preserving local perspectives', () => {
    const shopifyProducts = [
      makeShopifyProduct('set-wachi', [
        { id: 'v-set', title: 'Default Title', amount: '3650000.0', optionName: 'Title' },
      ]),
      makeShopifyProduct('mesa-wachi', [
        { id: 'v-m1', title: 'Largo 140-156 cm', amount: '2250000.0' },
        { id: 'v-m2', title: 'Largo 157-189 cm', amount: '2450000.0' },
        { id: 'v-m3', title: 'Largo 190-220 cm', amount: '2750000.0' },
      ]),
      makeShopifyProduct('silla-wachi', [
        { id: 'v-silla', title: 'Default Title', amount: '290000.0', optionName: 'Title' },
      ]),
    ];

    const merged = mergeWachiShopifyProducts(FALLBACK_PIECES, shopifyProducts);

    expect(merged[0].price).toBe('$3.650.000');
    expect(merged[0].priceAmount).toBe(3650000);
    expect(merged[0].perspectives).toEqual(FALLBACK_PIECES[0].perspectives);

    expect(merged[1].price).toBe('Desde $2.250.000');
    expect(merged[1].priceAmount).toBe(2250000);
    expect(merged[1].sizeOptions).toEqual([
      { label: 'Largo 140-156 cm', priceAmount: 2250000, priceLabel: '$2.250.000', variantId: 'v-m1' },
      { label: 'Largo 157-189 cm', priceAmount: 2450000, priceLabel: '$2.450.000', variantId: 'v-m2' },
      { label: 'Largo 190-220 cm', priceAmount: 2750000, priceLabel: '$2.750.000', variantId: 'v-m3' },
    ]);

    expect(merged[2].price).toBe('$290.000');
    expect(merged[2].priceAmount).toBe(290000);
  });

  it('returns local fallback pieces unchanged when Shopify returns no products', () => {
    const merged = mergeWachiShopifyProducts(FALLBACK_PIECES, []);
    expect(merged).toEqual(FALLBACK_PIECES);
  });

  it('hydrates Shopify order, photos, titles, multi-line descriptionHtml, and new pieces while omitting photo-less new products', () => {
    const sillaLive: ShopifyProduct = {
      ...makeShopifyProduct('silla-wachi', [
        { id: 'v-silla', title: 'Default Title', amount: '295000.0', optionName: 'Title' },
      ]),
      title: 'Silla Lenga',
      descriptionHtml: '<p>Lenga patagónica maciza.</p><p>Terminación aceite-cera.<br>Hecho a mano.</p>',
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/silla-1.png?v=1', altText: 'Silla 1', width: 1400, height: 1400 } },
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/silla-2.png?v=1', altText: 'Silla 2', width: 1400, height: 1400 } },
        ],
      },
    };

    const newCredenza: ShopifyProduct = {
      ...makeShopifyProduct('credenza-wachi', [
        { id: 'v-c1', title: '180 cm', amount: '1850000.0' },
        { id: 'v-c2', title: '220 cm', amount: '2150000.0' },
      ]),
      title: 'Credenza WACHI',
      descriptionHtml: '<p>Lenga maciza.</p><p>A pedido.</p>',
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/s/files/1/files/credenza-1.png?v=1', altText: 'Credenza', width: 1600, height: 1200 } },
        ],
      },
    };

    const draftNoPhotos: ShopifyProduct = makeShopifyProduct('borrador-wachi', [
      { id: 'v-b1', title: 'Default Title', amount: '100000.0', optionName: 'Title' },
    ]);

    const merged = mergeWachiShopifyProducts(FALLBACK_PIECES, [
      sillaLive,
      newCredenza,
      draftNoPhotos,
    ]);

    expect(merged).toHaveLength(2);
    expect(merged[0].shopifyHandle).toBe('silla-wachi');
    expect(merged[0].name).toBe('Silla Lenga');
    expect(merged[0].description).toBe('Lenga patagónica maciza.\nTerminación aceite-cera.\nHecho a mano.');
    expect(merged[0].image).toBe('https://cdn.shopify.com/s/files/1/files/silla-1.png?v=1');
    expect(merged[0].perspectives).toHaveLength(2);
    expect(merged[0].kind).toBe('chair');

    expect(merged[1].shopifyHandle).toBe('credenza-wachi');
    expect(merged[1].kind).toBe('credenza-wachi');
    expect(merged[1].name).toBe('Credenza WACHI');
    expect(merged[1].description).toBe('Lenga maciza.\nA pedido.');
    expect(merged[1].price).toBe('Desde $1.850.000');
    expect(merged[1].sizeOptions).toHaveLength(2);
  });
});
