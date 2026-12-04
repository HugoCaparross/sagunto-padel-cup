import { esCategoria, esRonda, type Categoria } from "@/lib/constantes";
import { crearClienteAdmin } from "@/lib/supabase/server";
import {
    calcularRanking,
    type FilaRanking,
    type RegistroPartido,
    type RegistroPuntos,
} from "@/lib/ranking/calcular";
import { leerTodas } from "@/lib/supabase/paginar";

export type FilaRankingPublico = FilaRanking & {
    nombre: string;
    visible: boolean;
};

type FilaPrueba = {
    id: string;
    fecha_fin: string;
    es_master: boolean;
};

type FilaInscripcion = {
    id: string;
    jugador_1: string;
    jugador_2: string | null;
};

type FilaJugador = {
    id: string;
    nombre: string;
    apellidos: string;
    visibilidad_publica: boolean;
};

type FilaPuntos = {
    jugador_id: string;
    prueba_id: string;
    categoria: string;
    ronda: string;
    puntos: number;
    fecha: string;
};

type FilaPartido = {
    prueba_id: string;
    categoria: string;
    inscripcion_a: string | null;
    inscripcion_b: string | null;
    ganador_id: string | null;
};

export type DatosRanking = {
    puntos: RegistroPuntos[];
    partidos: RegistroPartido[];
    perfiles: Map<
        string,
        {
            nombre: string;
            visible: boolean;
            fotoPath: string | null;
        }
    >;
};

export async function cargarDatosRanking(
    opciones: { incluirMaster?: boolean } = {}
): Promise<DatosRanking> {
    const { incluirMaster = false } = opciones;
    const supabase = crearClienteAdmin();

    const pruebas = new Map<string, FilaPrueba>();

    const filasPruebas = await leerTodas<FilaPrueba>(
        "pruebas",
        (desde, hasta) =>
            supabase
                .from("pruebas")
                .select("id, fecha_fin, es_master")
                .order("id")
                .range(desde, hasta)
    );

    for (const p of filasPruebas) {
        if (incluirMaster || !p.es_master) {
            pruebas.set(p.id, p);
        }
    }

    const jugadoresDeInscripcion = new Map<string, string[]>();

    const filasInscripciones = await leerTodas<FilaInscripcion>(
        "inscripciones",
        (desde, hasta) =>
            supabase
                .from("inscripciones")
                .select("id, jugador_1, jugador_2")
                .order("id")
                .range(desde, hasta)
    );

    for (const i of filasInscripciones) {
        const jugadores = i.jugador_2
            ? [i.jugador_1, i.jugador_2]
            : [i.jugador_1];

        jugadoresDeInscripcion.set(i.id, jugadores);
    }

    const filasJugadores = await leerTodas<FilaJugador>(
        "jugadores",
        (desde, hasta) =>
            supabase
                .from("jugadores")
                .select("id, nombre, apellidos, visibilidad_publica")
                .order("id")
                .range(desde, hasta)
    );

    const perfiles = new Map<
        string,
        {
            nombre: string;
            visible: boolean;
            fotoPath: string | null;
        }
    >();

    for (const jugador of filasJugadores) {
        perfiles.set(jugador.id, {
            nombre: [jugador.nombre, jugador.apellidos]
                .filter(Boolean)
                .join(" ")
                .trim(),
            visible: jugador.visibilidad_publica,
            fotoPath: null,
        });
    }

    const puntos: RegistroPuntos[] = [];

    const filasPuntos = await leerTodas<FilaPuntos>(
        "puntos_prueba",
        (desde, hasta) =>
            supabase
                .from("puntos_prueba")
                .select(
                    "jugador_id, prueba_id, categoria, ronda, puntos, fecha"
                )
                .order("id")
                .range(desde, hasta)
    );

    for (const f of filasPuntos) {
        if (!pruebas.has(f.prueba_id)) continue;
        if (!esCategoria(f.categoria) || !esRonda(f.ronda)) continue;

        puntos.push({
            clave: f.jugador_id,
            pruebaId: f.prueba_id,
            fecha: f.fecha,
            categoria: f.categoria,
            ronda: f.ronda,
            puntos: f.puntos,
        });
    }

    const partidos: RegistroPartido[] = [];

    const filasPartidos = await leerTodas<FilaPartido>(
        "partidos",
        (desde, hasta) =>
            supabase
                .from("partidos")
                .select(
                    "prueba_id, categoria, inscripcion_a, inscripcion_b, ganador_id"
                )
                .not("ganador_id", "is", null)
                .order("id")
                .range(desde, hasta)
    );

    for (const p of filasPartidos) {
        const prueba = pruebas.get(p.prueba_id);

        if (!prueba || !esCategoria(p.categoria)) continue;

        const categoria: Categoria = p.categoria;

        for (const inscripcion of [
            p.inscripcion_a,
            p.inscripcion_b,
        ]) {
            if (!inscripcion) continue;

            const ganado = p.ganador_id === inscripcion;

            for (const jugador of
                jugadoresDeInscripcion.get(inscripcion) ?? []) {
                partidos.push({
                    clave: jugador,
                    fecha: prueba.fecha_fin,
                    categoria,
                    ganado,
                });
            }
        }
    }

    return {
        puntos,
        partidos,
        perfiles,
    };
}

export function hoyEnMadrid(): string {
    return new Date().toLocaleDateString("sv-SE", {
        timeZone: "Europe/Madrid",
    });
}

export async function obtenerRanking(
    categoria: Categoria,
    referencia: string = hoyEnMadrid()
): Promise<FilaRankingPublico[]> {
    const { puntos, partidos, perfiles } = await cargarDatosRanking();

    const filas = calcularRanking({
        categoria,
        referencia,
        puntos,
        partidos,
    });

    return filas.map((fila) => {
        const perfil = perfiles.get(fila.clave);
        const visible = perfil?.visible ?? false;

        return {
            ...fila,
            nombre:
                visible && perfil
                    ? perfil.nombre
                    : "Jugador privado",
            visible,
        };
    });
}