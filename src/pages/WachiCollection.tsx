import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { catalogImageProps } from '@/lib/catalog-images';
import {
  COLLECTION_REGISTRY,
  preloadResponsiveSources,
  preloadShoppableGalleryCovers,
  useCollectionGridReady,
} from '@/lib/collection-images';
import { Link } from 'react-router-dom';
import { useShopify } from '@/contexts/ShopifyContext';
import { useStageVerticalNav, type VerticalSlideDirection } from '@/hooks/use-stage-vertical-nav';
import { useWachiCollection } from '@/hooks/useWachiCollection';
import {
  formatWachiClp,
  formatWachiDisplayPrice,
  type WachiPiece,
  type WachiSizeOption,
} from '@/lib/shopify/wachiPricing';
import WachiRequestDrawer, { type WachiRequestLineItem } from '@/components/WachiRequestDrawer';
import '@/styles/wachi-collection.css';

const SET_FALLBACK_SIZE_OPTIONS: readonly WachiSizeOption[] = [
  {
    label: 'Compacto — Mesa 140-156 + banquetas 130',
    priceAmount: 3520000,
    priceLabel: formatWachiClp(3520000),
  },
  {
    label: 'Medio — Mesa 157-189 + banquetas 150',
    priceAmount: 3790000,
    priceLabel: formatWachiClp(3790000),
  },
  {
    label: 'Grande — Mesa 190-220 + banquetas 160',
    priceAmount: 4150000,
    priceLabel: formatWachiClp(4150000),
  },
];

const MESA_FALLBACK_SIZE_OPTIONS: readonly WachiSizeOption[] = [
  {
    label: 'Largo entre 140-156 cm Ancho entre 80-120 cm',
    priceAmount: 2190000,
    priceLabel: formatWachiClp(2190000),
  },
  {
    label: 'Largo entre 157-189 cm Ancho entre 80-120 cm',
    priceAmount: 2390000,
    priceLabel: formatWachiClp(2390000),
  },
  {
    label: 'Largo entre 190-220 cm Ancho entre 80-120 cm',
    priceAmount: 2690000,
    priceLabel: formatWachiClp(2690000),
  },
];

const BANQUETA_FALLBACK_SIZE_OPTIONS: readonly WachiSizeOption[] = [
  {
    label: '130 X 45 X 45',
    priceAmount: 590000,
    priceLabel: formatWachiClp(590000),
  },
  {
    label: '150 X 45 X 45',
    priceAmount: 640000,
    priceLabel: formatWachiClp(640000),
  },
  {
    label: '160 X 45 X 45',
    priceAmount: 690000,
    priceLabel: formatWachiClp(690000),
  },
];

export const FALLBACK_WACHI_PIECES: readonly WachiPiece[] = [
  {
    shopifyHandle: 'set-wachi',
    name: 'Set',
    description: 'Set en lenga patagónica maciza a medida, terminación en aceite-cera inocuo.',
    image: '/images/shopify-demo/coleccion/wachi-fondo-blanco.png',
    kind: 'ensemble',
    priceAmount: 3520000,
    price: formatWachiDisplayPrice(3520000, SET_FALLBACK_SIZE_OPTIONS),
    sizes: SET_FALLBACK_SIZE_OPTIONS.map((option) => option.label),
    sizeOptions: SET_FALLBACK_SIZE_OPTIONS,
    perspectives: [
      {
        src: '/images/shopify-demo/coleccion/wachi-fondo-blanco.png',
        alt: 'Set WACHI — Conjunto de mesa, sillas y banqueta en Lenga',
        className: 'wachi-stage__img--ensemble',
      },
      {
        src: '/images/shopify-demo/coleccion/wachi-perspectiva-2.png',
        alt: 'Set WACHI — Perspectiva diagonal 3/4 del conjunto completo',
        className: 'wachi-stage__img--ensemble-2',
      },
      {
        src: '/images/shopify-demo/coleccion/wachi-perspectiva-3.png',
        alt: 'Set WACHI — Vista de cabecera del conjunto completo',
        className: 'wachi-stage__img--ensemble-3',
      },
    ],
  },
  {
    shopifyHandle: 'mesa-wachi',
    name: 'Mesa',
    description: 'Mesa en lenga patagónica maciza a medida, terminación en aceite-cera inocuo.',
    image: '/images/shopify-demo/coleccion/mesa-fondo-blanco.png',
    kind: 'table',
    priceAmount: 2190000,
    price: formatWachiDisplayPrice(2190000, MESA_FALLBACK_SIZE_OPTIONS),
    sizes: MESA_FALLBACK_SIZE_OPTIONS.map((option) => option.label),
    sizeOptions: MESA_FALLBACK_SIZE_OPTIONS,
    perspectives: [
      {
        src: '/images/shopify-demo/coleccion/mesa-fondo-blanco.png',
        alt: 'Mesa WACHI — Vista frontal',
        className: '',
      },
      {
        src: '/images/shopify-demo/coleccion/mesa-perspectiva-2.png',
        alt: 'Mesa WACHI — Perspectiva diagonal 3/4',
        className: 'wachi-stage__img--perspective-2',
      },
      {
        src: '/images/shopify-demo/coleccion/mesa-perspectiva-3.png',
        alt: 'Mesa WACHI — Vista de cabecera',
        className: 'wachi-stage__img--perspective-3',
      },
    ],
  },
  {
    shopifyHandle: 'silla-wachi',
    name: 'Silla',
    description: 'Silla en lenga patagónica maciza, terminación en aceite-cera inocuo.',
    image: '/images/shopify-demo/coleccion/silla-fondo-blanco.png',
    kind: 'chair',
    priceAmount: 270000,
    price: formatWachiDisplayPrice(270000),
    perspectives: [
      {
        src: '/images/shopify-demo/coleccion/silla-fondo-blanco.png',
        alt: 'Silla WACHI — Vista lateral en Lenga',
        className: 'wachi-stage__img--chair',
      },
      {
        src: '/images/shopify-demo/coleccion/silla-perspectiva-2.png',
        alt: 'Silla WACHI — Perspectiva frontal 3/4',
        className: 'wachi-stage__img--chair',
      },
      {
        src: '/images/shopify-demo/coleccion/silla-perspectiva-3.png',
        alt: 'Silla WACHI — Perspectiva posterior 3/4',
        className: 'wachi-stage__img--chair',
      },
    ],
  },
  {
    shopifyHandle: 'banqueta-wachi',
    name: 'Banqueta',
    description: 'Banqueta en lenga patagónica maciza a medida, terminación en aceite-cera inocuo.',
    image: '/images/shopify-demo/coleccion/banqueta-fondo-blanco.png',
    kind: 'bench',
    priceAmount: 590000,
    price: formatWachiDisplayPrice(590000, BANQUETA_FALLBACK_SIZE_OPTIONS),
    sizes: BANQUETA_FALLBACK_SIZE_OPTIONS.map((option) => option.label),
    sizeOptions: BANQUETA_FALLBACK_SIZE_OPTIONS,
    perspectives: [
      {
        src: '/images/shopify-demo/coleccion/banqueta-fondo-blanco.png',
        alt: 'Banqueta WACHI — Vista frontal en Lenga',
        className: 'wachi-stage__img--bench',
      },
      {
        src: '/images/shopify-demo/coleccion/banqueta-perspectiva-2.png',
        alt: 'Banqueta WACHI — Perspectiva diagonal 3/4',
        className: 'wachi-stage__img--bench-2',
      },
      {
        src: '/images/shopify-demo/coleccion/banqueta-perspectiva-3.png',
        alt: 'Banqueta WACHI — Vista de cabecera',
        className: 'wachi-stage__img--bench-3',
      },
    ],
  },
];

const yeezySpring = {
  type: 'spring',
  stiffness: 240,
  damping: 30,
  mass: 0.9,
} as const;

const stageSlideTransition = {
  duration: 0.42,
  ease: [0.22, 1, 0.36, 1],
} as const;

const WACHI_GRID_SIZES = COLLECTION_REGISTRY.wachi.gridSizes;
const STAGE_IMAGE_SIZES = '(max-width: 850px) 84vw, 44vw';

function preloadPiecePerspectives(piece: WachiPiece) {
  void preloadResponsiveSources(
    piece.perspectives.map((perspective) => perspective.src),
    STAGE_IMAGE_SIZES,
    'high',
  );
}

function preloadNeighbourPieces(pieces: readonly WachiPiece[], index: number) {
  if (pieces.length <= 1) return;
  const next = pieces[(index + 1) % pieces.length];
  const prev = pieces[(index - 1 + pieces.length) % pieces.length];
  if (next) preloadPiecePerspectives(next);
  if (prev && prev.shopifyHandle !== next?.shopifyHandle) preloadPiecePerspectives(prev);
}

const WachiCollection = () => {
  const { cart, isCartOpen, openCart } = useShopify();
  const { pieces } = useWachiCollection(FALLBACK_WACHI_PIECES);
  const mainRef = useRef<HTMLElement | null>(null);
  const [selectedHandle, setSelectedHandle] = useState<string | null>(null);
  const [slideDirection, setSlideDirection] = useState<VerticalSlideDirection>(0);
  const [perspectiveIndex, setPerspectiveIndex] = useState(0);
  const [isSizePickerOpen, setIsSizePickerOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [isRequestDrawerOpen, setIsRequestDrawerOpen] = useState(false);
  const [requestItems, setRequestItems] = useState<WachiRequestLineItem[]>([]);
  const shouldReduceMotion = useReducedMotion();

  const stockBagCount = cart?.totalQuantity || 0;

  const handleAddPieceToRequest = (piece: WachiPiece, sizeOption: WachiSizeOption | null) => {
    const sizeLabel = sizeOption?.label ?? null;
    const unitPriceAmount = sizeOption?.priceAmount ?? piece.priceAmount;
    const key = `${piece.shopifyHandle}::${sizeLabel ?? 'default'}`;
    setRequestItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.key === key);
      if (existingIndex === -1) {
        return [
          ...prev,
          {
            key,
            piece,
            selectedSize: sizeLabel,
            unitPriceAmount,
            quantity: 1,
          },
        ];
      }
      return prev.map((item, idx) =>
        idx === existingIndex
          ? { ...item, unitPriceAmount, quantity: item.quantity + 1 }
          : item,
      );
    });
    setIsRequestDrawerOpen(true);
  };

  const handleUpdateRequestItemQuantity = (key: string, delta: number) => {
    setRequestItems((prev) => {
      const next = prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
      if (next.length === 0) {
        setIsRequestDrawerOpen(false);
      }
      return next;
    });
  };

  const galleryUrl = new URLSearchParams(window.location.search).get('demoMode') === 'true' ? '/?demoMode=true' : '/';

  const handleExitToGallery = () => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const gridSources = useMemo(
    () => (pieces.length > 0 ? pieces.map((piece) => piece.image) : []),
    [pieces],
  );
  const perspectiveSources = useMemo(
    () =>
      Array.from(
        new Set(
          pieces.flatMap((piece) =>
            piece.perspectives.slice(1).map((perspective) => perspective.src),
          ),
        ),
      ),
    [pieces],
  );

  const activePiece = pieces.find((piece) => piece.shopifyHandle === selectedHandle) ?? null;

  const isGridReady = useCollectionGridReady({
    gridSources,
    gridSizes: WACHI_GRID_SIZES,
    perspectiveSources,
    perspectiveSizes: STAGE_IMAGE_SIZES,
  });

  useEffect(() => {
    if (!isGridReady) return;
    void preloadShoppableGalleryCovers('low');
  }, [isGridReady]);

  const handleIntentPreloadGallery = () => {
    void preloadShoppableGalleryCovers('high');
  };

  const handleOpenPiece = (handle: string) => {
    const targetIndex = pieces.findIndex((piece) => piece.shopifyHandle === handle);
    const target = targetIndex !== -1 ? pieces[targetIndex] : undefined;
    if (target) {
      preloadPiecePerspectives(target);
      preloadNeighbourPieces(pieces, targetIndex);
    }
    mainRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' as ScrollBehavior });
    setSlideDirection(0);
    setPerspectiveIndex(0);
    setIsSizePickerOpen(false);
    setSelectedSize(null);
    setIsRequestDrawerOpen(false);
    setSelectedHandle(handle);
  };

  const handleClosePiece = () => {
    setSlideDirection(0);
    setPerspectiveIndex(0);
    setIsSizePickerOpen(false);
    setSelectedSize(null);
    setIsRequestDrawerOpen(false);
    setSelectedHandle(null);
  };

  const handleVerticalNavigatePiece = (direction: -1 | 1) => {
    if (!selectedHandle || pieces.length <= 1) return;
    const currentIndex = pieces.findIndex((piece) => piece.shopifyHandle === selectedHandle);
    if (currentIndex === -1) return;
    const nextIndex = (currentIndex + direction + pieces.length) % pieces.length;
    const nextPiece = pieces[nextIndex];
    if (!nextPiece) return;

    preloadPiecePerspectives(nextPiece);
    preloadNeighbourPieces(pieces, nextIndex);
    setSlideDirection(direction);
    setPerspectiveIndex(0);
    setIsSizePickerOpen(false);
    setSelectedSize(null);
    setSelectedHandle(nextPiece.shopifyHandle);
  };

  useStageVerticalNav({
    enabled: Boolean(activePiece) && !isRequestDrawerOpen && !isCartOpen,
    itemCount: pieces.length,
    onNavigate: handleVerticalNavigatePiece,
  });

  const mediaSlideVariants = {
    enter: (dir: VerticalSlideDirection) =>
      dir === 0
        ? { opacity: 1, y: 0 }
        : {
            opacity: 0,
            y: shouldReduceMotion ? 0 : dir > 0 ? '100%' : '-100%',
          },
    center: (dir: VerticalSlideDirection) => ({
      opacity: 1,
      y: 0,
      transition: dir === 0 ? yeezySpring : stageSlideTransition,
    }),
    exit: (dir: VerticalSlideDirection) =>
      dir === 0
        ? { opacity: 0, y: 0, transition: { duration: 0.18, ease: 'easeOut' } }
        : {
            opacity: 0,
            y: shouldReduceMotion ? 0 : dir > 0 ? '-100%' : '100%',
            transition: stageSlideTransition,
          },
  };

  const handlePrevPerspective = () => {
    if (!activePiece) return;
    const total = activePiece.perspectives.length;
    setPerspectiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNextPerspective = () => {
    if (!activePiece) return;
    const total = activePiece.perspectives.length;
    setPerspectiveIndex((prev) => (prev + 1) % total);
  };

  useEffect(() => {
    if (!activePiece && !isRequestDrawerOpen) return;
    const total = activePiece?.perspectives.length ?? 1;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isRequestDrawerOpen) {
          setIsRequestDrawerOpen(false);
        } else if (isSizePickerOpen) {
          setIsSizePickerOpen(false);
        } else {
          handleClosePiece();
        }
      } else if (!isRequestDrawerOpen && activePiece && event.key === 'ArrowLeft') {
        setPerspectiveIndex((prev) => (prev - 1 + total) % total);
      } else if (!isRequestDrawerOpen && activePiece && event.key === 'ArrowRight') {
        setPerspectiveIndex((prev) => (prev + 1) % total);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePiece, isSizePickerOpen, isRequestDrawerOpen]);

  const showPieceOrCheckoutHeader = Boolean(activePiece || isRequestDrawerOpen);
  const isPieceStageLocked = Boolean(activePiece) && !isRequestDrawerOpen;

  return (
    <main
      ref={mainRef}
      className={`wachi-collection${showPieceOrCheckoutHeader ? ' wachi-collection--stage-active' : ''}${
        isPieceStageLocked ? ' wachi-collection--piece-stage' : ''
      }`}
    >
      <header className="wachi-collection__header">
        {isRequestDrawerOpen ? (
          <button
            type="button"
            className="wachi-collection__icon"
            onClick={() => setIsRequestDrawerOpen(false)}
            aria-label="Volver a la pieza WACHI"
          >
            <ChevronLeft size={22} strokeWidth={1.5} />
          </button>
        ) : activePiece ? (
          <button
            type="button"
            className="wachi-collection__icon"
            onClick={handleClosePiece}
            aria-label="Volver a la colección WACHI"
          >
            <ChevronLeft size={22} strokeWidth={1.5} />
          </button>
        ) : (
          <Link
            to={galleryUrl}
            onClick={handleExitToGallery}
            onMouseEnter={handleIntentPreloadGallery}
            onFocus={handleIntentPreloadGallery}
            onTouchStart={handleIntentPreloadGallery}
            className="wachi-collection__icon"
            aria-label="Volver a la galería"
          >
            <ArrowLeft size={23} strokeWidth={1.45} />
          </Link>
        )}

        <Link
          to={galleryUrl}
          onClick={handleExitToGallery}
          onMouseEnter={handleIntentPreloadGallery}
          onFocus={handleIntentPreloadGallery}
          onTouchStart={handleIntentPreloadGallery}
          className={`wachi-collection__wordmark${showPieceOrCheckoutHeader ? ' wachi-collection__wordmark--hidden' : ''}`}
          tabIndex={showPieceOrCheckoutHeader ? -1 : undefined}
        >
          BRUTO Atelier
        </Link>

        {!isRequestDrawerOpen && (
          <button
            type="button"
            className="wachi-collection__icon wachi-collection__bag"
            onClick={openCart}
            aria-label={`Abrir bolsa${stockBagCount ? `, ${stockBagCount} piezas` : ''}`}
          >
            {stockBagCount ? <span className="wachi-collection__bag-count">{stockBagCount}</span> : null}
            <img src="/bag.svg" alt="" aria-hidden="true" className="wachi-collection__bag-img" />
          </button>
        )}
      </header>

      <LayoutGroup>
        <AnimatePresence mode="popLayout">
          {isRequestDrawerOpen ? (
            <motion.div
              key="wachi-checkout-stage"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <WachiRequestDrawer
                open={isRequestDrawerOpen}
                onOpenChange={setIsRequestDrawerOpen}
                piece={activePiece}
                selectedSize={selectedSize}
                onSelectSize={setSelectedSize}
                items={requestItems}
                onUpdateItemQuantity={handleUpdateRequestItemQuantity}
                onClearItems={() => setRequestItems([])}
              />
            </motion.div>
          ) : !activePiece ? (
            <motion.section
              key="wachi-grid"
              className="wachi-collection__content"
              aria-labelledby="wachi-collection-title"
              initial={{ opacity: isGridReady ? 1 : 0 }}
              animate={{ opacity: isGridReady ? 1 : 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <div className="wachi-collection__intro">
                <p>Colección</p>
                <h1 id="wachi-collection-title">WACHI</h1>
              </div>

              <div className="wachi-collection__grid">
                {pieces.map((piece) => (
                  <article
                    key={piece.shopifyHandle}
                    className={`wachi-collection__piece wachi-collection__piece--${piece.kind} wachi-collection__piece--interactive`}
                  >
                    <button
                      type="button"
                      className="wachi-collection__piece-trigger"
                      onMouseEnter={() => preloadPiecePerspectives(piece)}
                      onFocus={() => preloadPiecePerspectives(piece)}
                      onClick={() => handleOpenPiece(piece.shopifyHandle)}
                      aria-label={`Ver ${piece.name}`}
                    >
                      <motion.div
                        layoutId={`wachi-piece-image-${piece.shopifyHandle}`}
                        transition={yeezySpring}
                        className="wachi-collection__image"
                      >
                        <img
                          {...catalogImageProps(piece.image, WACHI_GRID_SIZES, {
                            width: piece.width,
                            height: piece.height,
                          })}
                          alt={piece.name}
                          loading="eager"
                          decoding="sync"
                          fetchPriority="high"
                        />
                      </motion.div>
                      <motion.h2
                        layoutId={`wachi-piece-title-${piece.shopifyHandle}`}
                        transition={yeezySpring}
                      >
                        {piece.name}
                      </motion.h2>
                    </button>
                  </article>
                ))}
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="wachi-stage"
              className="wachi-stage"
              aria-label={`Vista detallada de ${activePiece.name}`}
              data-slide-direction={slideDirection}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <div className="wachi-stage__viewport">
                {activePiece.perspectives.length > 1 && (
                  <motion.button
                    type="button"
                    className="wachi-stage__arrow wachi-stage__arrow--prev"
                    onClick={handlePrevPerspective}
                    aria-label="Perspectiva anterior"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.14, duration: 0.2 }}
                  >
                    <ChevronLeft size={22} strokeWidth={1.6} />
                  </motion.button>
                )}

                <div
                  className={`wachi-stage__media-slot${
                    slideDirection !== 0 ? ' wachi-stage__media-slot--sliding' : ''
                  }`}
                >
                  <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
                    <motion.div
                      key={activePiece.shopifyHandle}
                      layoutId={
                        slideDirection === 0 ? `wachi-piece-image-${activePiece.shopifyHandle}` : undefined
                      }
                      custom={slideDirection}
                      variants={mediaSlideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="wachi-stage__media"
                    >
                      {activePiece.perspectives.map((perspective, idx) => {
                        const isActive = idx === perspectiveIndex;
                        return (
                          <img
                            key={`${perspective.src}-${idx}`}
                            {...catalogImageProps(perspective.src, STAGE_IMAGE_SIZES, {
                              width: perspective.width,
                              height: perspective.height,
                            })}
                            alt={perspective.alt}
                            loading="eager"
                            decoding="sync"
                            aria-hidden={!isActive}
                            className={`wachi-stage__img ${perspective.className ?? ''}${isActive ? '' : ' wachi-stage__img--hidden'}`}
                          />
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {activePiece.perspectives.length > 1 && (
                  <motion.button
                    type="button"
                    className="wachi-stage__arrow wachi-stage__arrow--next"
                    onClick={handleNextPerspective}
                    aria-label="Siguiente perspectiva"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.14, duration: 0.2 }}
                  >
                    <ChevronRight size={22} strokeWidth={1.6} />
                  </motion.button>
                )}
              </div>

              <div className="wachi-stage__info">
                {activePiece.perspectives.length > 1 && (
                  <motion.div
                    className="wachi-stage__dots"
                    role="tablist"
                    aria-label="Perspectivas del producto"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.12, duration: 0.18 }}
                  >
                    {activePiece.perspectives.map((perspective, idx) => (
                      <button
                        key={`${perspective.src}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={idx === perspectiveIndex}
                        aria-label={`Perspectiva ${idx + 1}`}
                        className={`wachi-stage__dot${idx === perspectiveIndex ? ' wachi-stage__dot--active' : ''}`}
                        onClick={() => setPerspectiveIndex(idx)}
                      />
                    ))}
                  </motion.div>
                )}

                <div className="wachi-stage__title-row">
                  <motion.h2
                    layoutId={slideDirection === 0 ? `wachi-piece-title-${activePiece.shopifyHandle}` : undefined}
                    transition={yeezySpring}
                    className="wachi-stage__title"
                  >
                    {activePiece.sizes && isSizePickerOpen ? 'Medida:' : activePiece.name}
                  </motion.h2>

                  <AnimatePresence>
                    {activePiece.sizes && isSizePickerOpen && (
                      <motion.button
                        key="close-sizes"
                        type="button"
                        className="wachi-stage__close-sizes"
                        onClick={() => setIsSizePickerOpen(false)}
                        aria-label="Cerrar selector de medidas"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                      >
                        <X size={18} strokeWidth={1.6} />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                {!isSizePickerOpen && (
                  <motion.p
                    className="wachi-stage__description"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.12, duration: 0.2 }}
                  >
                    {activePiece.description}
                  </motion.p>
                )}

                <motion.p
                  className="wachi-stage__price"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.14, duration: 0.2 }}
                >
                  {activePiece.price}
                </motion.p>

                <AnimatePresence mode="wait" initial={false}>
                  {activePiece.sizeOptions?.length && isSizePickerOpen ? (
                    <motion.div
                      key="size-picker"
                      className="wachi-stage__sizes"
                      role="radiogroup"
                      aria-label="Seleccionar dimensiones"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      {activePiece.sizeOptions.map((option) => {
                        const isSelected = selectedSize === option.label;
                        return (
                          <button
                            key={option.label}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`wachi-stage__size-option${isSelected ? ' wachi-stage__size-option--selected' : ''}`}
                            onClick={() => {
                              setSelectedSize(option.label);
                              setIsSizePickerOpen(false);
                              handleAddPieceToRequest(activePiece, option);
                            }}
                          >
                            <span className="wachi-stage__size-label">{option.label}</span>
                            <span className="wachi-stage__size-price">{option.priceLabel}</span>
                          </button>
                        );
                      })}
                    </motion.div>
                  ) : (
                    <motion.button
                      key="add-trigger"
                      type="button"
                      className="wachi-stage__inquire-btn"
                      aria-label={`Solicitar ${activePiece.name}`}
                      onClick={() => {
                        if (activePiece.sizeOptions?.length) {
                          setIsSizePickerOpen(true);
                        } else {
                          handleAddPieceToRequest(activePiece, null);
                        }
                      }}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      {activePiece.sizeOptions?.length ? 'ELEGIR MEDIDAS Y SOLICITAR' : 'SOLICITAR PIEZA'}
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </main>
  );
};

export default WachiCollection;
