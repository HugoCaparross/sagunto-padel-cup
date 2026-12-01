"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import GoogleIcon from "@/components/ui/GoogleIcon";
import Logo from "@/components/brand/Logo";
import MobileMenu from "@/components/layout/MobileMenu";
import NavPrincipal from "@/components/layout/NavPrincipal";
import { crearClienteNavegador } from "@/lib/supabase/client";

type Props = {
    // Si la página ya conoce la sesión (áreas de jugador), se pasa desde el servidor.
    // Si no se pasa (páginas públicas estáticas), se detecta en el navegador.
    logueado?: boolean;
    accionSalir?: () => Promise<void>;
};

export default function SiteHeaderClient({
    logueado: logueadoServidor,
    accionSalir,
}: Props) {
    const router = useRouter();
    const [scrolled, setScrolled] = useState(false);
    const [logueadoNavegador, setLogueadoNavegador] = useState(false);
    const logueado = logueadoServidor ?? logueadoNavegador;

    useEffect(() => {
        if (logueadoServidor !== undefined) return;

        const cliente = crearClienteNavegador();
        cliente.auth.getUser().then(({ data }) => setLogueadoNavegador(Boolean(data.user)));
        const { data: suscripcion } = cliente.auth.onAuthStateChange((_evento, sesion) => {
            setLogueadoNavegador(Boolean(sesion?.user));
        });

        return () => suscripcion.subscription.unsubscribe();
    }, [logueadoServidor]);

    async function salirEnNavegador() {
        await crearClienteNavegador().auth.signOut();
        router.push("/");
        router.refresh();
    }

    useEffect(() => {
        const actualizar = () => {
            setScrolled(window.scrollY > 36);
        };

        actualizar();

        window.addEventListener("scroll", actualizar, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", actualizar);
        };
    }, []);

    return (
        <header
            className={`site-header spc-header z-40 text-white ${scrolled ? "site-header-home-scrolled" : ""
                }`}
            style={{ height: "var(--header-height)" }}
        >
            <div className="container spc-header-inner">

                {/* LOGOTIPO */}

                <Link
                    href="/"
                    aria-label="Sagunto Padel Cup - Inicio"
                    className="site-logo spc-header-logo"
                >
                    <Logo />
                </Link>

                {/* NAVEGACIÓN */}

                <NavPrincipal />

                {/* ACCIONES */}

                <div className="spc-header-actions">

                    <Link
                        href={logueado ? "/cuenta" : "/login"}
                        className="spc-header-login"
                        aria-label={
                            logueado
                                ? "Mi panel de jugador"
                                : "Iniciar sesión"
                        }
                    >
                        <GoogleIcon name="person" />

                        <span>
                            {logueado ? "Mi cuenta" : "Iniciar sesión"}
                        </span>
                    </Link>

                    <Link
                        href="/calendario"
                        className="btn btn-primario site-header-cta spc-header-register"
                    >
                        Inscribirse
                        <GoogleIcon name="arrow_forward" />
                    </Link>

                    <MobileMenu
                        logueado={logueado}
                        accionSalir={accionSalir ?? salirEnNavegador}
                    />
                </div>
            </div>
        </header>
    );
}