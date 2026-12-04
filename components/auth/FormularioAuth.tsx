"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useState,
    useTransition,
    type FormEvent,
    type ReactNode,
} from "react";

import {
    establecerContrasena,
    iniciarSesion,
    recuperarContrasena,
    type AccionAuth,
} from "@/actions/auth";

import Aviso from "@/components/ui/Aviso";
import Boton from "@/components/ui/Boton";
import { ejecutarAccion } from "@/lib/cliente/ejecutar";

const CAMPO =
    "rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-sm";

function useEnvio() {
    const router = useRouter();

    const [pendiente, start] = useTransition();
    const [error, setError] = useState<string | null>(null);

    function enviar(accion: () => Promise<AccionAuth>) {
        start(async () => {
            setError(null);

            const res = await ejecutarAccion(accion);

            if (res.ok) {
                router.push(res.destino);
            } else {
                setError(res.error);
            }
        });
    }

    return {
        pendiente,
        error,
        enviar,
    };
}

function MensajeError({ texto }: { texto: string | null }) {
    if (!texto) return null;

    return <Aviso tipo="error">{texto}</Aviso>;
}

function Campo({
    etiqueta,
    children,
}: {
    etiqueta: string;
    children: ReactNode;
}) {
    return (
        <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--color-muted)]">{etiqueta}</span>
            {children}
        </label>
    );
}

// ---------------------------------------------------------
// LOGIN
// ---------------------------------------------------------
export function LoginForm({ siguiente }: { siguiente?: string }) {
    const { pendiente, error, enviar } = useEnvio();

    function alEnviar(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const f = new FormData(e.currentTarget);

        enviar(() =>
            iniciarSesion({
                email: String(f.get("email") ?? ""),
                password: String(f.get("password") ?? ""),
                siguiente,
            })
        );
    }

    return (
        <form onSubmit={alEnviar} className="space-y-4">
            <Campo etiqueta="Email">
                <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className={CAMPO}
                />
            </Campo>

            <Campo etiqueta="Contraseña">
                <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className={CAMPO}
                />
            </Campo>

            <MensajeError texto={error} />

            <Boton
                type="submit"
                disabled={pendiente}
                className="w-full"
            >
                {pendiente ? "Entrando…" : "Entrar"}
            </Boton>

            <div className="text-sm">
                <Link href="/recuperar" className="underline">
                    He olvidado la contraseña
                </Link>
            </div>
        </form>
    );
}

// ---------------------------------------------------------
// RECUPERAR CONTRASEÑA
// ---------------------------------------------------------
export function RecuperarForm() {
    const { pendiente, error, enviar } = useEnvio();

    function alEnviar(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const f = new FormData(e.currentTarget);

        enviar(() =>
            recuperarContrasena({
                email: String(f.get("email") ?? ""),
            })
        );
    }

    return (
        <form onSubmit={alEnviar} className="space-y-4">
            <Campo etiqueta="Email de tu cuenta">
                <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className={CAMPO}
                />
            </Campo>

            <MensajeError texto={error} />

            <Boton
                type="submit"
                disabled={pendiente}
                className="w-full"
            >
                Enviar enlace
            </Boton>
        </form>
    );
}

// ---------------------------------------------------------
// NUEVA CONTRASEÑA
// ---------------------------------------------------------
export function NuevaContrasenaForm() {
    const { pendiente, error, enviar } = useEnvio();

    function alEnviar(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const f = new FormData(e.currentTarget);

        enviar(() =>
            establecerContrasena({
                password: String(f.get("password") ?? ""),
                confirmacion: String(f.get("confirmacion") ?? ""),
            })
        );
    }

    return (
        <form onSubmit={alEnviar} className="space-y-4">
            <Campo etiqueta="Nueva contraseña (mínimo 10 caracteres)">
                <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={10}
                    className={CAMPO}
                />
            </Campo>

            <Campo etiqueta="Repite la contraseña">
                <input
                    name="confirmacion"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={10}
                    className={CAMPO}
                />
            </Campo>

            <MensajeError texto={error} />

            <Boton
                type="submit"
                disabled={pendiente}
                className="w-full"
            >
                Guardar contraseña
            </Boton>
        </form>
    );
}