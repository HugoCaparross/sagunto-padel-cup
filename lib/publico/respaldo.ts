/**
 * Carga de datos para páginas públicas con respaldo.
 *
 * Si la base de datos falla, la página sigue mostrándose con su estado vacío
 * en lugar de caerse. El error queda registrado en el servidor.
 *
 * No usar en páginas donde un fallo debe verse como error (p. ej. la ficha de
 * una prueba o de un jugador): ahí dejamos que lo gestione app/error.tsx.
 */
export async function conRespaldo<T>(
    contexto: string,
    carga: () => Promise<T>,
    respaldo: T
): Promise<T> {
    try {
        return await carga();
    } catch (error) {
        console.error(`[publico] ${contexto}:`, error);
        return respaldo;
    }
}