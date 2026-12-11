import CollectionShowcase, {
  type CollectionColorOption,
  type CollectionPerspective,
  type CollectionPiece,
} from '@/components/CollectionShowcase';
import { useShopifyCollection } from '@/hooks/useShopifyCollection';

const CUORO_BASE_COLORS = [
  { id: 'rojo-chilli', label: 'Rojo chilli', swatch: '#B22222' },
  { id: 'verde-agreste', label: 'Verde agreste', swatch: '#2F5233' },
  { id: 'azul-rey', label: 'Azul rey', swatch: '#1B3B8C' },
  { id: 'naranjo-hermes', label: 'Naranjo Hermes', swatch: '#D9621B' },
] as const;

function buildCuoroFallbackColors(
  perspectives: readonly CollectionPerspective[],
): readonly CollectionColorOption[] {
  return CUORO_BASE_COLORS.map((color) => ({
    id: color.id,
    label: color.label,
    swatch: color.swatch,
    variantTitle: color.label,
    perspectives,
  }));
}

const TABAQUERA_PERSPECTIVES: readonly CollectionPerspective[] = [
  {
    src: '/images/shopify-demo/accesorios/tabaquera-fondo-blanco.webp',
    alt: 'Tabaquera CUORO — Cuero azul granulado',
    width: 1326,
    height: 1187,
    className: 'accessories-stage__img--tabaquera',
  },
  {
    src: '/images/shopify-demo/accesorios/tabaquera-perspectiva-2.webp',
    alt: 'Tabaquera CUORO — Perspectiva diagonal 3/4',
    width: 1326,
    height: 1187,
    className: 'accessories-stage__img--tabaquera',
  },
  {
    src: '/images/shopify-demo/accesorios/tabaquera-perspectiva-3.webp',
    alt: 'Tabaquera CUORO — Vista semi-abierta interior',
    width: 1326,
    height: 1187,
    className: 'accessories-stage__img--tabaquera',
  },
];

const SLEEVE_PERSPECTIVES: readonly CollectionPerspective[] = [
  {
    src: '/images/shopify-demo/accesorios/sleev-fondo-blanco.webp',
    alt: 'Sleeve CUORO — Funda de cuero coñac',
    width: 1668,
    height: 943,
    className: 'accessories-stage__img--sleeve',
  },
  {
    src: '/images/shopify-demo/accesorios/sleev-perspectiva-2.webp',
    alt: 'Sleeve CUORO — Perspectiva vertical 3/4 cerrada',
    width: 1326,
    height: 1187,
    className: 'accessories-stage__img--sleeve',
  },
  {
    src: '/images/shopify-demo/accesorios/sleev-perspectiva-3.webp',
    alt: 'Sleeve CUORO — Vista con solapa abierta',
    width: 1326,
    height: 1187,
    className: 'accessories-stage__img--sleeve',
  },
];

const TARJETERO_PERSPECTIVES: readonly CollectionPerspective[] = [
  {
    src: '/images/shopify-demo/accesorios/tarjetero-fondo-blanco.webp',
    alt: 'Tarjetero CUORO — Cuero verde granulado',
    width: 1290,
    height: 1219,
    className: 'accessories-stage__img--tarjetero',
  },
  {
    src: '/images/shopify-demo/accesorios/tarjetero-perspectiva-2.webp',
    alt: 'Tarjetero CUORO — Perspectiva vertical 3/4',
    width: 1290,
    height: 1219,
    className: 'accessories-stage__img--tarjetero',
  },
  {
    src: '/images/shopify-demo/accesorios/tarjetero-perspectiva-3.webp',
    alt: 'Tarjetero CUORO — Vista con tarjetas en las ranuras',
    width: 1290,
    height: 1219,
    className: 'accessories-stage__img--tarjetero',
  },
];

export const FALLBACK_CUORO_PIECES: readonly CollectionPiece[] = [
  {
    id: 'tabaquera',
    name: 'Tabaquera',
    description:
      'Cuero nacional encerado. Hecho a mano.\nUna sola pieza, sin herrajes.\nUnidad seriada.',
    image: '/images/shopify-demo/accesorios/tabaquera-fondo-blanco.webp',
    width: 1326,
    height: 1187,
    price: '$129.000',
    perspectives: TABAQUERA_PERSPECTIVES,
    colors: buildCuoroFallbackColors(TABAQUERA_PERSPECTIVES),
  },
  {
    id: 'sleeve',
    name: 'Sleeve',
    description:
      'Cuero nacional encerado. Hecho a mano.\nUna sola pieza, bolsillo frontal y solapa.\nUnidad seriada.',
    image: '/images/shopify-demo/accesorios/sleev-fondo-blanco.webp',
    width: 1668,
    height: 943,
    price: '$149.000',
    perspectives: SLEEVE_PERSPECTIVES,
    colors: buildCuoroFallbackColors(SLEEVE_PERSPECTIVES),
  },
  {
    id: 'tarjetero',
    name: 'Tarjetero',
    description:
      'Cuero nacional encerado. Hecho a mano.\nPerfil delgado, costura a la vista.\nUnidad seriada.',
    image: '/images/shopify-demo/accesorios/tarjetero-fondo-blanco.webp',
    width: 1290,
    height: 1219,
    price: '$89.000',
    perspectives: TARJETERO_PERSPECTIVES,
    colors: buildCuoroFallbackColors(TARJETERO_PERSPECTIVES),
  },
];

const AccessoriesCollection = () => {
  const { pieces, isLoading } = useShopifyCollection('cuoro', FALLBACK_CUORO_PIECES);

  return (
    <CollectionShowcase
      collectionId="cuoro"
      title="CUORO"
      titleId="accessories-collection-title"
      layoutPrefix="cuoro"
      className="accessories-collection"
      pieces={pieces}
      isLoading={isLoading}
      colorPickerMode="on-add"
    />
  );
};

export default AccessoriesCollection;
