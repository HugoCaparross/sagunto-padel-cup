"use server";

import { revalidatePath } from "next/cache";
import { invalidarRanking } from "@/lib/ranking/invalidar";
import { crearClienteServidor } from "@/lib/supabase/server";

export type AccionRecalcular = { ok: true } | { ok: false; error: string };

/**
 * Recalcula el ranking de jugadores bajo demanda (solo organizador).
 * Úsalo tras aplicar la migración, o si se sospecha que la tabla no está al día.
 */
export async function recalcularRanking(): Promise<AccionRecalcular> {
    const supabase = await crearClienteServidor();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "No autorizado" };

    const { data: perfil } = await supabase
        .from("perfiles")
        .select("rol")
        .eq("id", user.id)
        .single();
    if (perfil?.rol !== "organizador") return { ok: false, error: "No autorizado" };

    try {
        await invalidarRanking();
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "Error inesperado" };
    }

    revalidatePath("/jugadores");
    revalidatePath("/ranking");
    return { ok: true };
}