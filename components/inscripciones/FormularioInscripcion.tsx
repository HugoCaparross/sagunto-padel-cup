"use client";

import { useState, useTransition, type FormEvent } from "react";
import { crearInscripcionPublica } from "@/actions/inscripciones-publicas";
import { ETIQUETAS_CATEGORIA, type Categoria } from "@/lib/constantes";
import { euros, fechaRangoPrueba } from "@/lib/formato";
import Aviso from "@/components/ui/Aviso";

type JugadorForm = {
    nombre: string;
    apellidos: string;
    telefono: string;
    correo: string;
    aceptaPrivacidad: boolean;
    confirmaMayoria: boolean;
    consentimientoImagen: boolean;
    visibilidadPublica: boolean;
};

export type DatosInscripcion = {
    prueba: {
        id: string;
        slug: string;
        nombre: string;
        sede: string;
        fechaInicio: string;
        fechaFin: string;
        precioCentimos: number;
        estado: string;
    };
    categorias: Categoria[];
    plazasLibres: number;
};

const inputClass =
    "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-coral focus:ring-2 focus:ring-coral/15";

function Campo({
    etiqueta,
    name,
    type = "text",
    required = true,
    autoComplete,
}: {
    etiqueta: string;
    name: string;
    type?: "text" | "email" | "tel";
    required?: boolean;
    autoComplete?: string;
}) {
    return (
        <label className="grid gap-1.5 text-sm">
            <span className="font-medium">
                {etiqueta}{required ? " *" : ""}
            </span>

            <input
                className={inputClass}
                name={name}
                type={type}
                required={required}
                autoComplete={autoComplete}
                maxLength={type === "email" ? 160 : 100}
            />
        </label>
    );
}

function DatosJugador({
    titulo,
    prefijo,
}: {
    titulo: string;
    prefijo: "jugador1" | "jugador2";
}) {
    return (
        <fieldset className="space-y-4 rounded-xl border border-border p-4 sm:p-5">
            <legend className="px-2 text-base font-semibold">
                {titulo}
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                    etiqueta="Nombre"
                    name={`${prefijo}.nombre`}
                    autoComplete="given-name"
                />

                <Campo
                    etiqueta="Apellidos"
                    name={`${prefijo}.apellidos`}
                    autoComplete="family-name"
                />

                <Campo
                    etiqueta="Teléfono"
                    name={`${prefijo}.telefono`}
                    type="tel"
                    autoComplete="tel"
                />

                <Campo
                    etiqueta="Correo electrónico"
                    name={`${prefijo}.correo`}
                    type="email"
                    required={false}
                    autoComplete="email"
                />
            </div>

            <div className="space-y-3 border-t border-border pt-4 text-sm leading-relaxed">
                <label className="flex items-start gap-2.5">
                    <input
                        type="checkbox"
                        name={`${prefijo}.aceptaPrivacidad`}
                        required
                        className="mt-1 accent-[var(--color-coral)]"
                    />

                    <span>
                        He leído y acepto la{" "}
                        <a
                            href="/privacidad"
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                        >
                            política de privacidad
                        </a>.
                        <strong> (obligatorio)</strong>
                    </span>
                </label>

                <label className="flex items-start gap-2.5">
                    <input
                        type="checkbox"
                        name={`${prefijo}.confirmaMayoria`}
                        required
                        className="mt-1 accent-[var(--color-coral)]"
                    />

                    <span>
                        Confirmo que soy mayor de edad o que cuento con
                        autorización de mi tutor legal.
                        <strong> (obligatorio)</strong>
                    </span>
                </label>

                <label className="flex items-start gap-2.5">
                    <input
                        type="checkbox"
                        name={`${prefijo}.consentimientoImagen`}
                        className="mt-1 accent-[var(--color-coral)]"
                    />

                    <span>
                        Autorizo el uso de mi imagen en fotografías y vídeos
                        del circuito. (opcional)
                    </span>
                </label>

                <label className="flex items-start gap-2.5">
                    <input
                        type="checkbox"
                        name={`${prefijo}.visibilidadPublica`}
                        className="mt-1 accent-[var(--color-coral)]"
                    />

                    <span>
                        Autorizo que mi nombre aparezca en los rankings y
                        resultados públicos del circuito. (opcional)
                    </span>
                </label>
            </div>
        </fieldset>
    );
}

function leerJugador(
    form: FormData,
    prefijo: "jugador1" | "jugador2"
): JugadorForm {
    return {
        nombre: String(form.get(`${prefijo}.nombre`) ?? ""),
        apellidos: String(form.get(`${prefijo}.apellidos`) ?? ""),
        telefono: String(form.get(`${prefijo}.telefono`) ?? ""),
        correo: String(form.get(`${prefijo}.correo`) ?? ""),
        aceptaPrivacidad: form.get(`${prefijo}.aceptaPrivacidad`) === "on",
        confirmaMayoria: form.get(`${prefijo}.confirmaMayoria`) === "on",
        consentimientoImagen: form.get(`${prefijo}.consentimientoImagen`) === "on",
        visibilidadPublica: form.get(`${prefijo}.visibilidadPublica`) === "on",
    };
}

export default function FormularioInscripcion({
    datos,
}: {
    datos: DatosInscripcion;
}) {
    const { prueba, categorias, plazasLibres } = datos;

    const [categoria, setCategoria] = useState<Categoria | "">(
        categorias.length === 1 ? categorias[0] : ""
    );

    const [modalidad, setModalidad] = useState<
        "masculina" | "femenina" | "mixta"
    >("masculina");

    const [resultado, setResultado] = useState<{
        estado: string;
        retiradaUrl: string;
    } | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [pendiente, startTransition] = useTransition();

    function enviar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!categoria) {
            setError("Selecciona una categoría.");
            return;
        }

        const form = new FormData(event.currentTarget);

        const jugador1 = leerJugador(form, "jugador1");
        const jugador2 = leerJugador(form, "jugador2");

        setError(null);

        startTransition(async () => {
            const respuesta = await crearInscripcionPublica({
                pruebaId: prueba.id,
                categoria,
                modalidad,
                jugador1,
                jugador2,
            });

            if (!respuesta.ok) {
                setError(respuesta.error);
                return;
            }

            setResultado({
                estado: respuesta.estado,
                retiradaUrl: respuesta.retiradaUrl,
            });
        });
    }

    if (prueba.estado !== "abierta") {
        return (
            <section className="card space-y-2 p-6">
                <h1 className="text-xl font-semibold">{prueba.nombre}</h1>
                <p className="text-sm text-muted">
                    Las inscripciones de esta prueba no están abiertas.
                </p>
            </section>
        );
    }

    if (categorias.length === 0) {
        return (
            <section className="card space-y-2 p-6">
                <h1 className="text-xl font-semibold">{prueba.nombre}</h1>
                <p className="text-sm text-muted">
                    Todavía no hay categorías configuradas para esta prueba.
                </p>
            </section>
        );
    }

    if (resultado) {
        const enEspera = resultado.estado === "lista_espera";

        return (
            <section
                className="card space-y-5 p-6 md:p-8"
                aria-live="polite"
            >
                <span className="inline-flex rounded-full bg-sage/20 px-3 py-1 text-sm font-semibold text-navy">
                    Inscripción registrada
                </span>

                <h1 className="text-2xl font-semibold">
                    {enEspera
                        ? "Habéis entrado en lista de espera"
                        : "¡Ya estáis inscritos!"}
                </h1>

                <p className="text-sm leading-relaxed text-muted">
                    {enEspera
                        ? "La prueba ha alcanzado su capacidad actual. La organización os avisará si se libera una plaza."
                        : "La pareja ha quedado registrada. El pago se realiza presencialmente en el club el día de la prueba."}
                </p>

                <div className="rounded-lg border border-border bg-surface p-4">
                    <h2 className="font-semibold">
                        Enlace privado de retirada
                    </h2>

                    <p className="mt-1 text-sm text-muted">
                        Guarda este enlace. Permite retirar la inscripción
                        hasta el inicio de la prueba y solo puede utilizarse
                        una vez.
                    </p>

                    <a
                        href={resultado.retiradaUrl}
                        className="mt-3 inline-block break-all text-sm underline"
                    >
                        {resultado.retiradaUrl}
                    </a>
                </div>

                <a href="/calendario" className="btn btn-primario inline-flex">
                    Volver al calendario
                </a>
            </section>
        );
    }

    return (
        <section className="space-y-5" aria-live="polite">
            <header className="space-y-2">
                <p className="text-sm font-semibold uppercase tracking-wider text-coral-texto">
                    Inscripción de pareja
                </p>

                <h1 className="text-2xl font-semibold">{prueba.nombre}</h1>

                <p className="text-sm text-muted">
                    No necesitáis crear una cuenta. Completad los datos de
                    los dos jugadores.
                </p>
            </header>

            <div
                className="card grid gap-3 p-5 sm:grid-cols-3"
                aria-label="Resumen de la prueba"
            >
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Fecha
                    </p>
                    <p className="mt-1 font-medium">
                        {fechaRangoPrueba(prueba.fechaInicio, prueba.fechaFin)}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Sede
                    </p>
                    <p className="mt-1 font-medium">{prueba.sede}</p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Precio por pareja
                    </p>
                    <p className="mt-1 font-medium">
                        {euros(prueba.precioCentimos)}
                    </p>
                </div>
            </div>

            {plazasLibres === 0 && (
                <Aviso tipo="aviso">
                    La capacidad publicada está completa. Podréis registraros
                    en lista de espera.
                </Aviso>
            )}

            <form onSubmit={enviar} className="space-y-5">
                <div className="card space-y-4 p-5">
                    <h2 className="text-base font-semibold">
                        Datos de la inscripción
                    </h2>

                    <fieldset className="space-y-2">
                        <legend className="text-sm font-medium">
                            Modalidad
                        </legend>

                        <div className="grid grid-cols-3 gap-2">
                            {([
                                ["masculina", "Masculina"],
                                ["femenina", "Femenina"],
                                ["mixta", "Mixta"],
                            ] as const).map(([valor, etiqueta]) => (
                                <label
                                    key={valor}
                                    className={`cursor-pointer rounded-lg border p-3 text-center text-sm font-medium ${modalidad === valor
                                            ? "border-coral bg-coral/10"
                                            : "border-border"
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="modalidad"
                                        value={valor}
                                        checked={modalidad === valor}
                                        onChange={() => setModalidad(valor)}
                                        className="sr-only"
                                    />
                                    {etiqueta}
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset className="space-y-2">
                        <legend className="text-sm font-medium">
                            Categoría
                        </legend>

                        <div className="grid gap-2 sm:grid-cols-2">
                            {categorias.map((valor) => (
                                <label
                                    key={valor}
                                    className={`cursor-pointer rounded-lg border p-3 text-sm font-medium ${categoria === valor
                                            ? "border-coral bg-coral/10"
                                            : "border-border"
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="categoria"
                                        value={valor}
                                        checked={categoria === valor}
                                        onChange={() => setCategoria(valor)}
                                        className="mr-2 accent-[var(--color-coral)]"
                                    />
                                    {ETIQUETAS_CATEGORIA[valor]}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                </div>

                <DatosJugador titulo="Jugador 1" prefijo="jugador1" />
                <DatosJugador titulo="Jugador 2" prefijo="jugador2" />

                <p className="rounded-lg bg-surface p-4 text-sm leading-relaxed">
                    El pago se realiza presencialmente en el club. Al enviar
                    la inscripción, ambos jugadores quedan registrados en
                    la pareja y se guardan por separado sus consentimientos.
                </p>

                {error && <Aviso tipo="error">{error}</Aviso>}

                <button
                    type="submit"
                    disabled={!categoria || pendiente}
                    className="btn btn-primario w-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {pendiente
                        ? "Registrando pareja…"
                        : "Confirmar inscripción de la pareja"}
                </button>
            </form>
        </section>
    );
}