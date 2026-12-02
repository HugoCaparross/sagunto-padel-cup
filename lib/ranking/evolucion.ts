import { CATEGORIAS, type Categoria } from "@/lib/constantes";
import { calcularRanking } from "@/lib/ranking/calcular";
import { cargarDatosRanking } from "@/lib/ranking/cargar";

export type PuntoEvolucion = {
    fecha: string; // yyyy-mm-dd, fecha de la prueba que cierra el punto
    categoria: Categoria;
    puntos: number;
    posicion: number;
};

// Evolución de un jugador: en cada fecha con resultados, su puntuación y posición
// en cada categoría en la que ha puntuado. Usa el mismo cálculo que el ranking público.
export async function evolucionJugador(jugadorId: string): Promise<PuntoEvolucion[]> {
    const datos = await cargarDatosRanking();

    const categoriasJugador = new Set(
        datos.puntos.filter((p) => p.clave === jugadorId).map((p) => p.categoria)
    );
    if (categoriasJugador.size === 0) return [];

    const fechas = [...new Set(datos.puntos.map((p) => p.fecha))].sort();
    const serie: PuntoEvolucion[] = [];

    for (const fecha of fechas) {
        for (const categoria of CATEGORIAS) {
            if (!categoriasJugador.has(categoria)) continue;

            const fila = calcularRanking({
                categoria,
                referencia: fecha,
                puntos: datos.puntos,
                partidos: datos.partidos,
            }).find((f) => f.clave === jugadorId);

            if (fila) serie.push({ fecha, categoria, puntos: fila.puntos, posicion: fila.posicion });
        }
    }
    return serie;
}