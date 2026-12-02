/**
 * Mensaje para cuando la llamada al servidor no llega a completarse
 * (sin conexión, tiempo agotado o un fallo inesperado).
 */
export const MENSAJE_SIN_RESPUESTA =
    "No hemos podido completar la acción. Revisa tu conexión e inténtalo de nuevo.";

/**
 * Ejecuta una acción del servidor sin dejar el formulario en silencio.
 *
 * - Los errores de validación y de negocio llegan como { ok: false, error } y se muestran tal cual.
 * - Si la llamada lanza una excepción (red, fallo del servidor), devuelve un error legible
 *   en lugar de quedarse sin respuesta.
 */
export async function ejecutarAccion<T extends { ok: boolean }>(
    accion: () => Promise<T>
): Promise<T | { ok: false; error: string }> {
    try {
        return await accion();
    } catch {
        return { ok: false, error: MENSAJE_SIN_RESPUESTA };
    }
}