import { describe, expect, it } from "vitest";
import { entradasFijas, RUTAS_FIJAS, supabaseConfigurado } from "@/lib/seo/sitemap";

const PRIVADAS = ["/cuenta", "/admin", "/login", "/registro", "/verificar", "/buscar-pareja", "/jugadores", "/onboarding", "/inscribirse"];

describe("sitemap: rutas fijas", () => {
    it("no incluye ninguna ruta privada", () => {
        for (const { ruta } of RUTAS_FIJAS) {
            for (const privada of PRIVADAS) {
                expect(ruta === privada || ruta.startsWith(`${privada}/`)).toBe(false);
            }
        }
    });

    it("genera URLs absolutas a partir de NEXT_PUBLIC_SITE_URL", () => {
        const anterior = process.env.NEXT_PUBLIC_SITE_URL;
        process.env.NEXT_PUBLIC_SITE_URL = "https://sagunto.example";
        try {
            const urls = entradasFijas().map((e) => e.url);
            expect(urls).toContain("https://sagunto.example/");
            expect(urls).toContain("https://sagunto.example/calendario");
            expect(urls.every((u) => u.startsWith("https://sagunto.example/"))).toBe(true);
        } finally {
            process.env.NEXT_PUBLIC_SITE_URL = anterior;
        }
    });

    it("no repite rutas", () => {
        const rutas = RUTAS_FIJAS.map((r) => r.ruta);
        expect(new Set(rutas).size).toBe(rutas.length);
    });
});

describe("sitemap: configuración de Supabase", () => {
    it("detecta cuándo faltan las variables de servidor", () => {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const secreta = process.env.SUPABASE_SECRET_KEY;
        try {
            delete process.env.NEXT_PUBLIC_SUPABASE_URL;
            delete process.env.SUPABASE_SECRET_KEY;
            expect(supabaseConfigurado()).toBe(false);

            process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
            expect(supabaseConfigurado()).toBe(false);

            process.env.SUPABASE_SECRET_KEY = "clave";
            expect(supabaseConfigurado()).toBe(true);
        } finally {
            if (url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
            else process.env.NEXT_PUBLIC_SUPABASE_URL = url;
            if (secreta === undefined) delete process.env.SUPABASE_SECRET_KEY;
            else process.env.SUPABASE_SECRET_KEY = secreta;
        }
    });
});