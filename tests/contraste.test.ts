import { describe, expect, it } from "vitest";
import { TOKENS_DISENO as t } from "@/lib/diseno/tokens";

function luminancia(hex: string): number {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contraste(a: string, b: string): number {
    const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
}

const paresTexto: Array<[string, string]> = [
    [t.ink, t.fondo], [t.ink, t.surface], [t.muted, t.fondo], [t.muted, t.surface],
    [t.coralTexto, t.fondo], [t.coralTexto, t.surface], [t.navy, t.coral], [t.blanco, t.navy],
    [t.navy, t.sage], [t.exitoTexto, t.exitoBg], [t.avisoTexto, t.avisoBg],
    [t.errorTexto, t.errorBg], [t.infoTexto, t.infoBg],
];
const paresGraficos: Array<[string, string]> = [[t.bordeCampo, t.surface], [t.foco, t.surface], [t.foco, t.fondo]];

describe("contraste WCAG de la paleta SPC", () => {
    it.each(paresTexto)("alcanza 4.5:1 entre %s y %s", (a, b) => {
        expect(contraste(a, b)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(paresGraficos)("alcanza 3:1 para elementos gráficos entre %s y %s", (a, b) => {
        expect(contraste(a, b)).toBeGreaterThanOrEqual(3);
    });

    // Decisión de criterio: el contraste se mide con WCAG en el navegador
    // (scripts/auditoria-contraste-navegador.mjs), que tiene en cuenta el fondo real.
    // Una regla estática sobre el CSS no conoce el fondo y marcaba casos que sí cumplen.
    it("el coral de texto sobre fondo claro cumple 4.5:1 (token coral-texto)", () => {
        expect(contraste(t.coralTexto, t.surface)).toBeGreaterThanOrEqual(4.5);
    });
});