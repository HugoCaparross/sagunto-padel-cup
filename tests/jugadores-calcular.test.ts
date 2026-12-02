import { describe, expect, it } from "vitest";
import { calcularFilasJugadores, type PerfilCalculo } from "@/lib/jugadores/calcular";
import type { RegistroPartido, RegistroPuntos } from "@/lib/ranking/calcular";
import type { Categoria, Ronda } from "@/lib/constantes";

const RONDA = "campeon" as Ronda;

function punto(clave: string, pruebaId: string, puntos: number, fecha: string, categoria: Categoria = "primera"): RegistroPuntos {
    return { clave, pruebaId, fecha, categoria, ronda: RONDA, puntos };
}

function partido(clave: string, ganado: boolean, fecha = "2026-09-13", categoria: Categoria = "primera"): RegistroPartido {
    return { clave, fecha, categoria, ganado };
}

function perfiles(entradas: [string, PerfilCalculo][]): Map<string, PerfilCalculo> {
    return new Map(entradas);
}

describe("calcularFilasJugadores", () => {
    it("no incluye jugadores sin perfil público", () => {
        const filas = calcularFilasJugadores({
            puntos: [punto("a", "p1", 50, "2026-09-13"), punto("b", "p1", 80, "2026-09-13")],
            partidos: [],
            perfiles: perfiles([
                ["a", { nombre: "Ana", visible: true, fotoPath: null }],
                ["b", { nombre: "Bruno", visible: false, fotoPath: null }],
            ]),
        });
        expect(filas.map((f) => f.jugador_id)).toEqual(["a"]);
    });

    it("suma los puntos y cuenta las pruebas distintas", () => {
        const filas = calcularFilasJugadores({
            puntos: [
                punto("a", "p1", 50, "2026-09-13"),
                punto("a", "p1", 20, "2026-09-13"),
                punto("a", "p2", 30, "2026-11-15"),
            ],
            partidos: [],
            perfiles: perfiles([["a", { nombre: "Ana", visible: true, fotoPath: null }]]),
        });
        expect(filas[0].puntos).toBe(100);
        expect(filas[0].pruebas).toBe(2);
    });

    it("calcula partidos, victorias y porcentaje de victorias", () => {
        const filas = calcularFilasJugadores({
            puntos: [],
            partidos: [partido("a", true), partido("a", true), partido("a", true), partido("a", false)],
            perfiles: perfiles([["a", { nombre: "Ana", visible: true, fotoPath: null }]]),
        });
        expect(filas[0].partidos).toBe(4);
        expect(filas[0].victorias).toBe(3);
        expect(filas[0].porcentaje_victorias).toBe(75);
    });

    it("sin partidos el porcentaje de victorias es 0", () => {
        const filas = calcularFilasJugadores({
            puntos: [],
            partidos: [],
            perfiles: perfiles([["a", { nombre: "Ana", visible: true, fotoPath: null }]]),
        });
        expect(filas[0].porcentaje_victorias).toBe(0);
        expect(filas[0].puntos).toBe(0);
    });

    it("la categoría es la del resultado más reciente", () => {
        const filas = calcularFilasJugadores({
            puntos: [
                punto("a", "p1", 50, "2026-09-13", "tercera"),
                punto("a", "p2", 30, "2026-11-15", "segunda"),
                punto("a", "p3", 10, "2026-10-01", "primera"),
            ],
            partidos: [],
            perfiles: perfiles([["a", { nombre: "Ana", visible: true, fotoPath: null }]]),
        });
        expect(filas[0].categoria).toBe("segunda");
    });

    it("genera slug y conserva la foto y el nombre", () => {
        const filas = calcularFilasJugadores({
            puntos: [],
            partidos: [],
            perfiles: perfiles([["a", { nombre: "Ana López", visible: true, fotoPath: "fotos/a.jpg" }]]),
        });
        expect(filas[0].nombre).toBe("Ana López");
        expect(filas[0].foto_path).toBe("fotos/a.jpg");
        expect(filas[0].slug).toMatch(/^ana-lopez/);
    });

    it("el nivel y el progreso están dentro de rangos válidos", () => {
        const filas = calcularFilasJugadores({
            puntos: [punto("a", "p1", 300, "2026-09-13")],
            partidos: [partido("a", true), partido("a", false)],
            perfiles: perfiles([["a", { nombre: "Ana", visible: true, fotoPath: null }]]),
        });
        expect(filas[0].nivel).toBeGreaterThanOrEqual(0);
        expect(filas[0].progreso).toBeGreaterThanOrEqual(0);
        expect(filas[0].progreso).toBeLessThanOrEqual(1);
    });

    it("un jugador con perfil público y sin historial aparece con ceros", () => {
        const filas = calcularFilasJugadores({
            puntos: [],
            partidos: [],
            perfiles: perfiles([["a", { nombre: "Dani", visible: true, fotoPath: null }]]),
        });
        expect(filas).toHaveLength(1);
        expect(filas[0].pruebas).toBe(0);
        expect(filas[0].categoria).toBeNull();
    });
});