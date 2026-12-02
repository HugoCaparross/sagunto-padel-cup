import type { Categoria } from "@/lib/constantes";

export const JUGADORES_POR_PAGINA = 24;

export type FiltrosJugadores = {
    q: string;
    categoria: Categoria | "";
    nivel: number;
};

type JugadorFiltrable = {
    nombre: string;
    categoria: Categoria | null;
    nivel: number;
};

/** Filtra por nombre (sin distinguir mayúsculas), categoría y nivel mínimo. */
export function filtrarJugadores<T extends JugadorFiltrable>(
    todos: T[],
    filtros: FiltrosJugadores
): T[] {
    const q = filtros.q.trim().toLowerCase();

    return todos.filter(
        (j) =>
            (!q || j.nombre.toLowerCase().includes(q)) &&
            (!filtros.categoria || j.categoria === filtros.categoria) &&
            j.nivel >= filtros.nivel
    );
}

export type Pagina<T> = {
    items: T[];
    pagina: number;
    totalPaginas: number;
    total: number;
};

/**
 * Devuelve la página pedida. Si la página no existe, devuelve la más cercana
 * válida (la primera o la última), nunca una página vacía fuera de rango.
 */
export function paginar<T>(lista: T[], paginaPedida: number, porPagina: number): Pagina<T> {
    const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const pedida = Number.isFinite(paginaPedida) ? Math.floor(paginaPedida) : 1;
    const pagina = Math.min(Math.max(1, pedida), totalPaginas);
    const inicio = (pagina - 1) * porPagina;

    return {
        items: lista.slice(inicio, inicio + porPagina),
        pagina,
        totalPaginas,
        total: lista.length,
    };
}

/** URL del directorio conservando los filtros. La página 1 no lleva parámetro. */
export function urlJugadores(filtros: FiltrosJugadores, pagina: number): string {
    const params = new URLSearchParams();
    const q = filtros.q.trim();

    if (q) params.set("q", q);
    if (filtros.categoria) params.set("categoria", filtros.categoria);
    if (filtros.nivel > 0) params.set("nivel", String(filtros.nivel));
    if (pagina > 1) params.set("pagina", String(pagina));

    const query = params.toString();
    return query ? `/jugadores?${query}` : "/jugadores";
}