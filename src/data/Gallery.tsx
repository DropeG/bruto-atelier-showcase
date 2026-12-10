export type Discipline = "arquitectura" | "interiorismo" | "mobiliario" | "independent";
export type MobiliarioType = "coleccion" | "series" | "piezas";

export interface GalleryItem {
    id: number | string;
    discipline: Discipline;
    type?: MobiliarioType;
    title: string;
    thumbnail: string;
    backgroundImage?: string;
    detailImage: string;
    secondaryImage?: string;
    framePhoto?: boolean;
    detailAlt?: string;
    layout?: "single" | "double";
    subtitle?: string;
}

export const galleryItems: GalleryItem[] = [
    {
        id: 1, 
        discipline: "interiorismo",
        title: "bespoke",
        thumbnail: "/images/gallery/01-cocina-bg.webp",
        detailImage: "/images/gallery/01-cocina-detail.webp",
        subtitle: "Antojo de piedra, acero y madera."
    },
    {
        id: 2, 
        discipline: "mobiliario",
        type: "series",
        title: "bespoke",
        thumbnail: "/images/gallery/02-mueble-azul-bg.webp",
        detailImage: "/images/gallery/02-mueble-azul-detail.jpeg",
        framePhoto: true,
        subtitle: "No hay problema alguno, lo ajustamos."
    },
    {
        id: 3, 
        discipline: "mobiliario",
        type: "coleccion",
        title: "WACHI",
        thumbnail: "/images/gallery/03-wachi-bg.webp",
        detailImage: "/images/gallery/03-wachi-detail.webp",
        subtitle: "Nuestra colección en Lenga, la Patagonia nunca estuvo tan cerca."
    },
    {
        id: 4, 
        discipline: "independent",
        title: "bespoke",
        thumbnail: "/images/gallery/04-paisaje-bg.webp",
        detailImage: "/images/gallery/04-paisaje-detail.webp",
        subtitle: "No es magia, lo hacemos aparecer."
    },
    {
        id: 5, 
        discipline: "arquitectura",
        title: "bespoke",
        thumbnail: "/images/gallery/05-casita-arbol-bg.webp",
        detailImage: "/images/gallery/05-casita-arbol-detail.webp",
        framePhoto: true,
        detailAlt: "Cabina elevada entre árboles, con tejuelas y estructura de madera",
        subtitle: "Mallas salmoneras despuntes de obra y tejuelas de un campanario caído, nuestra propuesta."
    },
    {
        id: 6, 
        discipline: "interiorismo",
        title: "bespoke",
        thumbnail: "/images/gallery/06-morar-bg.jpeg",
        detailImage: "/images/gallery/06-morar-detail.webp",
        subtitle: "No es casualidad que distintos materiales hablen un mismo idioma. Nos encanta la diplomacia."
    },
    {
        id: 7, 
        discipline: "mobiliario",
        type: "piezas",
        title: "sabi",
        thumbnail: "/images/gallery/07-sabi-bg.webp",
        detailImage: "/images/gallery/07-sabi-detail.webp",
        subtitle: "Únicos, así de simple."
    },
    {
        id: 8, 
        discipline: "mobiliario",
        type: "piezas",
        title: "formo",
        thumbnail: "/images/gallery/08-formo-bg.webp",
        detailImage: "/images/gallery/08-formo-detail.webp",
        subtitle: "La diferencia radica en los detalles."
    },
    {
        id: 9, 
        discipline: "mobiliario",
        type: "series",
        title: "bespoke",
        thumbnail: "/images/gallery/09-mueble-rojo-thumb.jpeg",
        backgroundImage: "/images/gallery/09-mueble-rojo-bg.webp",
        detailImage: "/images/gallery/09-mueble-rojo-detail.webp",
        subtitle: "¿Y tú, qué pondrás sobre la mesa?"
    },
    {
        id: 10, 
        discipline: "arquitectura",
        title: "bespoke",
        thumbnail: "/images/gallery/10-cabina-bg.jpeg",
        detailImage: "/images/gallery/10-cabina-detail.webp",
        subtitle: "No te imaginas lo que hacemos posible en 1m²."
    }
];
