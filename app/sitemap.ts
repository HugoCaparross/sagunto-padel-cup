import type { MetadataRoute } from "next";
import { entradasFijas, supabaseConfigurado } from "@/lib/seo/sitemap";
import { url } from "@/lib/seo/url";
import { crearClienteAdmin } from "@/lib/supabase/server";

// El sitemap se genera en build y se regenera como mucho cada hora (ISR).
// Si Supabase no está configurado (build sin variables), se publican solo las rutas fijas
// hasta la siguiente regeneración. Un error de consulta lanza excepción: Next conserva la
// versión anterior en caché en lugar de publicar un sitemap incompleto.
export const revalidate = 3600;

// Durante el build no se puede fallar por Supabase: se publican las rutas fijas y la
// siguiente regeneración horaria incluye el contenido. En runtime se lanza el error
// para que Next conserve la versión anterior.
const EN_BUILD = process.env.NEXT_PHASE === "phase-production-build";

function sinConsultaDisponible(motivo: string): MetadataRoute.Sitemap {
  if (EN_BUILD) {
    console.warn(`[sitemap] Build sin datos de Supabase (${motivo}): solo rutas fijas hasta la siguiente regeneración.`);
    return entradasFijas();
  }
  throw new Error(`[sitemap] ${motivo}`);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!supabaseConfigurado()) {
    console.warn("[sitemap] Supabase no configurado: solo se incluyen las rutas fijas.");
    return entradasFijas();
  }

  const admin = crearClienteAdmin();

  let noticiasRes;
  let pruebasRes;
  let jugadoresRes;
  try {
    [noticiasRes, pruebasRes, jugadoresRes] = await Promise.all([
      admin.from("noticias").select("slug, updated_at").eq("publicada", true),
      admin.from("pruebas").select("slug, fecha_fin").neq("estado", "proxima"),
      admin.from("perfiles").select("slug, created_at").eq("visibilidad_publica", true),
    ]);
  } catch (e) {
    return sinConsultaDisponible(e instanceof Error ? e.message : "error desconocido");
  }

  const fallo = [noticiasRes, pruebasRes, jugadoresRes].find((r) => r.error);
  if (fallo?.error) {
    return sinConsultaDisponible(fallo.error.message);
  }

  const entradasNoticias: MetadataRoute.Sitemap = (noticiasRes.data ?? []).map((n) => ({
    url: url(`/noticias/${n.slug}`),
    lastModified: new Date(n.updated_at),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const entradasPruebas: MetadataRoute.Sitemap = (pruebasRes.data ?? []).map((p) => ({
    url: url(`/pruebas/${p.slug}`),
    lastModified: new Date(p.fecha_fin),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  // Solo jugadores con perfil público; la ficha usa slug legible.
  const entradasJugadores: MetadataRoute.Sitemap = (jugadoresRes.data ?? []).flatMap((j) =>
    j.slug
      ? [{
        url: url(`/jugadores/${j.slug}`),
        lastModified: new Date(j.created_at),
        changeFrequency: "weekly" as const,
        priority: 0.5,
      }]
      : []
  );

  return [...entradasFijas(), ...entradasNoticias, ...entradasPruebas, ...entradasJugadores];
}