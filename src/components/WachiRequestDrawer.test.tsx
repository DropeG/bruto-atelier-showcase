import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import WachiRequestDrawer, { type WachiRequestPiece } from './WachiRequestDrawer';

const mesaPiece: WachiRequestPiece = {
  name: 'Mesa',
  description: 'Mesa en lenga patagónica maciza a medida, terminación en aceite-cera inocuo.',
  image: '/images/shopify-demo/coleccion/mesa-fondo-blanco.png',
  kind: 'table',
  price: 'Desde $2.190.000',
  priceAmount: 2190000,
  sizes: [
    'Largo entre 140-156 cm Ancho entre 80-120 cm',
    'Largo entre 157-189 cm Ancho entre 80-120 cm',
    'Largo entre 190-220 cm Ancho entre 80-120 cm',
  ],
  sizeOptions: [
    {
      label: 'Largo entre 140-156 cm Ancho entre 80-120 cm',
      priceAmount: 2190000,
      priceLabel: '$2.190.000',
    },
    {
      label: 'Largo entre 157-189 cm Ancho entre 80-120 cm',
      priceAmount: 2390000,
      priceLabel: '$2.390.000',
    },
    {
      label: 'Largo entre 190-220 cm Ancho entre 80-120 cm',
      priceAmount: 2690000,
      priceLabel: '$2.690.000',
    },
  ],
};

const banquetaPiece: WachiRequestPiece = {
  name: 'Banqueta',
  description: 'Banqueta en lenga patagónica maciza a medida, terminación en aceite-cera inocuo.',
  image: '/images/shopify-demo/coleccion/banqueta-fondo-blanco.png',
  kind: 'bench',
  price: 'Desde $590.000',
  priceAmount: 590000,
  sizes: ['130 X 45 X 45', '150 X 45 X 45', '160 X 45 X 45'],
  sizeOptions: [
    { label: '130 X 45 X 45', priceAmount: 590000, priceLabel: '$590.000' },
    { label: '150 X 45 X 45', priceAmount: 640000, priceLabel: '$640.000' },
    { label: '160 X 45 X 45', priceAmount: 690000, priceLabel: '$690.000' },
  ],
};

describe('WachiRequestDrawer (2-Column Yeezy Structure)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('validates required contact fields in Spanish before calling the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(
      <WachiRequestDrawer
        open
        onOpenChange={vi.fn()}
        piece={mesaPiece}
        selectedSize={mesaPiece.sizes![0]}
        onSelectSize={vi.fn()}
      />,
    );

    expect(screen.queryByText('PERFIL DEL SOLICITANTE')).toBeNull();
    expect(screen.queryByText('DIRECCIÓN DE DESPACHO')).toBeNull();
    expect(screen.getByText('INCLUIDO')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'SOLICITAR PIEZA A MEDIDA' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Ingresa tu nombre.');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('updates quantity with + / - controls and submits the draft order request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          status: 200,
          draftOrder: {
            id: 'gid://shopify/DraftOrder/123',
            name: '#D42',
            invoiceUrl: null,
            status: 'OPEN',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <WachiRequestDrawer
        open
        onOpenChange={vi.fn()}
        piece={mesaPiece}
        selectedSize={mesaPiece.sizes![1]}
        onSelectSize={vi.fn()}
      />,
    );

    // Increase quantity from 1 to 2 using the + button in RESUMEN DE SOLICITUD
    fireEvent.click(screen.getByRole('button', { name: /Aumentar cantidad de Mesa/i }));
    expect(screen.getByText('2')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('NOMBRE'), {
      target: { value: 'Antonia' },
    });
    fireEvent.change(screen.getByLabelText('APELLIDO'), {
      target: { value: 'Valdivia' },
    });
    fireEvent.change(screen.getByLabelText('CORREO ELECTRÓNICO'), {
      target: { value: 'antonia@estudio.cl' },
    });
    fireEvent.change(screen.getByLabelText('TELÉFONO'), {
      target: { value: '+56 9 1234 5678' },
    });
    fireEvent.change(screen.getByLabelText('COMENTARIOS / MEDIDAS EXACTAS (OPCIONAL)'), {
      target: { value: 'Largo ideal 175 cm' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'SOLICITAR PIEZA A MEDIDA' }));

    await waitFor(() => {
      expect(screen.getByText('Solicitud recibida')).toBeTruthy();
    });
    expect(screen.getByText(/PEDIDO PRELIMINAR #D42/i)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/wachi-draft-order',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"priceAmount":2390000'),
      }),
    );
  });

  it('computes independent totals and sends exact variant prices when multiple sizes of the same piece coexist', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          status: 200,
          draftOrder: {
            id: 'gid://shopify/DraftOrder/456',
            name: '#D43',
            invoiceUrl: null,
            status: 'OPEN',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <WachiRequestDrawer
        open
        onOpenChange={vi.fn()}
        piece={banquetaPiece}
        selectedSize="130 X 45 X 45"
        onSelectSize={vi.fn()}
        items={[
          {
            key: 'bench::130 X 45 X 45',
            piece: banquetaPiece,
            selectedSize: '130 X 45 X 45',
            unitPriceAmount: 590000,
            quantity: 1,
          },
          {
            key: 'bench::160 X 45 X 45',
            piece: banquetaPiece,
            selectedSize: '160 X 45 X 45',
            unitPriceAmount: 690000,
            quantity: 1,
          },
        ]}
      />,
    );

    expect(screen.getByText('$590.000')).toBeTruthy();
    expect(screen.getByText('$690.000')).toBeTruthy();
    expect(screen.getAllByText('$1.280.000').length).toBeGreaterThanOrEqual(2);

    fireEvent.change(screen.getByLabelText('NOMBRE'), { target: { value: 'Pedro' } });
    fireEvent.change(screen.getByLabelText('APELLIDO'), { target: { value: 'Mora' } });
    fireEvent.change(screen.getByLabelText('CORREO ELECTRÓNICO'), { target: { value: 'pedro@bruto.cl' } });
    fireEvent.change(screen.getByLabelText('TELÉFONO'), { target: { value: '+56 9 8765 4321' } });

    fireEvent.click(screen.getByRole('button', { name: 'SOLICITAR PIEZA A MEDIDA' }));

    await waitFor(() => {
      expect(screen.getByText('Solicitud recibida')).toBeTruthy();
    });

    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(sentBody.items).toEqual([
      expect.objectContaining({
        pieceName: 'Banqueta',
        selectedSize: '130 X 45 X 45',
        priceAmount: 590000,
        quantity: 1,
      }),
      expect.objectContaining({
        pieceName: 'Banqueta',
        selectedSize: '160 X 45 X 45',
        priceAmount: 690000,
        quantity: 1,
      }),
    ]);
  });
});
