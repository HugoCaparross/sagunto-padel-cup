"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { invalidarRanking } from "@/lib/ranking/invalidar";
import type { z } from "zod";
import { registrarConsentimiento } from "@/actions/legal";
import { usuarioActual } from "@/lib/auth/organizador";
import { rutaSegura } from "@/lib/auth/rutas";
import { crearClienteServidor } from "@/lib/supabase/server";
import {
    esquemaLogin,
    esquemaNuevaContrasena,
    esquemaOnboarding,
    esquemaRecuperar,
} from "@/lib/validadores/auth";

export type AccionAuth = { ok: true; destino: string } | { ok: false; error: string };

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const ERROR_GENERICO = "No se pudo completar la operación. Inténtalo de nuevo.";

function primerError(e: z.ZodError): string {
    return e.issues[0].message;
}

// ---------------------------------------------------------
// Entrar
// ---------------------------------------------------------
export async function iniciarSesion(entrada: unknown): Promise<AccionAuth> {
    const parseo = esquemaLogin.safeParse(entrada);
    if (!parseo.success) return { ok: false, error: primerError(parseo.error) };

    const supabase = await crearClienteServidor();
    const { data, error } = await supabase.auth.signInWithPassword({
        email: parseo.data.email,
        password: parseo.data.password,
    });

    if (error || !data.user) {
        return { ok: false, error: "Email o contraseña incorrectos" };
    }

    // El acceso de la plataforma queda reservado a la organización.
    // Los jugadores participarán sin crear una cuenta ni iniciar sesión.
    const { data: perfil } = await supabase
        .from("perfiles")
        .select("rol")
        .eq("id", data.user.id)
        .maybeSingle<{ rol: string }>();

    if (perfil?.rol !== "organizador") {
        await supabase.auth.signOut();

        return {
            ok: false,
            error: "El acceso está reservado a la organización del circuito.",
        };
    }

    return {
        ok: true,
        destino: rutaSegura(parseo.data.siguiente, "/admin"),
    };
}

// ---------------------------------------------------------
// Registro: desactivado para jugadores
// ---------------------------------------------------------
export async function registrarse(_entrada: unknown): Promise<AccionAuth> {
    // Se conserva temporalmente la exportación para evitar romper imports
    // antiguos mientras se retiran los componentes de registro.
    return {
        ok: false,
        error: "El registro de jugadores está desactivado. Inscríbete directamente en una prueba.",
    };
}

// ---------------------------------------------------------
// Recuperar contraseña: la respuesta es siempre la misma
// ---------------------------------------------------------
export async function recuperarContrasena(entrada: unknown): Promise<AccionAuth> {
    const parseo = esquemaRecuperar.safeParse(entrada);

    if (!parseo.success) {
        return { ok: false, error: primerError(parseo.error) };
    }

    const supabase = await crearClienteServidor();

    await supabase.auth.resetPasswordForEmail(parseo.data.email, {
        redirectTo: `${SITE()}/confirmar?next=/nueva-contrasena`,
    });

    return {
        ok: true,
        destino: "/verificar?tipo=recuperar",
    };
}

// ---------------------------------------------------------
// Establecer nueva contraseña (tras el enlace de recuperación)
// ---------------------------------------------------------
export async function establecerContrasena(entrada: unknown): Promise<AccionAuth> {
    const parseo = esquemaNuevaContrasena.safeParse(entrada);

    if (!parseo.success) {
        return { ok: false, error: primerError(parseo.error) };
    }

    const supabase = await crearClienteServidor();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return {
            ok: false,
            error: "El enlace ha caducado. Pide uno nuevo.",
        };
    }

    const { error } = await supabase.auth.updateUser({
        password: parseo.data.password,
    });

    if (error) {
        return { ok: false, error: ERROR_GENERICO };
    }

    return {
        ok: true,
        destino: "/cuenta",
    };
}

// ---------------------------------------------------------
// Onboarding: consentimientos y datos del perfil
// Cada consentimiento queda registrado con fecha y documento vigente.
// ---------------------------------------------------------
export async function completarOnboarding(entrada: unknown): Promise<AccionAuth> {
    const parseo = esquemaOnboarding.safeParse(entrada);

    if (!parseo.success) {
        return { ok: false, error: primerError(parseo.error) };
    }

    const d = parseo.data;

    const usuarioId = await usuarioActual();

    if (!usuarioId) {
        return {
            ok: false,
            error: "Tu sesión ha caducado. Vuelve a entrar.",
        };
    }

    const privacidad = await registrarConsentimiento({
        tipo: "privacidad",
        concedido: true,
    });

    if (!privacidad.ok) {
        return { ok: false, error: privacidad.error };
    }

    const mayoria = await registrarConsentimiento({
        tipo: "mayoria_o_tutor",
        concedido: true,
    });

    if (!mayoria.ok) {
        return { ok: false, error: mayoria.error };
    }

    const imagen = await registrarConsentimiento({
        tipo: "imagen",
        concedido: d.consentimientoImagen,
    });

    if (!imagen.ok) {
        return { ok: false, error: imagen.error };
    }

    const supabase = await crearClienteServidor();

    const { error } = await supabase
        .from("perfiles")
        .update({
            nombre: d.nombre,
            talla_camiseta: d.tallaCamiseta,
            consentimiento_imagen: d.consentimientoImagen,
            visibilidad_publica: d.visibilidadPublica,
            onboarding_completado_at: new Date().toISOString(),
        })
        .eq("id", usuarioId);

    if (error) {
        return { ok: false, error: ERROR_GENERICO };
    }

    revalidatePath("/cuenta");
    revalidatePath("/jugadores");

    await invalidarRanking();

    return {
        ok: true,
        destino: "/cuenta",
    };
}

// ---------------------------------------------------------
// Salir (se usa desde un <form action>)
// ---------------------------------------------------------
export async function cerrarSesion(): Promise<void> {
    const supabase = await crearClienteServidor();

    await supabase.auth.signOut();

    redirect("/");
}