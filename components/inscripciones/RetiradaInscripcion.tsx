"use client";

import { useState, useTransition } from "react";
import { retirarInscripcionPublica } from "@/actions/inscripciones-publicas";
import Aviso from "@/components/ui/Aviso";

export default function RetiradaInscripcion({
    token,
}: {
    token: string;
}) {
    const [confirmada, setConfirmada] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pendiente, startTransition] = useTransition();

    function retirar() {
        setError(null);

        startTransition(async () => {
            const resultado = await retirarInscripcionPublica({ token });

            if (!resultado.ok) {
                setError(resultado.error);
                return;
            }

            setConfirmada(true);
        });
    }

    if (confirmada) {
        return (
            <section className="card space-y-4 p-6">
                <h1 className="text-2xl font-semibold">
                    Inscripción retirada
                </h1>

                <p className="text-sm text-muted">
                    La retirada se ha registrado correctamente.
                </p>

                <a href="/calendario" className="btn btn-primario inline-flex">
                    Volver al calendario
                </a>
            </section>
        );
    }

    return (
        <section className="card space-y-4 p-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-coral-texto">
                Sagunto Padel Cup
            </p>

            <h1 className="text-2xl font-semibold">
                Retirar inscripción
            </h1>

            <p className="text-sm leading-relaxed text-muted">
                Vas a retirar la inscripción completa de la pareja.
                Esta acción libera la plaza y, si existe lista de espera,
                puede promocionar a la siguiente pareja.
            </p>

            <p className="text-sm text-muted">
                El enlace solo funciona una vez y hasta el inicio de la prueba.
            </p>

            {error && <Aviso tipo="error">{error}</Aviso>}

            <button
                type="button"
                onClick={retirar}
                disabled={pendiente}
                className="btn btn-primario w-full disabled:opacity-50"
            >
                {pendiente
                    ? "Procesando retirada…"
                    : "Confirmar retirada"}
            </button>
        </section>
    );
}