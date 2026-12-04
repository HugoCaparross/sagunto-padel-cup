import type { MetadataRoute } from "next";
import { url } from "@/lib/seo/url";

// Rutas fijas de la web pública. Las rutas privadas (cuenta, admin, login, verificación)
// no se incluyen nunca. Cualquier ruta nueva que sea pública debe añadirse aquí.
export const RUTAS_FIJAS: {
    ruta: string;
    prioridad: number;
    frecuencia: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
}[] = [
        { ruta: "/", prioridad: 1, frecuencia: "daily" },
        { ruta: "/calendario", prioridad: 0.9, frecuencia: "weekly" },
        { ruta: "/ranking", prioridad: 0.9, frecuencia: "daily" },
        { ruta: "/jugadores", prioridad: 0.7, frecuencia: "weekly" },
        { ruta: "/noticias", prioridad: 0.8, frecuencia: "weekly" },
        { ruta: "/premios", prioridad: 0.6, frecuencia: "monthly" },
        { ruta: "/patrocinadores", prioridad: 0.6, frecuencia: "monthly" },
        { ruta: "/circuito", prioridad: 0.6, frecuencia: "monthly" },
        { ruta: "/puntos", prioridad: 0.6, frecuencia: "monthly" },
        { ruta: "/faq", prioridad: 0.5, frecuencia: "monthly" },
        { ruta: "/contacto", prioridad: 0.4, frecuencia: "yearly" },
        { ruta: "/reglamento", prioridad: 0.4, frecuencia: "monthly" },
        { ruta: "/condiciones", prioridad: 0.3, frecuencia: "yearly" },
        { ruta: "/privacidad", prioridad: 0.3, frecuencia: "yearly" },
        { ruta: "/cookies", prioridad: 0.3, frecuencia: "yearly" },
        { ruta: "/aviso-legal", prioridad: 0.3, frecuencia: "yearly" },
    ];

export function entradasFijas(): MetadataRoute.Sitemap {
    return RUTAS_FIJAS.map((r) => ({
        url: url(r.ruta),
        changeFrequency: r.frecuencia,
        priority: r.prioridad,
    }));
}

// true si las variables que necesita Supabase en el servidor están definidas.
export function supabaseConfigurado(): boolean {
    return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}