import "server-only";
import type { Categoria } from "@/lib/constantes";
import type { FiltrosJugadores } from "@/lib/jugadores/filtros";
import { urlsFirmadasFotos } from "@/lib/jugadores/fotos";
import { crearClienteAdmin } from "@/lib/supabase/server";

export type JugadorListado = {
    id: string;
    slug: string;
    nombre: string;
    categoria: Categoria | null;
    puntos: number;
    pruebas: number;
    partidos: number;
    porcentajeVictorias: number;
    nivel: number;
    tier: string;
    progreso: number;
    fotoUrl: string | null;
};

export type PaginaJugadores = {
    items: JugadorListado[];
    total: number;
    pagina: number;
    totalPaginas: number;
};

type FilaDB = {
    jugador_id: string;
    nombre: string;
    slug: string;
    categoria: Categoria | null;
    puntos: number;
    pruebas: number;
    partidos: number;
    porcentaje_victorias: number;
    nivel: number;
    tier: string;
    progreso: number;
    foto_path: string | null;
};

const COLUMNAS =
    "jugador_id, nombre, slug, categoria, puntos, pruebas, partidos, porcentaje_victorias, nivel, tier, progreso, foto_path";

// Escapa los caracteres especiales de LIKE para que la búsqueda sea literal.
function escaparLike(texto: string): string {
    return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Directorio de jugadores desde la tabla precalculada.
 * Filtros, orden y paginación se resuelven en la base de datos.
 * Si la página pedida no existe, devuelve la última válida.
 */
export async function listarJugadoresPagina(opciones: {
    filtros: FiltrosJugadores;
    pagina: number;
    porPagina: number;
}): Promise<PaginaJugadores> {
    const admin = crearClienteAdmin();
    const { filtros, porPagina } = opciones;
    const q = filtros.q.trim();

    const consulta = (pagina: number) => {
        let c = admin.from("ranking_jugadores").select(COLUMNAS, { count: "exact" });
        if (q) c = c.ilike("nombre", `%${escaparLike(q)}%`);
        if (filtros.categoria) c = c.eq("categoria", filtros.categoria);
        if (filtros.nivel > 0) c = c.gte("nivel", filtros.nivel);

        const desde = (pagina - 1) * porPagina;
        return c
            .order("nivel", { ascending: false })
            .order("puntos", { ascending: false })
            .order("nombre", { ascending: true })
            .range(desde, desde + porPagina - 1);
    };

    const pedida = Number.isFinite(opciones.pagina) ? Math.floor(opciones.pagina) : 1;
    let pagina = Math.max(1, pedida);

    let resultado = await consulta(pagina);
    if (resultado.error) {
        throw new Error(`No se pudo leer el directorio: ${resultado.error.message}`);
    }

    const total = resultado.count ?? 0;
    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));

    if (pagina > totalPaginas) {
        pagina = totalPaginas;
        resultado = await consulta(pagina);
        if (resultado.error) {
            throw new Error(`No se pudo leer el directorio: ${resultado.error.message}`);
        }
    }

    const filas = (resultado.data ?? []) as FilaDB[];
    const rutas = filas.flatMap((f) => (f.foto_path ? [f.foto_path] : []));
    const urls = await urlsFirmadasFotos(rutas);

    return {
        items: filas.map((f) => ({
            id: f.jugador_id,
            slug: f.slug,
            nombre: f.nombre,
            categoria: f.categoria,
            puntos: f.puntos,
            pruebas: f.pruebas,
            partidos: f.partidos,
            porcentajeVictorias: f.porcentaje_victorias,
            nivel: f.nivel,
            tier: f.tier,
            progreso: f.progreso,
            fotoUrl: f.foto_path ? (urls.get(f.foto_path) ?? null) : null,
        })),
        total,
        pagina,
        totalPaginas,
    };
}