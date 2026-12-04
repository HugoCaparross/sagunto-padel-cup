"use client";

import { useState, useSyncExternalStore } from "react";

type Props = {
    titulo: string;
    texto?: string;
    /** Si no se indica, se usa la URL actual de la página. */
    url?: string;
    className?: string;
};

const ICONO = {
    copiar: (
        <path d="M9 9h10v10H9zM5 15V5h10" />
    ),
    compartir: (
        <path d="M12 3v12M8 7l4-4 4 4M5 13v6h14v-6" />
    ),
    whatsapp: (
        <path d="M4 20l1.3-3.9A8 8 0 1 1 8.2 19z" />
    ),
    x: (
        <path d="M5 4l14 16M19 4L5 20" />
    ),
    facebook: (
        <path d="M14 8h2.5V4.5H14c-2.5 0-4 1.6-4 4.2V11H7.5v3.5H10V20h3.5v-5.5h2.5l.5-3.5h-3V8.7c0-.5.3-.7.5-.7z" />
    ),
};

function Icono({ forma }: { forma: keyof typeof ICONO }) {
    return (
        <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
        >
            {ICONO[forma]}
        </svg>
    );
}

const CLASE_BOTON =
    "inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-surface-alt focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-coral";

export default function BotonesCompartir({ titulo, texto, url, className = "" }: Props) {
    const [mensaje, setMensaje] = useState("");
    // La API nativa solo existe en el navegador: en el servidor se asume no disponible.
    const nativoDisponible = useSyncExternalStore(
        () => () => { },
        () => typeof navigator !== "undefined" && typeof navigator.share === "function",
        () => false
    );

    function enlace(): string {
        return url ?? window.location.href;
    }

    function avisar(texto: string) {
        setMensaje(texto);
        window.setTimeout(() => setMensaje(""), 2500);
    }

    async function copiarEnlace() {
        try {
            await navigator.clipboard.writeText(enlace());
            avisar("Enlace copiado");
        } catch {
            avisar("No se pudo copiar el enlace");
        }
    }

    async function compartirNativo() {
        try {
            await navigator.share({ title: titulo, text: texto, url: enlace() });
        } catch {
            // El usuario ha cancelado la acción: no es un error.
        }
    }

    function compartirEn(red: "whatsapp" | "x" | "facebook") {
        const u = encodeURIComponent(enlace());
        const t = encodeURIComponent(texto ? `${titulo} · ${texto}` : titulo);
        const destinos = {
            whatsapp: `https://wa.me/?text=${t}%20${u}`,
            x: `https://x.com/intent/post?text=${t}&url=${u}`,
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
        };
        window.open(destinos[red], "_blank", "noopener,noreferrer");
    }

    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`.trim()}>
            <span className="sr-only">Compartir</span>

            {nativoDisponible && (
                <button type="button" onClick={compartirNativo} className={CLASE_BOTON}>
                    <Icono forma="compartir" />
                    Compartir
                </button>
            )}

            <button type="button" onClick={() => compartirEn("whatsapp")} className={CLASE_BOTON} aria-label={`Compartir ${titulo} en WhatsApp`}>
                <Icono forma="whatsapp" />
                WhatsApp
            </button>

            <button type="button" onClick={() => compartirEn("x")} className={CLASE_BOTON} aria-label={`Compartir ${titulo} en X`}>
                <Icono forma="x" />
                X
            </button>

            <button type="button" onClick={() => compartirEn("facebook")} className={CLASE_BOTON} aria-label={`Compartir ${titulo} en Facebook`}>
                <Icono forma="facebook" />
                Facebook
            </button>

            <button type="button" onClick={copiarEnlace} className={CLASE_BOTON}>
                <Icono forma="copiar" />
                Copiar enlace
            </button>

            <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-success-texto">
                {mensaje}
            </p>
        </div>
    );
}