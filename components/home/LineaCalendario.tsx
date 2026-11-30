
import Image from "next/image";
import Link from "next/link";
import type { EstadoPrueba } from "@/lib/constantes";
import type { PruebaHome } from "@/lib/home/datos";
import GoogleIcon, { type GoogleIconName } from "@/components/ui/GoogleIcon";
import s from "./home.module.css";
import c from "./CalendarioTarjetas.module.css";

type Props = {
    pruebas: PruebaHome[];
    proximaId: string | null;
    temporada: string | null;
};

const ESTADO_TEXTO: Record<EstadoPrueba, string> = {
    proxima: "Próximamente",
    abierta: "Abierta",
    cerrada: "Cerrada",
    en_curso: "En curso",
    finalizada: "Finalizada",
};

const ESTADO_ICONO: Record<EstadoPrueba, GoogleIconName> = {
    proxima: "schedule",
    abierta: "event_available",
    cerrada: "schedule",
    en_curso: "sports_tennis",
    finalizada: "check_circle",
};

const FOTOS_PRUEBA = [
    "/images/padel-player.jpg",
    "/images/padel-woman.jpg",
    "/images/padel-court.jpg",
];

function rangoCorto(prueba: PruebaHome): string {
    const fecha = new Date(`${prueba.fechaInicio}T12:00:00Z`);

    const mes = fecha
        .toLocaleDateString("es-ES", {
            month: "short",
            timeZone: "UTC",
        })
        .replace(".", "");

    const mesCapitalizado =
        mes.charAt(0).toUpperCase() + mes.slice(1);

    return `${fecha.getUTCDate()} ${mesCapitalizado}`;
}

function fotoDePrueba(
    prueba: PruebaHome,
    indice: number
): string {
    if (prueba.esMaster) {
        return "/images/sagunto-castle.jpg";
    }

    return FOTOS_PRUEBA[indice % FOTOS_PRUEBA.length];
}

function textoEyebrow(
    prueba: PruebaHome,
    indice: number
): string {
    if (prueba.esMaster) {
        return "Gran final del circuito";
    }

    return indice === 0
        ? "Prueba destacada"
        : "Prueba del circuito";
}

export default function LineaCalendario({
    pruebas,
    proximaId,
    temporada,
}: Props) {
    const destacada =
        pruebas.find((prueba) => prueba.id === proximaId) ??
        pruebas.find(
            (prueba) =>
                prueba.estado === "abierta" ||
                prueba.estado === "proxima"
        ) ??
        pruebas[0];

    // Una destacada y dos pruebas secundarias como máximo.
    const tarjetas = destacada
        ? [
            destacada,
            ...pruebas
                .filter(
                    (prueba) => prueba.id !== destacada.id
                )
                .slice(0, 2),
        ]
        : [];

    return (
        <section className={`${s.section} ${s.sectionDark}`}>
            <div className={`container ${s.calFeatured}`}>

                {/* CABECERA */}

                <header className={s.calIntro}>
                    <p className={s.calIntroEyebrow}>
                        Próximas pruebas
                        {temporada
                            ? ` · Temporada ${temporada}`
                            : ""}
                    </p>

                    <h2 className={s.sectionTitle}>
                        Encuentra tu próxima pista.
                    </h2>

                    <p className={s.sectionText}>
                        Elige una fecha, prepara tu pareja y suma
                        puntos durante toda la temporada.
                    </p>

                    <Link
                        href="/calendario"
                        className="btn btn-claro"
                    >
                        Ver todas las pruebas
                        <GoogleIcon name="arrow_forward" />
                    </Link>
                </header>

                {/* TRES TARJETAS CON EL MISMO DISEÑO */}

                {tarjetas.length > 0 ? (
                    tarjetas.map((prueba, indice) => (
                        <Link
                            key={prueba.id}
                            href={
                                prueba.href ??
                                `/pruebas/${prueba.slug}`
                            }
                            className={c.card}
                            aria-label={`${prueba.nombre}, ${rangoCorto(prueba)}, ${ESTADO_TEXTO[prueba.estado]}`}
                        >
                            {/* IMAGEN DE FONDO */}

                            <span className={c.image}>
                                <Image
                                    src={fotoDePrueba(
                                        prueba,
                                        indice
                                    )}
                                    alt=""
                                    fill
                                    sizes="(max-width: 700px) 100vw, (max-width: 1023px) 50vw, 33vw"
                                />

                                <span
                                    className={c.overlay}
                                    aria-hidden="true"
                                />

                                {/* ESTADO */}

                                <span
                                    className={c.status}
                                    data-estado={prueba.estado}
                                >
                                    <GoogleIcon
                                        name={
                                            ESTADO_ICONO[
                                            prueba.estado
                                            ]
                                        }
                                    />

                                    {ESTADO_TEXTO[prueba.estado]}
                                </span>
                            </span>

                            {/* INFORMACIÓN SUPERPUESTA */}

                            <span className={c.content}>

                                <span className={c.eyebrow}>
                                    {textoEyebrow(
                                        prueba,
                                        indice
                                    )}
                                </span>

                                <strong className={c.title}>
                                    {prueba.nombre}
                                </strong>

                                {/* FECHA Y SEDE */}

                                <span className={c.meta}>
                                    <span>
                                        <GoogleIcon name="calendar_month" />
                                        {rangoCorto(prueba)}
                                    </span>

                                    <span>
                                        <GoogleIcon name="location_on" />
                                        {prueba.sede ||
                                            "Sede por confirmar"}
                                    </span>
                                </span>

                                {/* ENLACE */}

                                <span className={c.linkText}>
                                    <span>
                                        Descubrir prueba
                                    </span>

                                    <GoogleIcon name="arrow_forward" />
                                </span>

                            </span>
                        </Link>
                    ))
                ) : (
                    <div className={s.calSinPruebas}>
                        <GoogleIcon name="event" />

                        <p>
                            Estamos preparando las próximas
                            fechas del circuito.
                        </p>
                    </div>
                )}

            </div>
        </section>
    );
}
