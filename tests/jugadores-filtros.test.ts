import { describe, expect, it } from "vitest";
import {
    filtrarJugadores,
    paginar,
    urlJugadores,
    type FiltrosJugadores,
} from "@/lib/jugadores/filtros";

const JUGADORES = [
    { nombre: "Ana López", categoria: "primera" as const, nivel: 12 },
    { nombre: "Bruno Ruiz", categoria: "segunda" as const, nivel: 4 },
    { nombre: "ana Martín", categoria: "primera" as const, nivel: 30 },
    { nombre: "Carla Gil", categoria: null, nivel: 0 },
];

const SIN_FILTROS: FiltrosJugadores = { q: "", categoria: "", nivel: 0 };

describe("filtrarJugadores", () => {
    it("sin filtros devuelve todos", () => {
        expect(filtrarJugadores(JUGADORES, SIN_FILTROS)).toHaveLength(4);
    });

    it("busca por nombre sin distinguir mayúsculas", () => {
        const r = filtrarJugadores(JUGADORES, { ...SIN_FILTROS, q: "  ANA " });
        expect(r.map((j) => j.nombre)).toEqual(["Ana López", "ana Martín"]);
    });

    it("filtra por categoría", () => {
        const r = filtrarJugadores(JUGADORES, { ...SIN_FILTROS, categoria: "primera" });
        expect(r).toHaveLength(2);
        expect(r.every((j) => j.categoria === "primera")).toBe(true);
    });

    it("filtra por nivel mínimo", () => {
        const r = filtrarJugadores(JUGADORES, { ...SIN_FILTROS, nivel: 10 });
        expect(r.map((j) => j.nombre)).toEqual(["Ana López", "ana Martín"]);
    });

    it("combina filtros", () => {
        const r = filtrarJugadores(JUGADORES, { q: "ana", categoria: "primera", nivel: 20 });
        expect(r.map((j) => j.nombre)).toEqual(["ana Martín"]);
    });

    it("un jugador sin categoría no aparece al filtrar por categoría", () => {
        const r = filtrarJugadores(JUGADORES, { ...SIN_FILTROS, categoria: "cuarta" });
        expect(r).toEqual([]);
    });
});

describe("paginar", () => {
    const lista = Array.from({ length: 50 }, (_, i) => i + 1);

    it("divide en páginas del tamaño indicado", () => {
        const p = paginar(lista, 1, 24);
        expect(p.items).toHaveLength(24);
        expect(p.totalPaginas).toBe(3);
        expect(p.total).toBe(50);
    });

    it("la última página contiene el resto", () => {
        const p = paginar(lista, 3, 24);
        expect(p.items).toEqual([49, 50]);
        expect(p.pagina).toBe(3);
    });

    it("una página fuera de rango se ajusta a la última", () => {
        expect(paginar(lista, 99, 24).pagina).toBe(3);
    });

    it("una página menor que 1 se ajusta a la primera", () => {
        expect(paginar(lista, 0, 24).pagina).toBe(1);
        expect(paginar(lista, -4, 24).pagina).toBe(1);
    });

    it("un valor no numérico se trata como página 1", () => {
        expect(paginar(lista, Number.NaN, 24).pagina).toBe(1);
    });

    it("una lista vacía tiene una única página vacía", () => {
        const p = paginar([], 1, 24);
        expect(p.items).toEqual([]);
        expect(p.totalPaginas).toBe(1);
        expect(p.total).toBe(0);
    });
});

describe("urlJugadores", () => {
    it("sin filtros ni página devuelve la ruta base", () => {
        expect(urlJugadores(SIN_FILTROS, 1)).toBe("/jugadores");
    });

    it("conserva los filtros y añade la página", () => {
        const url = urlJugadores({ q: "ana", categoria: "primera", nivel: 10 }, 2);
        expect(url).toBe("/jugadores?q=ana&categoria=primera&nivel=10&pagina=2");
    });

    it("codifica correctamente los caracteres especiales", () => {
        const url = urlJugadores({ ...SIN_FILTROS, q: "López Gil" }, 1);
        expect(url).toBe("/jugadores?q=L%C3%B3pez+Gil");
    });
});