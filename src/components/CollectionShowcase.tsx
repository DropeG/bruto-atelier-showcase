import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Loader2, Plus, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { catalogImageProps } from '@/lib/catalog-images';
import {
  COLLECTION_REGISTRY,
  preloadResponsiveSources,
  preloadShoppableGalleryCovers,
  useCollectionGridReady,
  type CollectionId,
} from '@/lib/collection-images';
import { Link } from 'react-router-dom';
import { useShopify } from '@/contexts/ShopifyContext';
import { useStageVerticalNav, type VerticalSlideDirection } from '@/hooks/use-stage-vertical-nav';
import { MOCK_PRODUCTS } from '@/lib/shopify/mockData';
import type { ShopifyProduct } from '@/types/shopify';
import WachiRequestDrawer, {
  parseClpAmount,
  type RequestDrawerConfig,
  type WachiRequestLineItem,
  type WachiRequestPiece,
} from '@/components/WachiRequestDrawer';
import '@/styles/wachi-collection.css';
import '@/styles/accessories-collection.css';

export interface CollectionPerspective {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

export interface CollectionSpec {
  label: string;
  value: string;
}

export interface CollectionColorOption {
  id: string;
  label: string;
  swatch: string;
  variantTitle?: string;
  description?: string;
  specs?: readonly CollectionSpec[];
  perspectives: readonly CollectionPerspective[];
}

export interface CollectionPiece {
  id: string;
  name: string;
  description?: string;
  specs?: readonly CollectionSpec[];
  pricePrefix?: string;
  priceNote?: string;
  image: string;
  width: number;
  height: number;
  price: string;
  perspectives: readonly CollectionPerspective[];
  colors?: readonly CollectionColorOption[];
  shopifyProduct?: ShopifyProduct;
}

interface CollectionShowcaseProps {
  collectionId: Exclude<CollectionId, 'wachi'>;
  title: string;
  subtitle?: string;
  titleId: string;
  layoutPrefix: string;
  className?: string;
  stageSizes?: string;
  pieces: readonly CollectionPiece[];
  isLoading?: boolean;
  purchaseMode?: 'cart' | 'request';
  colorPickerMode?: 'inline' | 'on-add';
  requestConfig?: RequestDrawerConfig;
}

const springTransition = {
  type: 'spring',
  stiffness: 240,
  damping: 30,
  mass: 0.9,
} as const;

const stageSlideTransition = {
  duration: 0.42,
  ease: [0.22, 1, 0.36, 1],
} as const;

const DEFAULT_STAGE_SIZES = '(max-width: 850px) 84vw, 44vw';

function preloadPiecePerspectives(piece: CollectionPiece, stageSizes: string) {
  const sources = Array.from(
    new Set([
      ...piece.perspectives.map((perspective) => perspective.src),
      ...(piece.colors?.flatMap((color) => color.perspectives.map((perspective) => perspective.src)) ?? []),
    ]),
  );
  void preloadResponsiveSources(sources, stageSizes, 'high');
}

function preloadNeighbourPieces(
  pieces: readonly CollectionPiece[],
  index: number,
  stageSizes: string,
) {
  if (pieces.length <= 1) return;
  const next = pieces[(index + 1) % pieces.length];
  const prev = pieces[(index - 1 + pieces.length) % pieces.length];
  if (next) preloadPiecePerspectives(next, stageSizes);
  if (prev && prev.id !== next?.id) preloadPiecePerspectives(prev, stageSizes);
}

function formatClpPrice(amount?: string, fallback?: string): string {
  if (!amount) return fallback ?? '';
  const num = Number(amount);
  if (Number.isNaN(num)) return fallback ?? '';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(num);
}

const CollectionShowcase = ({
  collectionId,
  title,
  subtitle = 'Colección',
  titleId,
  layoutPrefix,
  className = '',
  stageSizes = DEFAULT_STAGE_SIZES,
  pieces,
  isLoading = false,
  purchaseMode = 'cart',
  colorPickerMode = 'inline',
  requestConfig,
}: CollectionShowcaseProps) => {
  const { cart, isCartOpen, openCart, products, addToCart, isCartLoading } = useShopify();
  const mainRef = useRef<HTMLElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [slideDirection, setSlideDirection] = useState<VerticalSlideDirection>(0);
  const [perspectiveIndex, setPerspectiveIndex] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState<string | null>(null);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isRequestDrawerOpen, setIsRequestDrawerOpen] = useState(false);
  const [requestItems, setRequestItems] = useState<WachiRequestLineItem[]>([]);
  const [addStatus, setAddStatus] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const feedbackTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const galleryUrl = new URLSearchParams(window.location.search).get('demoMode') === 'true' ? '/?demoMode=true' : '/';

  const registryConfig = COLLECTION_REGISTRY[collectionId];
  const gridSources = useMemo(
    () => (pieces.length > 0 ? pieces.map((piece) => piece.image) : []),
    [pieces],
  );
  const perspectiveSources = useMemo(
    () =>
      Array.from(
        new Set(
          pieces.flatMap((piece) => [
            ...piece.perspectives.slice(1).map((perspective) => perspective.src),
            ...(piece.colors?.flatMap((color) => color.perspectives.map((perspective) => perspective.src)) ?? []),
          ]),
        ),
      ),
    [pieces],
  );

  const activePiece = pieces.find((piece) => piece.id === selectedId) ?? null;
  const hasColors = Boolean(activePiece?.colors?.length);
  const isOnAddColorMode = colorPickerMode === 'on-add' && hasColors;
  const showInlineColors = hasColors && colorPickerMode === 'inline';
  const showOnAddColorPicker = isOnAddColorMode && isColorPickerOpen;
  const activeColor =
    activePiece?.colors?.find((color) => color.id === selectedColorId) ??
    activePiece?.colors?.[0] ??
    null;
  const activePerspectives = activeColor ? activeColor.perspectives : (activePiece?.perspectives ?? []);
  const activeDescription = activePiece?.shopifyProduct
    ? (activePiece.description ?? '')
    : (activeColor?.description ?? activePiece?.description ?? '');
  const activeSpecs = activeColor?.specs ?? activePiece?.specs ?? null;
  const hasSpecs = Boolean(activeSpecs?.length);

  const activeShopifyProduct = activePiece
    ? activePiece.shopifyProduct ??
      products.find((product) => product.handle === activePiece.id) ??
      MOCK_PRODUCTS.find((product) => product.handle === activePiece.id)
    : undefined;
  const activeVariant = (() => {
    if (!activeShopifyProduct) return undefined;
    const variants = activeShopifyProduct.variants.edges.map((edge) => edge.node);
    if (activeColor) {
      const matchTarget = (activeColor.variantTitle ?? activeColor.label).trim().toLowerCase();
      const matched = variants.find(
        (variant) =>
          variant.title.trim().toLowerCase() === matchTarget ||
          variant.selectedOptions.some((opt) => opt.value.trim().toLowerCase() === matchTarget),
      );
      if (matched) return matched;
    }
    return variants[0];
  })();
  const activeVariantId = activeVariant?.id;
  const activeDisplayTitle = activeShopifyProduct?.title || activePiece?.name || '';
  const activeDisplayPrice = formatClpPrice(
    activeVariant?.price.amount ?? activeShopifyProduct?.priceRange.minVariantPrice.amount,
    activePiece?.price,
  );

  const isGridReady = useCollectionGridReady({
    gridSources,
    gridSizes: registryConfig.gridSizes,
    perspectiveSources,
    perspectiveSizes: stageSizes,
  });

  useEffect(() => {
    if (!isGridReady) return;
    void preloadShoppableGalleryCovers('low');
  }, [isGridReady]);

  const handleIntentPreloadGallery = () => {
    void preloadShoppableGalleryCovers('high');
  };

  const handleExitToGallery = () => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const clearFeedbackTimer = () => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  };

  useEffect(() => () => clearFeedbackTimer(), []);

  const handleOpenPiece = (id: string) => {
    clearFeedbackTimer();
    setAddStatus('idle');
    const targetIndex = pieces.findIndex((piece) => piece.id === id);
    const target = targetIndex !== -1 ? pieces[targetIndex] : undefined;
    if (target) {
      preloadPiecePerspectives(target, stageSizes);
      preloadNeighbourPieces(pieces, targetIndex, stageSizes);
    }
    mainRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' as ScrollBehavior });
    setSlideDirection(0);
    setPerspectiveIndex(0);
    setSelectedColorId(target?.colors?.[0]?.id ?? null);
    setIsColorPickerOpen(false);
    setSelectedId(id);
  };

  const handleClosePiece = () => {
    clearFeedbackTimer();
    setAddStatus('idle');
    setSlideDirection(0);
    setPerspectiveIndex(0);
    setIsRequestDrawerOpen(false);
    setIsColorPickerOpen(false);
    setSelectedColorId(null);
    setSelectedId(null);
  };

  const handleAddPieceToRequest = () => {
    if (!activePiece) return;
    const optionValue = activeColor?.label ?? null;
    const itemImage = activeColor?.perspectives[0]?.src ?? activePiece.image;
    const unitPriceAmount = parseClpAmount(activeDisplayPrice);
    const requestPiece: WachiRequestPiece = {
      name: activeDisplayTitle,
      description: activeDescription,
      image: itemImage,
      kind: 'ring',
      price: activeDisplayPrice,
      priceAmount: unitPriceAmount,
    };
    const key = `${activePiece.id}::${optionValue ?? 'default'}`;
    setRequestItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          piece: requestPiece,
          selectedSize: optionValue,
          unitPriceAmount,
          quantity: 1,
        },
      ];
    });
    setIsRequestDrawerOpen(true);
  };

  const handleUpdateRequestItemQuantity = (key: string, delta: number) => {
    setRequestItems((prev) => {
      const next = prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0);
      if (next.length === 0) {
        setIsRequestDrawerOpen(false);
      }
      return next;
    });
  };

  const handleVerticalNavigatePiece = (direction: -1 | 1) => {
    if (!selectedId || pieces.length <= 1) return;
    const currentIndex = pieces.findIndex((piece) => piece.id === selectedId);
    if (currentIndex === -1) return;
    const nextIndex = (currentIndex + direction + pieces.length) % pieces.length;
    const nextPiece = pieces[nextIndex];
    if (!nextPiece) return;

    clearFeedbackTimer();
    setAddStatus('idle');
    preloadPiecePerspectives(nextPiece, stageSizes);
    preloadNeighbourPieces(pieces, nextIndex, stageSizes);
    setSlideDirection(direction);
    setPerspectiveIndex(0);
    setSelectedColorId(nextPiece.colors?.[0]?.id ?? null);
    setIsColorPickerOpen(false);
    setSelectedId(nextPiece.id);
  };

  useStageVerticalNav({
    enabled: Boolean(activePiece) && !isCartOpen && !isRequestDrawerOpen,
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
      transition: dir === 0 ? springTransition : stageSlideTransition,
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

  const handleAddToCart = async () => {
    if (!activeVariantId || addStatus === 'adding' || isCartLoading) return;
    clearFeedbackTimer();
    setAddStatus('adding');
    const result = await addToCart(activeVariantId, 1);

    if (result.ok) {
      const nextCount = result.data?.totalQuantity ?? (cart?.totalQuantity ?? 0) + 1;
      setAddStatus('added');
      setBagPulseKey((prev) => prev + 1);
      setLiveAnnouncement(`${activeDisplayTitle} agregado a la bolsa. Total: ${nextCount}.`);
      feedbackTimerRef.current = window.setTimeout(() => {
        setAddStatus('idle');
        feedbackTimerRef.current = null;
      }, 1400);
      return;
    }

    setAddStatus('error');
    setLiveAnnouncement('No fue posible agregar la pieza a la bolsa.');
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddStatus('idle');
      feedbackTimerRef.current = null;
    }, 2200);
  };

  const handlePrevPerspective = () => {
    if (!activePiece || activePerspectives.length <= 1) return;
    const total = activePerspectives.length;
    setPerspectiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNextPerspective = () => {
    if (!activePiece || activePerspectives.length <= 1) return;
    const total = activePerspectives.length;
    setPerspectiveIndex((prev) => (prev + 1) % total);
  };

  useEffect(() => {
    if ((!activePiece && !isRequestDrawerOpen) || isCartOpen) return;
    const total = activePerspectives.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isRequestDrawerOpen) {
          setIsRequestDrawerOpen(false);
        } else if (isColorPickerOpen) {
          setIsColorPickerOpen(false);
        } else {
          handleClosePiece();
        }
      } else if (!isRequestDrawerOpen && total > 1 && event.key === 'ArrowLeft') {
        setPerspectiveIndex((prev) => (prev - 1 + total) % total);
      } else if (!isRequestDrawerOpen && total > 1 && event.key === 'ArrowRight') {
        setPerspectiveIndex((prev) => (prev + 1) % total);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePiece, activePerspectives.length, isCartOpen, isColorPickerOpen, isRequestDrawerOpen]);

  const isSinglePiece = pieces.length === 1;
  const pieceParity = pieces.length % 2 === 0 ? 'even' : 'odd';
  const showPieceOrCheckoutHeader = Boolean(activePiece || isRequestDrawerOpen);
  const isPieceStageLocked = Boolean(activePiece) && !isRequestDrawerOpen;

  return (
    <main
      ref={mainRef}
      className={`wachi-collection ${className}${
        showPieceOrCheckoutHeader ? ' wachi-collection--stage-active' : ''
      }${isPieceStageLocked ? ' wachi-collection--piece-stage' : ''}`}
    >
      <header className="wachi-collection__header">
        {isRequestDrawerOpen ? (
          <button
            type="button"
            className="wachi-collection__icon"
            onClick={() => setIsRequestDrawerOpen(false)}
            aria-label={`Volver a la pieza ${title}`}
          >
            <ChevronLeft size={22} strokeWidth={1.5} />
          </button>
        ) : activePiece ? (
          <button
            type="button"
            className="wachi-collection__icon"
            onClick={handleClosePiece}
            aria-label={`Volver a la colección ${title}`}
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
            aria-label={`Abrir bolsa${cart?.totalQuantity ? `, ${cart.totalQuantity} piezas` : ''}`}
          >
            {bagPulseKey > 0 && !shouldReduceMotion ? (
              <motion.div
                key={`bag-pulse-${bagPulseKey}`}
                className="wachi-collection__bag-pulse"
                initial={{ scale: 0.7, opacity: 0.55 }}
                animate={{ scale: 1.85, opacity: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
              />
            ) : null}
            {cart?.totalQuantity ? (
              <motion.span
                key={`bag-count-${bagPulseKey}-${cart.totalQuantity}`}
                className="wachi-collection__bag-count"
                initial={bagPulseKey > 0 && !shouldReduceMotion ? { scale: 0.65, opacity: 0.6 } : false}
                animate={bagPulseKey > 0 && !shouldReduceMotion ? { scale: [0.65, 1.38, 0.94, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              >
                {cart.totalQuantity}
              </motion.span>
            ) : null}
            <motion.div
              key={`bag-icon-${bagPulseKey}`}
              className="wachi-collection__bag-icon"
              animate={bagPulseKey > 0 && !shouldReduceMotion ? { y: [0, -4, 0], scale: [1, 1.15, 1] } : undefined}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <img src="/bag.svg" alt="" aria-hidden="true" className="wachi-collection__bag-img" />
            </motion.div>
          </button>
        )}
      </header>

      <LayoutGroup>
        <AnimatePresence mode="popLayout">
          {isRequestDrawerOpen ? (
            <motion.div
              key={`${layoutPrefix}-checkout-stage`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <WachiRequestDrawer
                open={isRequestDrawerOpen}
                onOpenChange={setIsRequestDrawerOpen}
                piece={null}
                selectedSize={activeColor?.label ?? null}
                onSelectSize={() => {}}
                items={requestItems}
                onUpdateItemQuantity={handleUpdateRequestItemQuantity}
                onClearItems={() => setRequestItems([])}
                collectionName={requestConfig?.collectionName ?? title}
                optionLabel={requestConfig?.optionLabel}
                optionAttributeLabel={requestConfig?.optionAttributeLabel}
                defaultMaterial={requestConfig?.defaultMaterial}
                materialAttributeLabel={requestConfig?.materialAttributeLabel}
                commentsLabel={requestConfig?.commentsLabel}
                commentsPlaceholder={requestConfig?.commentsPlaceholder}
                confirmationCopyDetail={requestConfig?.confirmationCopyDetail}
              />
            </motion.div>
          ) : !activePiece ? (
            <motion.section
              key={`${layoutPrefix}-grid`}
              className="wachi-collection__content"
              data-piece-count={pieces.length}
              data-piece-parity={pieceParity}
              aria-labelledby={titleId}
              initial={{ opacity: isGridReady ? 1 : 0 }}
              animate={{ opacity: isGridReady ? 1 : 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <div className="wachi-collection__intro">
                <p>{subtitle}</p>
                <h1 id={titleId}>{title}</h1>
              </div>

              <div
                className={`wachi-collection__grid${isSinglePiece ? ' wachi-collection__grid--single' : ''}`}
                data-piece-count={pieces.length}
                data-piece-parity={pieceParity}
                aria-busy={isLoading && pieces.length === 0 ? true : undefined}
              >
                {pieces.map((piece) => {
                  const shopifyPiece =
                    piece.shopifyProduct ??
                    products.find((product) => product.handle === piece.id) ??
                    MOCK_PRODUCTS.find((product) => product.handle === piece.id);
                  const displayTitle = shopifyPiece?.title || piece.name;
                  return (
                    <article
                      key={piece.id}
                      className={`wachi-collection__piece wachi-collection__piece--${piece.id} wachi-collection__piece--interactive`}
                    >
                      <button
                        type="button"
                        className="wachi-collection__piece-trigger"
                        onMouseEnter={() => preloadPiecePerspectives(piece, stageSizes)}
                        onFocus={() => preloadPiecePerspectives(piece, stageSizes)}
                        onClick={() => handleOpenPiece(piece.id)}
                        aria-label={`Ver ${displayTitle}`}
                      >
                        <motion.div
                          layoutId={`${layoutPrefix}-piece-image-${piece.id}`}
                          transition={springTransition}
                          className="wachi-collection__image"
                        >
                          <img
                            {...catalogImageProps(piece.image, registryConfig.gridSizes, {
                              width: piece.width,
                              height: piece.height,
                            })}
                            alt={displayTitle}
                            loading="eager"
                            decoding="sync"
                            fetchPriority="high"
                          />
                        </motion.div>
                        <motion.h2
                          layoutId={`${layoutPrefix}-piece-title-${piece.id}`}
                          transition={springTransition}
                        >
                          {displayTitle}
                        </motion.h2>
                      </button>
                    </article>
                  );
                })}
              </div>
            </motion.section>
          ) : (
            <motion.section
              key={`${layoutPrefix}-stage`}
              className={`wachi-stage${hasSpecs ? ' wachi-stage--with-specs' : ''}`}
              aria-label={`Vista detallada de ${activePiece.name}`}
              data-slide-direction={slideDirection}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <div className="wachi-stage__viewport">
                {activePerspectives.length > 1 && (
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
                      key={activePiece.id}
                      layoutId={
                        slideDirection === 0 ? `${layoutPrefix}-piece-image-${activePiece.id}` : undefined
                      }
                      custom={slideDirection}
                      variants={mediaSlideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="wachi-stage__media"
                    >
                      {activePerspectives.map((perspective, idx) => {
                        const isActive = idx === perspectiveIndex;
                        return (
                          <img
                            key={`${perspective.src}-${idx}`}
                            {...catalogImageProps(perspective.src, stageSizes, {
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

                {activePerspectives.length > 1 && (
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
                {activePerspectives.length > 1 && (
                  <motion.div
                    className="wachi-stage__dots"
                    role="tablist"
                    aria-label="Perspectivas del producto"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.12, duration: 0.18 }}
                  >
                    {activePerspectives.map((perspective, idx) => (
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
                    layoutId={slideDirection === 0 ? `${layoutPrefix}-piece-title-${activePiece.id}` : undefined}
                    transition={springTransition}
                    className="wachi-stage__title"
                  >
                    {showOnAddColorPicker ? 'Color:' : activeDisplayTitle}
                  </motion.h2>

                  <AnimatePresence>
                    {showOnAddColorPicker ? (
                      <motion.button
                        key="close-colors"
                        type="button"
                        className="wachi-stage__close-sizes"
                        onClick={() => setIsColorPickerOpen(false)}
                        aria-label="Cerrar selector de color"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                      >
                        <X size={18} strokeWidth={1.6} />
                      </motion.button>
                    ) : null}
                  </AnimatePresence>
                </div>

                {showInlineColors && activePiece.colors ? (
                  <motion.div
                    className="wachi-stage__colors wachi-stage__colors--inline"
                    role="radiogroup"
                    aria-label="Color"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.1, duration: 0.18, ease: 'easeOut' }}
                  >
                    {activePiece.colors.map((color) => {
                      const isSelected = activeColor?.id === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={color.label}
                          title={color.label}
                          className={`wachi-stage__color-swatch${isSelected ? ' wachi-stage__color-swatch--selected' : ''}`}
                          style={{ backgroundColor: color.swatch }}
                          onClick={() => {
                            setSelectedColorId(color.id);
                            setPerspectiveIndex((prev) =>
                              Math.min(prev, Math.max(0, color.perspectives.length - 1)),
                            );
                          }}
                        />
                      );
                    })}
                  </motion.div>
                ) : null}

                {!showOnAddColorPicker && hasSpecs && activeSpecs ? (
                  <motion.dl
                    className="wachi-stage__specs"
                    aria-label={`Especificaciones de ${activeDisplayTitle}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.12, duration: 0.2 }}
                  >
                    {activeSpecs.map((spec) => (
                      <div key={spec.label} className="wachi-stage__spec-row">
                        <dt className="wachi-stage__spec-label">{spec.label}</dt>
                        <dd className="wachi-stage__spec-value">{spec.value}</dd>
                      </div>
                    ))}
                  </motion.dl>
                ) : !showOnAddColorPicker && activeDescription ? (
                  <motion.p
                    className="wachi-stage__description"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.12, duration: 0.2 }}
                  >
                    {activeDescription}
                  </motion.p>
                ) : null}

                <motion.div
                  className={`wachi-stage__price-block${activePiece.priceNote ? ' wachi-stage__price-block--with-note' : ''}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.14, duration: 0.2 }}
                >
                  <p className="wachi-stage__price">
                    {activePiece.pricePrefix ? (
                      <span className="wachi-stage__price-prefix">{activePiece.pricePrefix}</span>
                    ) : null}
                    <span className="wachi-stage__price-amount">{activeDisplayPrice}</span>
                  </p>
                  {activePiece.priceNote ? (
                    <p className="wachi-stage__price-note">{activePiece.priceNote}</p>
                  ) : null}
                </motion.div>

                <AnimatePresence initial={false}>
                  {showOnAddColorPicker && activePiece.colors ? (
                    <motion.div
                      key="color-picker"
                      className="wachi-stage__color-picker"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      {activeColor ? (
                        <p className="wachi-stage__color-name">{activeColor.label}</p>
                      ) : null}

                      <div
                        className="wachi-stage__colors"
                        role="radiogroup"
                        aria-label="Seleccionar color"
                      >
                        {activePiece.colors.map((color) => {
                          const isSelected = activeColor?.id === color.id;
                          return (
                            <button
                              key={color.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={color.label}
                              title={color.label}
                              className={`wachi-stage__color-swatch${isSelected ? ' wachi-stage__color-swatch--selected' : ''}`}
                              style={{ backgroundColor: color.swatch }}
                              onClick={() => {
                                setSelectedColorId(color.id);
                                setPerspectiveIndex((prev) =>
                                  Math.min(prev, Math.max(0, color.perspectives.length - 1)),
                                );
                              }}
                            />
                          );
                        })}
                      </div>

                      <div className="wachi-stage__color-confirm-wrap">
                        <button
                          type="button"
                          className={`wachi-stage__inquire-btn wachi-stage__color-confirm${
                            addStatus === 'added'
                              ? ' wachi-stage__color-confirm--added'
                              : addStatus === 'error'
                                ? ' wachi-stage__color-confirm--error'
                                : ''
                          }`}
                          aria-label={
                            purchaseMode === 'request'
                              ? `Solicitar ${activeDisplayTitle} ${activeColor?.label ?? ''}`.trim()
                              : `Agregar ${activeDisplayTitle} ${activeColor?.label ?? ''} a la bolsa`.trim()
                          }
                          disabled={
                            purchaseMode === 'request'
                              ? false
                              : addStatus === 'adding' || isCartLoading || !activeVariantId
                          }
                          onClick={() => {
                            if (purchaseMode === 'request') {
                              handleAddPieceToRequest();
                              return;
                            }
                            void handleAddToCart();
                          }}
                        >
                          {addStatus === 'adding'
                            ? 'AGREGANDO...'
                            : addStatus === 'added'
                              ? 'AGREGADO'
                              : addStatus === 'error'
                                ? 'NO SE PUDO AGREGAR'
                                : purchaseMode === 'request'
                                  ? 'SOLICITAR'
                                  : 'AGREGAR'}
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="add-trigger"
                      className="wachi-stage__add-wrap"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14, ease: 'easeOut' }}
                    >
                      <motion.button
                        type="button"
                        className={`wachi-stage__add${
                          addStatus === 'adding'
                            ? ' wachi-stage__add--adding'
                            : addStatus === 'added'
                              ? ' wachi-stage__add--added'
                              : addStatus === 'error'
                                ? ' wachi-stage__add--error'
                                : ''
                        }`}
                        aria-label={
                          isOnAddColorMode
                            ? `Seleccionar color de ${activeDisplayTitle}`
                            : purchaseMode === 'request'
                              ? hasColors && activeColor
                                ? `Solicitar ${activeDisplayTitle} ${activeColor.label}`
                                : `Solicitar ${activeDisplayTitle}`
                              : addStatus === 'added'
                                ? `${activeDisplayTitle} agregado a la bolsa`
                                : hasColors && activeColor
                                  ? `Agregar ${activeDisplayTitle} ${activeColor.label} a la bolsa`
                                  : `Agregar ${activeDisplayTitle}`
                        }
                        disabled={
                          isOnAddColorMode || purchaseMode === 'request'
                            ? false
                            : addStatus === 'adding' || isCartLoading || !activeVariantId
                        }
                        onClick={() => {
                          if (isOnAddColorMode) {
                            setIsColorPickerOpen(true);
                            return;
                          }
                          if (purchaseMode === 'request') {
                            handleAddPieceToRequest();
                            return;
                          }
                          void handleAddToCart();
                        }}
                        initial={{ opacity: 0, y: 4 }}
                        animate={
                          addStatus === 'added' && !shouldReduceMotion
                            ? { opacity: 1, y: 0, scale: [1, 1.12, 1] }
                            : { opacity: 1, y: 0, scale: 1 }
                        }
                        exit={{ opacity: 0 }}
                        transition={
                          addStatus === 'added'
                            ? { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                            : { delay: 0.18, duration: 0.2 }
                        }
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {addStatus === 'adding' ? (
                            <motion.span
                              key="adding"
                              className="wachi-stage__add-glyph"
                              initial={{ opacity: 0, scale: 0.75 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.75 }}
                              transition={{ duration: 0.15 }}
                            >
                              <Loader2 size={18} strokeWidth={1.6} className="wachi-stage__add-spinner" />
                            </motion.span>
                          ) : addStatus === 'added' ? (
                            <motion.span
                              key="added"
                              className="wachi-stage__add-glyph"
                              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            >
                              <Check size={18} strokeWidth={2} />
                            </motion.span>
                          ) : (
                            <motion.span
                              key="idle"
                              className="wachi-stage__add-glyph"
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.15 }}
                            >
                              <Plus size={20} strokeWidth={1.5} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>

                      <AnimatePresence>
                        {addStatus === 'added' ? (
                          <motion.span
                            key="status-added"
                            className="wachi-stage__add-status"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -2 }}
                            transition={{ duration: 0.2 }}
                          >
                            Agregado
                          </motion.span>
                        ) : addStatus === 'error' ? (
                          <motion.span
                            key="status-error"
                            className="wachi-stage__add-status wachi-stage__add-status--error"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            No se pudo agregar
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>

                <span className="sr-only" aria-live="polite">
                  {liveAnnouncement}
                </span>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </main>
  );
};

export default CollectionShowcase;
