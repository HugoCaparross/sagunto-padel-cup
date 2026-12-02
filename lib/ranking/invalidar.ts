import "server-only";
import { recalcularRankingJugadores } from "@/lib/jugadores/recalcular";

/**
 * Actualiza el ranking tras un cambio de resultados, puntos o perfiles públicos.
 * Llamarlo desde las Server Actions, después de guardar el cambio.
 *
 * Si el recálculo falla, lanza un error legible: el cambio ya está guardado,
 * pero el ranking mostrará el contenido anterior hasta que se vuelva a actualizar.
 */
export async function invalidarRanking(): Promise<void> {
    try {
        await recalcularRankingJugadores();
    } catch (error) {
        console.error("[ranking] no se pudo recalcular:", error);
        throw new Error(
            "El cambio se ha guardado, pero el ranking no se ha podido actualizar. Vuelve a intentarlo desde el panel."
        );
    }
}