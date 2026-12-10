import CollectionShowcase, { type CollectionPiece, type CollectionSpec } from '@/components/CollectionShowcase';
import { useShopifyCollection } from '@/hooks/useShopifyCollection';

const buildCosmosRingSpecs = (piedra: string): readonly CollectionSpec[] => [
  { label: 'METAL', value: 'Ag 950 · cepillado' },
  { label: 'PIEDRA', value: piedra },
  { label: 'DIAMANTES', value: '13 nat. · F–G / VS · 0,20 ct' },
  { label: 'ENGASTE', value: 'A ras' },
  { label: 'EDICIÓN', value: '10 pzs. numeradas' },
  { label: 'ORIGEN', value: 'Hecho a mano · CL' },
  { label: 'TALLA', value: 'A pedido' },
];

const whiteSpecs = buildCosmosRingSpecs('Mineral blanca · cabujón oval');
const blackSpecs = buildCosmosRingSpecs('Mineral negra · cabujón oval');

export const FALLBACK_COSMOS_PIECES: readonly CollectionPiece[] = [
  {
    id: 'anillo-cosmos',
    name: 'Anillo Cosmos',
    specs: whiteSpecs,
    image: '/images/shopify-demo/joyeria/anillo-fondo-blanco.webp',
    width: 896,
    height: 896,
    price: '$560.000',
    pricePrefix: 'DESDE',
    priceNote: 'Valor final sujeto a definición bespoke',
    perspectives: [
      {
        src: '/images/shopify-demo/joyeria/anillo-fondo-blanco.webp',
        alt: 'Anillo Cosmos — Vista 3/4 en plata cepillada y piedra blanca',
        width: 896,
        height: 896,
        className: 'cosmos-stage__img--anillo',
      },
      {
        src: '/images/shopify-demo/joyeria/anillo-perspectiva-2.webp',
        alt: 'Anillo Cosmos — Vista frontal macro de la constelación',
        width: 896,
        height: 896,
        className: 'cosmos-stage__img--anillo',
      },
      {
        src: '/images/shopify-demo/joyeria/anillo-perspectiva-3.webp',
        alt: 'Anillo Cosmos — Vista de perfil en plata 950',
        width: 896,
        height: 896,
        className: 'cosmos-stage__img--anillo',
      },
    ],
    colors: [
      {
        id: 'blanco',
        label: 'Blanco',
        swatch: '#ffffff',
        variantTitle: 'Blanco',
        specs: whiteSpecs,
        perspectives: [
          {
            src: '/images/shopify-demo/joyeria/anillo-fondo-blanco.webp',
            alt: 'Anillo Cosmos — Vista 3/4 en plata cepillada y piedra blanca',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
          {
            src: '/images/shopify-demo/joyeria/anillo-perspectiva-2.webp',
            alt: 'Anillo Cosmos — Vista frontal macro de la constelación',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
          {
            src: '/images/shopify-demo/joyeria/anillo-perspectiva-3.webp',
            alt: 'Anillo Cosmos — Vista de perfil en plata 950',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
        ],
      },
      {
        id: 'negro',
        label: 'Negro',
        swatch: '#171715',
        variantTitle: 'Negro',
        specs: blackSpecs,
        perspectives: [
          {
            src: '/images/shopify-demo/joyeria/anillo-negro-fondo-blanco.webp',
            alt: 'Anillo Cosmos — Vista 3/4 en plata cepillada y piedra negra',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
          {
            src: '/images/shopify-demo/joyeria/anillo-negro-perspectiva-2.webp',
            alt: 'Anillo Cosmos — Vista frontal macro de la constelación en piedra negra',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
          {
            src: '/images/shopify-demo/joyeria/anillo-negro-perspectiva-3.webp',
            alt: 'Anillo Cosmos — Vista de perfil en plata 950 y piedra negra',
            width: 896,
            height: 896,
            className: 'cosmos-stage__img--anillo',
          },
        ],
      },
    ],
  },
];

const CosmosCollection = () => {
  const { pieces, isLoading } = useShopifyCollection('cosmos', FALLBACK_COSMOS_PIECES);

  return (
    <CollectionShowcase
      collectionId="cosmos"
      title="COSMOS"
      titleId="cosmos-collection-title"
      layoutPrefix="cosmos"
      className="accessories-collection cosmos-collection"
      pieces={pieces}
      isLoading={isLoading}
      purchaseMode="request"
      requestConfig={{
        collectionName: 'COSMOS',
        optionLabel: 'COLOR',
        optionAttributeLabel: 'Color seleccionado',
        defaultMaterial: 'AG 950 · CEPILLADO',
        materialAttributeLabel: 'Ag 950 · cepillado',
        commentsLabel: 'COMENTARIOS / TALLA (OPCIONAL)',
        commentsPlaceholder: 'TALLA DE ANILLO O COMENTARIOS...',
        confirmationCopyDetail: 'talla, definición bespoke y despacho',
      }}
    />
  );
};

export default CosmosCollection;
