export const TOKENS_DISENO = {
    // Colores principales de marca
    coral: "#F0443A",
    coralTexto: "#C2362D",
    navy: "#0D1B2A",
    sage: "#A7C4A0",
    grisClaro: "#E6E6E6",

    // Colores complementarios de interfaz
    blanco: "#FFFFFF",
    fondo: "#FAFAF9",
    surface: "#FFFFFF",
    surfaceAlt: "#F4F5F4",
    borde: "#D5D9DC",
    bordeCampo: "#8A949C",
    muted: "#65717B",
    ink: "#18232D",
    foco: "#F0443A",

    // Estados y avisos
    // Los valores de marca (iconos, bordes, gráficas) son los de la tabla;
    // el texto usa la variante que cumple contraste sobre su fondo.
    exito: "#16845B",
    exitoTexto: "#0E6B47",
    exitoBg: "#EAF6EF",
    aviso: "#B77912",
    avisoTexto: "#7A4E0A",
    avisoBg: "#FFF4DE",
    error: "#C73535",
    errorTexto: "#C73535",
    errorBg: "#FDECEC",
    info: "#2767B1",
    infoTexto: "#2767B1",
    infoBg: "#EAF2FC",
} as const;

export type TokenDiseno = keyof typeof TOKENS_DISENO;