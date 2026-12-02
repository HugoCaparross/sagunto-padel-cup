/**
 * Lectura completa de una tabla en lotes.
 *
 * PostgREST devuelve como máximo un número limitado de filas por petición
 * (1.000 por defecto en Supabase). Sin paginar, una tabla que supere ese límite
 * se truncaría en silencio y el resultado sería incorrecto sin ningún aviso.
 *
 * Requisitos:
 * - La consulta debe ordenar por una clave única (p. ej. `id`) para que los
 *   lotes sean estables.
 * - Si se supera MAX_FILAS, se lanza un error en lugar de devolver datos parciales.
 */

export const TAMANO_LOTE = 1000;
export const MAX_FILAS = 100_000;

type RespuestaLote = {
    data: unknown[] | null;
    error: { message: string; code?: string } | null;
};

/** Error de lectura con el código de PostgREST, para tratar casos concretos. */
export class ErrorLectura extends Error {
    constructor(
        mensaje: string,
        readonly codigo: string | undefined
    ) {
        super(mensaje);
        this.name = "ErrorLectura";
    }
}

export async function leerTodas<T>(
    nombre: string,
    consultaPorRango: (desde: number, hasta: number) => PromiseLike<RespuestaLote>
): Promise<T[]> {
    const filas: T[] = [];

    for (let desde = 0; ; desde += TAMANO_LOTE) {
        const { data, error } = await consultaPorRango(desde, desde + TAMANO_LOTE - 1);

        if (error) {
            throw new ErrorLectura(`Error leyendo ${nombre}: ${error.message}`, error.code);
        }

        const lote = (data ?? []) as T[];
        filas.push(...lote);

        if (lote.length < TAMANO_LOTE) return filas;

        if (filas.length >= MAX_FILAS) {
            throw new ErrorLectura(
                `${nombre}: se han superado ${MAX_FILAS} filas. Revisa la estrategia de lectura.`,
                undefined
            );
        }
    }
}