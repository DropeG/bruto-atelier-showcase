import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CosmosCollection from './CosmosCollection';
import CollectionShowcase, { type CollectionPiece } from '@/components/CollectionShowcase';
import { MOCK_PRODUCTS } from '@/lib/shopify/mockData';

const { addToCartMock } = vi.hoisted(() => ({
  addToCartMock: vi.fn().mockResolvedValue({ ok: true, data: { totalQuantity: 1 } }),
}));

vi.mock('@/contexts/ShopifyContext', () => ({
  useShopify: () => ({
    cart: { totalQuantity: 0 },
    isCartOpen: false,
    openCart: vi.fn(),
    products: MOCK_PRODUCTS,
    addToCart: addToCartMock,
    isCartLoading: false,
  }),
}));

describe('CosmosCollection — Selector de Color Estilo Yeezy', () => {
  afterEach(() => {
    cleanup();
    addToCartMock.mockClear();
  });

  it('shows inline color swatches below title, switches ring image and stone spec directly, and opens COSMOS purchase request on + click without adding to Shopify cart', async () => {
    render(
      <MemoryRouter>
        <CosmosCollection />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ver Anillo Cosmos' }));

    expect(
      screen.queryByText(/Plata 950 cepillada con piedra mineral blanca/i),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /consultar/i })).toBeNull();
    expect(screen.queryByText('SELECCIONAR COLOR')).toBeNull();

    expect(screen.getByText('METAL')).toBeTruthy();
    expect(screen.getByText('Ag 950 · cepillado')).toBeTruthy();
    expect(screen.getByText('PIEDRA')).toBeTruthy();
    expect(screen.getByText('Mineral blanca · cabujón oval')).toBeTruthy();
    expect(screen.getByText('DIAMANTES')).toBeTruthy();
    expect(screen.getByText('13 nat. · F–G / VS · 0,20 ct')).toBeTruthy();
    expect(screen.getByText('ENGASTE')).toBeTruthy();
    expect(screen.getByText('A ras')).toBeTruthy();
    expect(screen.getByText('EDICIÓN')).toBeTruthy();
    expect(screen.getByText('10 pzs. numeradas')).toBeTruthy();
    expect(screen.getByText('ORIGEN')).toBeTruthy();
    expect(screen.getByText('Hecho a mano · CL')).toBeTruthy();
    expect(screen.getByText('TALLA')).toBeTruthy();
    expect(screen.getByText('A pedido')).toBeTruthy();
    expect(screen.getByText('DESDE')).toBeTruthy();
    expect(screen.getByText('$560.000')).toBeTruthy();
    expect(screen.getByText('Valor final sujeto a definición bespoke')).toBeTruthy();

    const whiteSwatch = screen.getByRole('radio', { name: 'Blanco' });
    const blackSwatch = screen.getByRole('radio', { name: 'Negro' });
    expect(whiteSwatch.getAttribute('aria-checked')).toBe('true');
    expect(blackSwatch.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(blackSwatch);
    expect(blackSwatch.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Mineral negra · cabujón oval')).toBeTruthy();
    const blackImg = screen.getByAltText('Anillo Cosmos — Vista 3/4 en plata cepillada y piedra negra');
    expect(blackImg.getAttribute('src')).toContain('anillo-negro-fondo-blanco');

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente perspectiva' }));
    const blackP2Img = screen.getByAltText('Anillo Cosmos — Vista frontal macro de la constelación en piedra negra');
    expect(blackP2Img.getAttribute('aria-hidden')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Solicitar Anillo Cosmos Negro' }));
    expect(addToCartMock).not.toHaveBeenCalled();

    expect(screen.getByRole('region', { name: 'Solicitud de compra COSMOS' })).toBeTruthy();
    expect(screen.getByText('INFORMACIÓN DE CONTACTO')).toBeTruthy();
    expect(screen.getByText('RESUMEN DE SOLICITUD')).toBeTruthy();
    expect(screen.getByText('COSMOS — ANILLO COSMOS')).toBeTruthy();
    expect(screen.getByText('COLOR')).toBeTruthy();
    expect(screen.getByText('NEGRO')).toBeTruthy();
    expect(screen.getByLabelText('COMENTARIOS / TALLA (OPCIONAL)')).toBeTruthy();
  });

  it('exposes data-piece-count and data-piece-parity on grid and content for 1, 2, 3, and 4 pieces', () => {
    const { container } = render(
      <MemoryRouter>
        <CosmosCollection />
      </MemoryRouter>,
    );

    const content = container.querySelector('.wachi-collection__content');
    const grid = container.querySelector('.wachi-collection__grid');
    expect(content?.getAttribute('data-piece-count')).toBe('1');
    expect(content?.getAttribute('data-piece-parity')).toBe('odd');
    expect(grid?.getAttribute('data-piece-count')).toBe('1');
    expect(grid?.getAttribute('data-piece-parity')).toBe('odd');
    expect(grid?.classList.contains('wachi-collection__grid--single')).toBe(true);

    cleanup();

    const makePiece = (id: string, name: string): CollectionPiece => ({
      id,
      name,
      description: 'Pieza de prueba',
      image: '/images/shopify-demo/joyeria/anillo-fondo-blanco.webp',
      width: 896,
      height: 896,
      price: '$100.000',
      perspectives: [
        {
          src: '/images/shopify-demo/joyeria/anillo-fondo-blanco.webp',
          alt: name,
          width: 896,
          height: 896,
        },
      ],
    });

    for (const [count, expectedParity] of [
      [2, 'even'],
      [3, 'odd'],
      [4, 'even'],
    ] as const) {
      const pieces = Array.from({ length: count }, (_, idx) => makePiece(`pieza-${idx + 1}`, `Pieza ${idx + 1}`));
      const rendered = render(
        <MemoryRouter>
          <CollectionShowcase
            collectionId="cosmos"
            title="COSMOS"
            titleId={`cosmos-test-${count}`}
            layoutPrefix="cosmos"
            className="accessories-collection cosmos-collection"
            pieces={pieces}
          />
        </MemoryRouter>,
      );

      const multiContent = rendered.container.querySelector('.wachi-collection__content');
      const multiGrid = rendered.container.querySelector('.wachi-collection__grid');
      expect(multiContent?.getAttribute('data-piece-count')).toBe(String(count));
      expect(multiContent?.getAttribute('data-piece-parity')).toBe(expectedParity);
      expect(multiGrid?.getAttribute('data-piece-count')).toBe(String(count));
      expect(multiGrid?.getAttribute('data-piece-parity')).toBe(expectedParity);
      expect(multiGrid?.classList.contains('wachi-collection__grid--single')).toBe(false);
      cleanup();
    }
  });
});
