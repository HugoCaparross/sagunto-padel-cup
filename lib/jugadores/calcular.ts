import type { RegistroPartido, RegistroPuntos } from "@/lib/ranking/calcular";
import type { Categoria } from "@/lib/constantes";
import { crearSlugJugador } from "@/lib/jugadores/slug";
import { progresoDeJugador } from "@/lib/xp/niveles";

export type PerfilCalculo = {
    nombre: string;
    visible: boolean;
    fotoPath: string | null;
};

export type EntradaCalculo = {
    puntos: RegistroPuntos[];
    partidos: RegistroPartido[];
    perfiles: Map<string, PerfilCalculo>;
};

/** Fila de la tabla ranking_jugadores (nombres de columna de la base de datos). */
export type FilaRankingJugador = {
    jugador_id: string;
    nombre: string;
    slug: string;
    categoria: Categoria | null;
    puntos: number;
    pruebas: number;
    partidos: number;
    victorias: number;
    porcentaje_victorias: number;
    nivel: number;
    tier: string;
    progreso: number;
    foto_path: string | null;
};

type Acumulado = {
    puntos: number;
    pruebas: Set<string>;
    partidos: number;
    victorias: number;
    ultimaFecha: string;
    ultimaCategoria: Categoria | null;
};

function vacio(): Acumulado {
    return {
        puntos: 0,
        pruebas: new Set<string>(),
        partidos: 0,
        victorias: 0,
        ultimaFecha: "",
        ultimaCategoria: null,
    };
}

/**
 * Calcula una fila por jugador con perfil público a partir del historial.
 * Función pura: no lee ni escribe en la base de datos.
 * Los jugadores sin perfil público no aparecen.
 */
export function calcularFilasJugadores(entrada: EntradaCalculo): FilaRankingJugador[] {
    const acum = new Map<string, Acumulado>();

    const obtener = (clave: string): Acumulado => {
        let a = acum.get(clave);
        if (!a) {
            a = vacio();
            acum.set(clave, a);
        }
        return a;
    };

    for (const p of entrada.puntos) {
        const a = obtener(p.clave);
        a.puntos += p.puntos;
        a.pruebas.add(p.pruebaId);
        if (p.fecha > a.ultimaFecha) {
            a.ultimaFecha = p.fecha;
            a.ultimaCategoria = p.categoria;
        }
    }

    for (const p of entrada.partidos) {
        const a = obtener(p.clave);
        a.partidos++;
        if (p.ganado) a.victorias++;
    }

    const filas: FilaRankingJugador[] = [];

    for (const [id, perfil] of entrada.perfiles) {
        if (!perfil.visible) continue;

        const a = acum.get(id) ?? vacio();
        const porcentajeVictorias =
            a.partidos > 0 ? Math.round((a.victorias / a.partidos) * 1000) / 10 : 0;

        const nivel = progresoDeJugador({
            puntosHistoricos: a.puntos,
            pruebasJugadas: a.pruebas.size,
            partidos: a.partidos,
            porcentajeVictorias,
        });

        filas.push({
            jugador_id: id,
            nombre: perfil.nombre || "Jugador",
            slug: crearSlugJugador(perfil.nombre, id),
            categoria: a.ultimaCategoria,
            puntos: a.puntos,
            pruebas: a.pruebas.size,
            partidos: a.partidos,
            victorias: a.victorias,
            porcentaje_victorias: porcentajeVictorias,
            nivel: nivel.nivel,
            tier: nivel.tier,
            progreso: nivel.progreso,
            foto_path: perfil.fotoPath,
        });
    }

    return filas;
}