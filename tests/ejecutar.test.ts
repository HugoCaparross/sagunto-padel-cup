import { describe, expect, it } from "vitest";
import { ejecutarAccion, MENSAJE_SIN_RESPUESTA } from "@/lib/cliente/ejecutar";

describe("ejecutarAccion", () => {
    it("devuelve el resultado correcto cuando la acción va bien", async () => {
        const r = await ejecutarAccion(async () => ({ ok: true as const, destino: "/cuenta" }));
        expect(r).toEqual({ ok: true, destino: "/cuenta" });
    });

    it("muestra el error de validación del servidor sin cambiarlo", async () => {
        const r = await ejecutarAccion(async () => ({ ok: false as const, error: "Email no válido" }));
        expect(r).toEqual({ ok: false, error: "Email no válido" });
    });

    it("convierte una excepción en un mensaje legible en lugar de lanzarla", async () => {
        const r = await ejecutarAccion(async () => {
            throw new Error("fetch failed");
        });
        expect(r).toEqual({ ok: false, error: MENSAJE_SIN_RESPUESTA });
    });

    it("el mensaje de respaldo no expone detalles técnicos", () => {
        expect(MENSAJE_SIN_RESPUESTA).not.toMatch(/fetch|Error|stack|TypeError/i);
    });
});