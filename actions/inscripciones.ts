"use server";

export type AccionInscripcion =
    | { ok: true; estado?: string }
    | { ok: false; error: string };

export type FilaBuscaPareja = {
    id: string;
    categoria: "primera" | "segunda" | "tercera" | "cuarta";
    nombre: string;
};

const MENSAJE =
    "Este sistema de inscripción ya no está disponible. Las parejas deben inscribirse juntas desde la página pública de cada prueba.";

// Compatibilidad temporal con componentes antiguos.
// Estas acciones no realizan escrituras ni permiten volver a crear
// inscripciones ligadas a cuentas Auth.

export async function crearInscripcion(
    _entrada: unknown
): Promise<AccionInscripcion> {
    return { ok: false, error: MENSAJE };
}

export async function unirseAInscripcion(
    _entrada: unknown
): Promise<AccionInscripcion> {
    return {
        ok: false,
        error: "La búsqueda de pareja se ha retirado. La inscripción debe incluir a los dos jugadores.",
    };
}

export async function retirarInscripcion(
    _entrada: unknown
): Promise<AccionInscripcion> {
    return {
        ok: false,
        error: "Utiliza el enlace privado de retirada que se entregó al completar la inscripción.",
    };
}

export async function listarBuscaPareja(
    _pruebaId: string
): Promise<{ ok: true; filas: FilaBuscaPareja[] } | { ok: false; error: string }> {
    return {
        ok: false,
        error: "La búsqueda de pareja se ha retirado del circuito.",
    };
}