"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { crearClienteAdmin } from "@/lib/supabase/server";
import { enviarCorreo } from "@/lib/email/cliente";
import {
    esquemaInscripcionPublica,
    esquemaRetiradaPublica,
} from "@/lib/validadores/inscripcion";

export type ResultadoInscripcionPublica =
    | {
        ok: true;
        estado: "pendiente" | "confirmada" | "pagada_en_prueba" | "lista_espera";
        retiradaUrl: string;
    }
    | { ok: false; error: string };

export type ResultadoRetiradaPublica =
    | { ok: true; mensaje: string }
    | { ok: false; error: string };

function hashToken(token: string): string {
    return createHash("sha256").update(token, "utf8").digest("hex");
}

function primerError(error: { issues: { message: string }[] }): string {
    return error.issues[0]?.message ?? "Revisa los datos introducidos";
}

function urlPublica(path: string): string {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    return new URL(path, base).toString();
}

export async function crearInscripcionPublica(
    entrada: unknown
): Promise<ResultadoInscripcionPublica> {
    const parseo = esquemaInscripcionPublica.safeParse(entrada);

    if (!parseo.success) {
        return { ok: false, error: primerError(parseo.error) };
    }

    try {
        const datos = parseo.data;
        const token = randomBytes(32).toString("base64url");
        const tokenHash = hashToken(token);
        const admin = crearClienteAdmin();

        const { data, error } = await admin.rpc("crear_inscripcion_publica", {
            p_prueba_id: datos.pruebaId,
            p_categoria: datos.categoria,
            p_modalidad: datos.modalidad,

            p_jugador_1_nombre: datos.jugador1.nombre,
            p_jugador_1_apellidos: datos.jugador1.apellidos,
            p_jugador_1_correo: datos.jugador1.correo || null,
            p_jugador_1_telefono: datos.jugador1.telefono,
            p_jugador_1_privacidad: datos.jugador1.aceptaPrivacidad,
            p_jugador_1_mayoria: datos.jugador1.confirmaMayoria,
            p_jugador_1_imagen: datos.jugador1.consentimientoImagen,
            p_jugador_1_visibilidad: datos.jugador1.visibilidadPublica,

            p_jugador_2_nombre: datos.jugador2.nombre,
            p_jugador_2_apellidos: datos.jugador2.apellidos,
            p_jugador_2_correo: datos.jugador2.correo || null,
            p_jugador_2_telefono: datos.jugador2.telefono,
            p_jugador_2_privacidad: datos.jugador2.aceptaPrivacidad,
            p_jugador_2_mayoria: datos.jugador2.confirmaMayoria,
            p_jugador_2_imagen: datos.jugador2.consentimientoImagen,
            p_jugador_2_visibilidad: datos.jugador2.visibilidadPublica,

            p_retirada_token_hash: tokenHash,
        });

        if (error) {
            console.error("[inscripciones] Error creando inscripción pública:", error.message);

            return {
                ok: false,
                error: error.message.includes("duplicate")
                    ? "Uno de los jugadores ya está inscrito en esta prueba."
                    : error.message,
            };
        }

        const respuesta = data as {
            inscripcion_id?: string;
            estado?: string;
        } | null;

        if (!respuesta?.inscripcion_id || !respuesta.estado) {
            return {
                ok: false,
                error: "No se ha podido confirmar la inscripción. Contacta con la organización.",
            };
        }

        const estadosPermitidos = [
            "pendiente",
            "confirmada",
            "pagada_en_prueba",
            "lista_espera",
        ] as const;

        if (!estadosPermitidos.includes(
            respuesta.estado as (typeof estadosPermitidos)[number]
        )) {
            return {
                ok: false,
                error: "La inscripción se ha creado, pero no se ha podido interpretar su estado. Contacta con la organización.",
            };
        }

        const estado = respuesta.estado as (typeof estadosPermitidos)[number];
        const enEspera = estado === "lista_espera";
        const enlaceRetirada = urlPublica(`/retirar-inscripcion/${token}`);

        const destinatarios = [...new Set(
            [datos.jugador1.correo, datos.jugador2.correo]
                .filter((correo): correo is string => Boolean(correo))
        )];

        const mensajeEstado = enEspera
            ? "La inscripción de vuestra pareja se ha registrado en lista de espera."
            : "La inscripción de vuestra pareja se ha registrado correctamente.";

        await Promise.all(destinatarios.map((correo) => enviarCorreo({
            para: correo,
            asunto: enEspera
                ? "Inscripción en lista de espera · Sagunto Padel Cup"
                : "Inscripción registrada · Sagunto Padel Cup",
            html: `<p>${mensajeEstado}</p><p>Conserva este enlace privado para retirar la inscripción hasta el inicio de la prueba:</p><p><a href="${enlaceRetirada}">${enlaceRetirada}</a></p><p>Este enlace solo puede utilizarse una vez.</p>`,
            texto: `${mensajeEstado} Conserva este enlace privado para retirar la inscripción hasta el inicio de la prueba: ${enlaceRetirada}. Este enlace solo puede utilizarse una vez.`,
        })));

        revalidatePath("/calendario");
        revalidatePath("/pruebas");
        revalidatePath("/admin/inscripciones");

        return {
            ok: true,
            estado,
            retiradaUrl: enlaceRetirada,
        };
    } catch (error) {
        console.error("[inscripciones] Error inesperado en inscripción pública:", error);

        return {
            ok: false,
            error: "No se ha podido completar la inscripción. Inténtalo de nuevo.",
        };
    }
}

export async function retirarInscripcionPublica(
    entrada: unknown
): Promise<ResultadoRetiradaPublica> {
    const parseo = esquemaRetiradaPublica.safeParse(entrada);

    if (!parseo.success) {
        return { ok: false, error: "El enlace de retirada no es válido." };
    }

    try {
        const admin = crearClienteAdmin();

        const { error } = await admin.rpc("retirar_inscripcion_publica", {
            p_retirada_token_hash: hashToken(parseo.data.token),
        });

        if (error) {
            return { ok: false, error: error.message };
        }

        revalidatePath("/calendario");
        revalidatePath("/admin/inscripciones");

        return {
            ok: true,
            mensaje: "La inscripción se ha retirado correctamente. Si había lista de espera, se ha actualizado automáticamente.",
        };
    } catch (error) {
        console.error("[inscripciones] Error retirando inscripción pública:", error);

        return {
            ok: false,
            error: "No se ha podido retirar la inscripción. Contacta con la organización.",
        };
    }
}