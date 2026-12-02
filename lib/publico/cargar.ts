/**
 * Carga de datos para páginas públicas.
 *
 * Devuelve un resultado explícito: la página debe distinguir entre
 * "no hay datos" (ok con lista vacía) y "no se han podido cargar" (ok: false).
 * Un fallo nunca se presenta como un estado vacío válido.
 *
 * El error queda registrado en el servidor para el equipo técnico.
 */
export type Carga<T> = { ok: true; datos: T } | { ok: false };

export async function cargarPublico<T>(
    contexto: string,
    carga: () => Promise<T>
): Promise<Carga<T>> {
    try {
        return { ok: true, datos: await carga() };
    } catch (error) {
        console.error(`[publico] ${contexto}:`, error);
        return { ok: false };
    }
}