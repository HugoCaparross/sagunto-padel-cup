
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import GoogleIcon from "@/components/ui/GoogleIcon";
import {
    NAVEGACION_MAS,
    NAVEGACION_PRINCIPAL,
} from "@/lib/navegacion";

export default function NavPrincipal() {
    const pathname = usePathname();

    const [abierto, setAbierto] = useState(false);

    const contenedor = useRef<HTMLLIElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    const masActivo = NAVEGACION_MAS.some(
        ({ href }) =>
            pathname === href ||
            pathname.startsWith(`${href}/`)
    );

    useEffect(() => {
        if (!abierto) return;

        function manejarTecla(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setAbierto(false);
                trigger.current?.focus();
            }
        }

        function manejarClick(event: MouseEvent) {
            if (
                event.target instanceof Node &&
                !contenedor.current?.contains(event.target)
            ) {
                setAbierto(false);
            }
        }

        document.addEventListener("keydown", manejarTecla);
        document.addEventListener("mousedown", manejarClick);

        return () => {
            document.removeEventListener("keydown", manejarTecla);
            document.removeEventListener("mousedown", manejarClick);
        };
    }, [abierto]);

    return (
        <nav
            aria-label="Navegación principal"
            className="spc-nav"
        >
            <ul className="spc-nav-list">

                {NAVEGACION_PRINCIPAL.map(({ href, texto }) => {
                    const activo =
                        pathname === href ||
                        pathname.startsWith(`${href}/`);

                    return (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={activo ? "page" : undefined}
                                className={`spc-nav-link ${activo ? "is-active" : ""
                                    }`}
                            >
                                {texto}
                            </Link>
                        </li>
                    );
                })}

                {/* DESPLEGABLE MÁS */}

                <li
                    ref={contenedor}
                    className="spc-nav-more"
                >
                    <button
                        ref={trigger}
                        type="button"
                        aria-expanded={abierto}
                        aria-haspopup="true"
                        aria-controls="navegacion-mas"
                        onClick={() =>
                            setAbierto((value) => !value)
                        }
                        className={`spc-nav-link spc-nav-trigger ${masActivo ? "is-active" : ""
                            }`}
                    >
                        Más

                        <GoogleIcon
                            name="keyboard_arrow_down"
                            className={`spc-nav-chevron ${abierto ? "is-open" : ""
                                }`}
                        />
                    </button>

                    <ul
                        id="navegacion-mas"
                        className={`spc-nav-dropdown ${abierto ? "is-open" : ""
                            }`}
                        aria-hidden={!abierto}
                        inert={!abierto}
                    >
                        <li className="spc-dropdown-heading">
                            Explora el circuito
                        </li>

                        {NAVEGACION_MAS.map(({ href, texto }) => {
                            const activo =
                                pathname === href ||
                                pathname.startsWith(`${href}/`);

                            return (
                                <li key={href}>
                                    <Link
                                        href={href}
                                        aria-current={
                                            activo ? "page" : undefined
                                        }
                                        onClick={() => setAbierto(false)}
                                        className={`spc-dropdown-link ${activo ? "is-active" : ""
                                            }`}
                                    >
                                        <span>{texto}</span>

                                        <GoogleIcon name="arrow_outward" />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </li>
            </ul>
        </nav>
    );
}
