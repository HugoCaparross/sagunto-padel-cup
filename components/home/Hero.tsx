import Image from "next/image";
import Link from "next/link";
import GoogleIcon from "@/components/ui/GoogleIcon";
import { ETIQUETAS_CATEGORIA, ETIQUETAS_ESTADO_PRUEBA } from "@/lib/constantes";
import { euros, fechaRangoPrueba } from "@/lib/formato";
import type { PruebaHome } from "@/lib/home/datos";
import s from "./home.module.css";

type Props = {
    temporada: string | null;
    proxima: PruebaHome | null;
    pruebas: number;
    proximaHref?: string;
};

function fechasDePrueba(prueba: PruebaHome): string {
    return fechaRangoPrueba(prueba.fechaInicio, prueba.fechaFin);
}

export default function Hero({ temporada, proxima, pruebas, proximaHref }: Props) {
    const inscripcionesAbiertas = proxima?.estado === "abierta";
    const href = proximaHref ?? proxima?.href ?? (proxima
        ? inscripcionesAbiertas
            ? `/inscribirse/${proxima.slug}`
            : `/pruebas/${proxima.slug}`
        : "/calendario");

    return (
        <section className={s.hero} aria-labelledby="hero-titulo">
            <div className={s.heroArt} aria-hidden="true">
                <Image src="/images/padel-hero.jpg" alt="" fill priority sizes="100vw" />
            </div>
            <div className={`container ${s.heroGrid}`}>
                <div className={s.heroCopy}>
                    <p className={s.kicker}>
                        Sagunto Padel Cup{temporada ? ` · Temporada ${temporada}` : ""}
                    </p>
                    <h1 id="hero-titulo" className={s.heroTitle}>Vive el pádel en Sagunto.</h1>
                    <p className={s.heroLead}>
                        {pruebas} pruebas. Un ranking individual.
                        <br />
                        Un destino: el Máster Final.
                    </p>
                    <div className={s.heroActions}>
                        <Link href={href} className="btn btn-cta">
                            <GoogleIcon name="calendar_month" />
                            {inscripcionesAbiertas ? "Inscribirme" : "Ver próxima prueba"}
                            <GoogleIcon name="arrow_forward" />
                        </Link>
                        <Link href="/ranking" className="btn btn-claro">
                            <GoogleIcon name="leaderboard" />
                            Consultar el ranking
                        </Link>
                    </div>
                </div>

                <article className={s.heroProxima} aria-labelledby="hero-proxima-titulo">
                    <div className={s.heroProximaImagen}>
                        <Image
                            src="/images/padel-court.jpg"
                            alt=""
                            fill
                            loading="eager"
                            sizes="(max-width: 768px) 100vw, 34vw"
                        />
                        <span className={s.heroProximaEstado}>
                            {proxima ? ETIQUETAS_ESTADO_PRUEBA[proxima.estado] : "Próximamente"}
                        </span>
                    </div>
                    <div className={s.heroProximaContenido}>
                        <div>
                            <p className={s.heroProximaEyebrow}>Próximo torneo</p>
                            <h2 id="hero-proxima-titulo" className={s.heroProximaTitulo}>
                                {proxima?.nombre ?? "Nuevas fechas en camino"}
                            </h2>
                        </div>
                        {proxima ? (
                            <>
                                <div className={s.heroProximaDatos}>
                                    <div>
                                        <GoogleIcon name="calendar_month" />
                                        <span>
                                            <small>Fecha</small>
                                            <strong className="spc-cifra">{fechasDePrueba(proxima)}</strong>
                                        </span>
                                    </div>
                                    <div>
                                        <GoogleIcon name="location_on" />
                                        <span>
                                            <small>Club</small>
                                            <strong>{proxima.sede}</strong>
                                        </span>
                                    </div>
                                </div>
                                <div className={s.heroProximaResumen}>
                                    <div>
                                        <span>Plazas disponibles</span>
                                        <strong className="spc-cifra">{proxima.plazasLibres} / {proxima.plazasMaximas}</strong>
                                    </div>
                                    <div>
                                        <span>Precio por pareja</span>
                                        <strong className="spc-cifra">{euros(proxima.precioCentimos)}</strong>
                                    </div>
                                </div>
                                <ul className={s.heroProximaCategorias} aria-label="Categorías">
                                    {proxima.categorias.map((categoria) => (
                                        <li key={categoria}>{ETIQUETAS_CATEGORIA[categoria]}</li>
                                    ))}
                                </ul>
                            </>
                        ) : (
                            <p className={s.heroProximaSinPrueba}>
                                Estamos preparando el calendario. Consulta las fechas en cuanto se publiquen.
                            </p>
                        )}
                        <Link href={href} className={s.heroProximaBoton}>
                            {!proxima || href === "/calendario"
                                ? "Ver calendario"
                                : inscripcionesAbiertas
                                    ? "Inscribirme"
                                    : "Ver detalles"}
                            <GoogleIcon name="arrow_forward" />
                        </Link>
                    </div>
                </article>
            </div>
        </section>
    );
}