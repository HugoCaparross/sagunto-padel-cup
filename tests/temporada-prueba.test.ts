import { describe, expect, it } from "vitest";
import { esquemaCrearPrueba } from "@/lib/validadores/prueba";
import {
    fechaEnTemporadaCerrada,
    MENSAJE_TEMPORADA_CERRADA,
    rangoPermitidoEnTemporada,
} from "@/lib/pruebas/temporada";

const base = {
    nombre: "Prueba de temporada",
    horaInicio: "09:00",
    horaFin: "13:00",
    sede: "Club Sagunto",
    precioCentimos: 2500,
    esMaster: false,
    categorias: ["segunda"],
    plazasMaximas: 24,
};

describe("regla de temporada: meses sin pruebas", () => {
    it.each([
        ["junio", "2027-06-12", "2027-06-13"],
        ["julio", "2027-07-10", "2027-07-11"],
        ["agosto", "2027-08-28", "2027-08-29"],
    ])("rechaza una prueba que empieza en %s", (_mes, inicio, fin) => {
        expect(rangoPermitidoEnTemporada(inicio, fin)).toBe(false);
        expect(fechaEnTemporadaCerrada(inicio)).toBe(true);
    });

    it("rechaza un rango que empieza en mayo y termina en junio", () => {
        expect(rangoPermitidoEnTemporada("2027-05-31", "2027-06-01")).toBe(false);
    });

    it("rechaza un rango que empieza en julio y termina en agosto", () => {
        expect(rangoPermitidoEnTemporada("2027-07-31", "2027-08-01")).toBe(false);
    });

    it("rechaza el rango completo de un año que cruza el verano", () => {
        expect(rangoPermitidoEnTemporada("2027-06-01", "2027-08-31")).toBe(false);
    });

    it.each([
        ["septiembre", "2026-09-12", "2026-09-13"],
        ["octubre", "2026-10-10", "2026-10-11"],
        ["noviembre", "2026-11-14", "2026-11-15"],
        ["diciembre", "2026-12-05", "2026-12-06"],
        ["enero", "2027-01-23", "2027-01-24"],
        ["febrero", "2027-02-06", "2027-02-07"],
        ["marzo", "2027-03-27", "2027-03-28"],
        ["abril", "2027-04-03", "2027-04-04"],
        ["mayo", "2027-05-15", "2027-05-16"],
    ])("permite una prueba en %s", (_mes, inicio, fin) => {
        expect(rangoPermitidoEnTemporada(inicio, fin)).toBe(true);
        expect(fechaEnTemporadaCerrada(inicio)).toBe(false);
    });

    it("permite un rango que cruza el cambio de año fuera del verano", () => {
        expect(rangoPermitidoEnTemporada("2026-12-30", "2027-01-02")).toBe(true);
    });

    it("permite una prueba que termina justo antes de junio", () => {
        expect(rangoPermitidoEnTemporada("2027-05-29", "2027-05-31")).toBe(true);
    });

    it("permite una prueba que empieza el 1 de septiembre tras el verano", () => {
        expect(rangoPermitidoEnTemporada("2026-09-01", "2026-09-02")).toBe(true);
    });
});

describe("esquema de creación de prueba: aplica la regla de temporada", () => {
    it("acepta una prueba en temporada", () => {
        const r = esquemaCrearPrueba.safeParse({
            ...base,
            fechaInicio: "2026-09-12",
            fechaFin: "2026-09-13",
        });
        expect(r.success).toBe(true);
    });

    it("rechaza una prueba en julio con el mensaje para el administrador", () => {
        const r = esquemaCrearPrueba.safeParse({
            ...base,
            fechaInicio: "2027-07-10",
            fechaFin: "2027-07-11",
        });
        expect(r.success).toBe(false);
        if (!r.success) {
            const issue = r.error.issues.find((i) => i.path[0] === "fechaInicio");
            expect(issue?.message).toBe(MENSAJE_TEMPORADA_CERRADA);
        }
    });

    it("rechaza una prueba en agosto aunque la fecha de inicio sea válida", () => {
        const r = esquemaCrearPrueba.safeParse({
            ...base,
            fechaInicio: "2027-08-01",
            fechaFin: "2027-08-02",
        });
        expect(r.success).toBe(false);
    });

    it("sigue rechazando un rango con fin anterior al inicio", () => {
        const r = esquemaCrearPrueba.safeParse({
            ...base,
            fechaInicio: "2026-10-12",
            fechaFin: "2026-10-10",
        });
        expect(r.success).toBe(false);
    });
});