import { motion } from "framer-motion";
import Navigation from "@/components/Navigation";
import heroDesktop from "/images/hero/hero.webp"
import heroMobile from "/images/hero/hero-mobile.webp"

interface HeroSectionProps {
  onOpenNosotros?: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({ onOpenNosotros }) => {
  return (
    <div className="md:snap-start md:snap-always relative w-full h-[100svh] md:h-screen overflow-hidden">
      <Navigation position="absolute" />
      {/* Background Image */}
      <div className="absolute inset-0 w-full h-full">
        <picture className="w-full h-full block">
          <source 
            media="(max-width: 767px)"
            srcSet={heroMobile}
          />
          <img
            src={heroDesktop}
            alt="Luxury furniture in minimalist interior"
            className="w-full h-full object-cover object-[right_center] absolute inset-0"
            style={{ 
              objectPosition: 'right center',
              filter: 'blur(0px)',
              transition: 'filter 0.5s ease-out'
            }}
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-foreground/20" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full section-padding hero-content">
        <motion.button
          type="button"
          onClick={onOpenNosotros}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="text-center hero-title transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none group cursor-pointer notranslate"
          aria-label="Ver sobre Nosotros - BRUTO Atelier"
          translate="no"
        >
          <h2 className="font-serif text-5xl md:text-7xl lg:text-8xl text-primary-foreground font-medium tracking-wide mb-4 group-hover:text-white transition-colors notranslate" translate="no">
            BRUTO
          </h2>
          <p className="font-serif text-2xl md:text-3xl lg:text-4xl text-primary-foreground/90 italic font-normal group-hover:text-white transition-colors notranslate" translate="no">
            Atelier
          </p>
        </motion.button>

      </div>
      <style>{`
        body.menu-open .hero-content,
        html.menu-open .hero-content {
          display: none !important;
        }
      `}</style>
    </div>
  );
};

export default HeroSection;
