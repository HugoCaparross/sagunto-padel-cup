
import Image from "next/image";
import Link from "next/link";
import GoogleIcon from "@/components/ui/GoogleIcon";
import s from "./home.module.css";
import c from "./ComoFunciona.module.css";

const PASOS = [
    {
        titulo: "Crea tu cuenta",
        texto: "Regístrate, confirma tu email y completa tu perfil.",
        imagen: "/images/padel-player.jpg",
        href: "/registro",
    },
    {
        titulo: "Elige prueba y categoría",
        texto: "Encuentra una fecha y una categoría que encajen contigo.",
        imagen: "/images/padel-court.jpg",
        href: "/calendario",
    },
    {
        titulo: "Paga en la prueba",
        texto: "Tu plaza queda confirmada con el organizador el primer día.",
        imagen: "/images/padel-woman.jpg",
        href: "/calendario",
    },
];

export default function ComoFunciona() {
    return (
        <section
            id="como-jugar"
            className={`${s.section} ${s.sectionLight}`}
        >
            <div className="container">

                {/* CABECERA */}

                <header className={s.pasosCabecera}>
                    <div>
                        <p className={s.circuitoEyebrow}>
                            Empieza a competir
                        </p>

                        <h2 className={s.sectionTitle}>
                            Tres pasos para jugar
                        </h2>
                    </div>

                    <p className={s.sectionText}>
                        De tu primera inscripción a tu próximo
                        partido, todo empieza aquí.
                    </p>
                </header>

                {/* TARJETAS */}

                <ol
                    className={c.pasos}
                    aria-label="Cómo inscribirte"
                >
                    {PASOS.map((paso, index) => (
                        <li key={paso.titulo}>
                            <Link
                                href={paso.href}
                                className={c.tarjeta}
                            >
                                {/* FOTOGRAFÍA */}

                                <span className={c.imagen}>
                                    <Image
                                        src={paso.imagen}
                                        alt=""
                                        fill
                                        sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                                    />
                                </span>

                                {/* DEGRADADO */}

                                <span
                                    className={c.degradado}
                                    aria-hidden="true"
                                />

                                {/* CONTENIDO */}

                                <span className={c.contenido}>

                                    <span className={c.numero}>
                                        Paso 0{index + 1}
                                    </span>

                                    <strong className={c.titulo}>
                                        {paso.titulo}
                                    </strong>

                                    <span className={c.descripcion}>
                                        {paso.texto}
                                    </span>

                                    <span
                                        className={c.flecha}
                                        aria-hidden="true"
                                    >
                                        <GoogleIcon name="arrow_outward" />
                                    </span>

                                </span>
                            </Link>
                        </li>
                    ))}
                </ol>

                {/* CTA */}

                <Link
                    href="/registro"
                    className={`btn btn-primario ${s.pasosCta}`}
                >
                    Crear mi cuenta
                    <GoogleIcon name="arrow_forward" />
                </Link>

            </div>
        </section>
    );
}
