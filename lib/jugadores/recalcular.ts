import "server-only";
import { calcularFilasJugadores } from "@/lib/jugadores/calcular";
import { cargarDatosRanking } from "@/lib/ranking/cargar";
import { crearClienteAdmin } from "@/lib/supabase/server";

/**
 * Reconstruye la tabla ranking_jugadores a partir del historial.
 * La sustitución se hace en una sola transacción en la base de datos:
 * si falla, la tabla conserva el contenido anterior.
 * Devuelve el número de jugadores guardados.
 */
export async function recalcularRankingJugadores(): Promise<number> {
    const datos = await cargarDatosRanking({ incluirMaster: true });
    const filas = calcularFilasJugadores(datos);

    const admin = crearClienteAdmin();
    const { data, error } = await admin.rpc("reemplazar_ranking_jugadores", { filas });
    if (error) {
        throw new Error(`No se pudo reemplazar el ranking: ${error.message}`);
    }

    return typeof data === "number" ? data : filas.length;
}