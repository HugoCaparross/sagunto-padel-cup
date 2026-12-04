import {
    ESTADOS_QUE_OCUPAN_PLAZA,
    type Categoria,
    type Cuadro,
    type EstadoInscripcion,
    type Ronda,
} from "@/lib/constantes";
import type { EstadisticasJugador } from "@/lib/estadisticas/calcular";
import { crearClienteAdmin } from "@/lib/supabase/server";
import { estadisticasHistoricas } from "@/lib/xp/cargar";
import { progresoDeJugador, type ProgresoNivel } from "@/lib/xp/niveles";

export type FilaJugador = {
    id: string;
    codigo: string;
    nombre: string;
    email: string | null;
    telefono: string | null;
    activo: boolean;
    visible: boolean;
    inscripcionesActivas: number;
    pruebasJugadas: number;
    puntos: number;
    ultimaActividad: string | null;
};

export type FilaInscripcionJugador = {
    id: string;
    pruebaId: string;
    prueba: string;
    fecha: string;
    categoria: Categoria;
    estado: EstadoInscripcion;
    checkinAt: string | null;
    companero: string | null;
};

export type FilaPuntoJugador = {
    prueba: string;
    fecha: string;
    categoria: Categoria;
    cuadro: Cuadro;
    ronda: Ronda;
    puntos: number;
};

export type FilaConsentimiento = {
    id: number;
    tipo: string;
    concedido: boolean;
    registradoAt: string;
    version: number | null;
    titulo: string | null;
};

export type EstadisticasFicha = EstadisticasJugador & { puntosHistoricos: number };

export type FichaJugador = {
    jugador: {
        id: string;
        codigo: string;
        nombre: string;
        apellidos: string;
        email: string | null;
        telefono: string | null;
        activo: boolean;
        visible: boolean;
        creadoAt: string;
    };
    nivel: ProgresoNivel;
    estadisticas: EstadisticasFicha;
    inscripciones: FilaInscripcionJugador[];
    puntos: FilaPuntoJugador[];
    consentimientos: FilaConsentimiento[];
};

type JugadorListado = {
    id: string;
    codigo_jugador: string;
    nombre: string;
    apellidos: string;
    correo: string | null;
    telefono: string | null;
    activo: boolean;
    visibilidad_publica: boolean;
};

type InscripcionListado = {
    id: string;
    jugador_1: string;
    jugador_2: string | null;
    estado: EstadoInscripcion;
    created_at: string;
};

type PuntoListado = { jugador_id: string; prueba_id: string; puntos: number };

function masReciente(actual: string | null, candidata: string): string {
    return actual === null || candidata > actual ? candidata : actual;
}

export async function cargarListadoJugadores(): Promise<FilaJugador[]> {
    const admin = crearClienteAdmin();

    const { data: jugadores, error: errorJugadores } = await admin
        .from("jugadores")
        .select("id, codigo_jugador, nombre, apellidos, correo, telefono, activo, visibilidad_publica")
        .is("fusionado_en", null)
        .order("nombre", { ascending: true });
    if (errorJugadores) throw new Error(errorJugadores.message);

    const { data: inscripciones, error: errorInsc } = await admin
        .from("inscripciones")
        .select("id, jugador_1, jugador_2, estado, created_at");
    if (errorInsc) throw new Error(errorInsc.message);

    const { data: puntos, error: errorPuntos } = await admin
        .from("puntos_prueba")
        .select("jugador_id, prueba_id, puntos");
    if (errorPuntos) throw new Error(errorPuntos.message);

    const activas = new Map<string, number>();
    const ultima = new Map<string, string | null>();
    for (const i of (inscripciones ?? []) as InscripcionListado[]) {
        const ocupa = (ESTADOS_QUE_OCUPAN_PLAZA as readonly string[]).includes(i.estado);
        for (const jugador of [i.jugador_1, i.jugador_2]) {
            if (!jugador) continue;
            if (ocupa) activas.set(jugador, (activas.get(jugador) ?? 0) + 1);
            ultima.set(jugador, masReciente(ultima.get(jugador) ?? null, i.created_at));
        }
    }

    const totalPuntos = new Map<string, number>();
    const pruebas = new Map<string, Set<string>>();
    for (const p of (puntos ?? []) as PuntoListado[]) {
        totalPuntos.set(p.jugador_id, (totalPuntos.get(p.jugador_id) ?? 0) + p.puntos);
        const conjunto = pruebas.get(p.jugador_id) ?? new Set<string>();
        conjunto.add(p.prueba_id);
        pruebas.set(p.jugador_id, conjunto);
    }

    return ((jugadores ?? []) as JugadorListado[]).map((j) => ({
        id: j.id,
        codigo: j.codigo_jugador,
        nombre: [j.nombre, j.apellidos].filter(Boolean).join(" ").trim() || "Sin nombre",
        email: j.correo,
        telefono: j.telefono,
        activo: j.activo,
        visible: j.visibilidad_publica,
        inscripcionesActivas: activas.get(j.id) ?? 0,
        pruebasJugadas: pruebas.get(j.id)?.size ?? 0,
        puntos: totalPuntos.get(j.id) ?? 0,
        ultimaActividad: ultima.get(j.id) ?? null,
    }));
}

export async function cargarFichaJugador(id: string): Promise<FichaJugador | null> {
    const admin = crearClienteAdmin();

    const { data: jugador, error: errorJugador } = await admin
        .from("jugadores")
        .select("id, codigo_jugador, nombre, apellidos, correo, telefono, activo, visibilidad_publica, created_at")
        .eq("id", id)
        .maybeSingle();
    if (errorJugador) throw new Error(errorJugador.message);
    if (!jugador) return null;

    const { data: inscData, error: errorInsc } = await admin
        .from("inscripciones")
        .select("id, categoria, estado, checkin_at, jugador_1, jugador_2, prueba_id, prueba:pruebas(nombre, fecha_inicio)")
        .or(`jugador_1.eq.${id},jugador_2.eq.${id}`)
        .order("created_at", { ascending: false });
    if (errorInsc) throw new Error(errorInsc.message);

    const filasInsc = (inscData ?? []) as unknown as {
        id: string;
        categoria: Categoria;
        estado: EstadoInscripcion;
        checkin_at: string | null;
        jugador_1: string;
        jugador_2: string | null;
        prueba_id: string;
        prueba: { nombre: string; fecha_inicio: string } | null;
    }[];

    const companeros = [...new Set(
        filasInsc
            .map((i) => (i.jugador_1 === id ? i.jugador_2 : i.jugador_1))
            .filter((x): x is string => Boolean(x))
    )];
    const nombres = new Map<string, string>();
    if (companeros.length > 0) {
        const { data: otros, error: errorOtros } = await admin
            .from("jugadores")
            .select("id, nombre, apellidos")
            .in("id", companeros);
        if (errorOtros) throw new Error(errorOtros.message);
        for (const otro of (otros ?? []) as { id: string; nombre: string; apellidos: string }[]) {
            nombres.set(otro.id, [otro.nombre, otro.apellidos].filter(Boolean).join(" ").trim() || "Jugador");
        }
    }

    const { data: puntosData, error: errorPuntos } = await admin
        .from("puntos_prueba")
        .select("categoria, cuadro, ronda, puntos, fecha, prueba:pruebas(nombre)")
        .eq("jugador_id", id)
        .order("fecha", { ascending: false });
    if (errorPuntos) throw new Error(errorPuntos.message);

    const { data: consData, error: errorCons } = await admin
        .from("consentimientos_inscripcion")
        .select("id, tipo, concedido, documento_id, registrado_at")
        .eq("jugador_id", id)
        .order("registrado_at", { ascending: false });
    if (errorCons) throw new Error(errorCons.message);

    const { data: docsData, error: errorDocs } = await admin
        .from("documentos_legales")
        .select("id, version, titulo");
    if (errorDocs) throw new Error(errorDocs.message);

    const docs = new Map(
        ((docsData ?? []) as { id: string; version: number; titulo: string }[]).map((d) => [d.id, d])
    );

    const estadisticas = await estadisticasHistoricas(id);

    return {
        jugador: {
            id: jugador.id,
            codigo: jugador.codigo_jugador,
            nombre: jugador.nombre,
            apellidos: jugador.apellidos,
            email: jugador.correo,
            telefono: jugador.telefono,
            activo: jugador.activo,
            visible: jugador.visibilidad_publica,
            creadoAt: jugador.created_at,
        },
        nivel: progresoDeJugador(estadisticas),
        estadisticas,
        inscripciones: filasInsc.map((i) => {
            const otro = i.jugador_1 === id ? i.jugador_2 : i.jugador_1;
            return {
                id: i.id,
                pruebaId: i.prueba_id,
                prueba: i.prueba?.nombre ?? "Prueba",
                fecha: i.prueba?.fecha_inicio ?? "",
                categoria: i.categoria,
                estado: i.estado,
                checkinAt: i.checkin_at,
                companero: otro ? (nombres.get(otro) ?? "Jugador") : null,
            };
        }),
        puntos: ((puntosData ?? []) as unknown as {
            categoria: Categoria;
            cuadro: Cuadro;
            ronda: Ronda;
            puntos: number;
            fecha: string;
            prueba: { nombre: string } | null;
        }[]).map((p) => ({
            prueba: p.prueba?.nombre ?? "Prueba",
            fecha: p.fecha,
            categoria: p.categoria,
            cuadro: p.cuadro,
            ronda: p.ronda,
            puntos: p.puntos,
        })),
        consentimientos: ((consData ?? []) as {
            id: number;
            tipo: string;
            concedido: boolean;
            documento_id: string | null;
            registrado_at: string;
        }[]).map((c) => {
            const doc = c.documento_id ? docs.get(c.documento_id) : undefined;
            return {
                id: c.id,
                tipo: c.tipo,
                concedido: c.concedido,
                registradoAt: c.registrado_at,
                version: doc?.version ?? null,
                titulo: doc?.titulo ?? null,
            };
        }),
    };
}