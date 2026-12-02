import { describe, expect, it } from "vitest";
import { ErrorLectura, leerTodas, TAMANO_LOTE } from "@/lib/supabase/paginar";

function tabla(total: number) {
    const filas = Array.from({ length: total }, (_, i) => ({ id: i + 1 }));
    return (desde: number, hasta: number) =>
        Promise.resolve({ data: filas.slice(desde, hasta + 1), error: null });
}

describe("leerTodas", () => {
    it("lee todas las filas aunque superen un lote", async () => {
        const filas = await leerTodas<{ id: number }>("prueba", tabla(2500));
        expect(filas).toHaveLength(2500);
        expect(filas[0].id).toBe(1);
        expect(filas[2499].id).toBe(2500);
    });

    it("no pide lotes adicionales cuando la tabla cabe en uno", async () => {
        let peticiones = 0;
        const base = tabla(TAMANO_LOTE - 1);
        const filas = await leerTodas<{ id: number }>("pequena", (d, h) => {
            peticiones++;
            return base(d, h);
        });
        expect(filas).toHaveLength(TAMANO_LOTE - 1);
        expect(peticiones).toBe(1);
    });

    it("devuelve vacío para una tabla sin filas", async () => {
        expect(await leerTodas("vacia", tabla(0))).toEqual([]);
    });

    it("propaga el error de la base de datos con su código", async () => {
        const error = leerTodas("rota", () =>
            Promise.resolve({ data: null, error: { message: "fallo", code: "42703" } })
        );
        await expect(error).rejects.toBeInstanceOf(ErrorLectura);
        await expect(error).rejects.toMatchObject({ codigo: "42703" });
    });
});