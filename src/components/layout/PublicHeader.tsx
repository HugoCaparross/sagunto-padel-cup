"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import styles from "./PublicHeader.module.css";

const navigation = [
  { label: "Circuito", href: "/circuito" },
  { label: "Torneos", href: "/torneos" },
  { label: "Jugadores", href: "/jugadores" },
  { label: "Resultados", href: "/resultados" },
  { label: "Calendario", href: "/calendario" },
  { label: "Clubes", href: "/clubes" },
  { label: "Patrocinadores", href: "/patrocinadores" },
  { label: "Noticias", href: "/noticias" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.brand} href="/" aria-label="Inicio de Sagunto Padel Cup">
          <Image src="/spc-logo.png" alt="" width={82} height={82} priority />
          <span>Sagunto Padel Cup</span>
        </Link>

        <button
          className={styles.menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="public-navigation"
          aria-label={open ? "Cerrar navegación" : "Abrir navegación"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav
          id="public-navigation"
          className={`${styles.navigation} ${open ? styles.open : ""}`}
          aria-label="Navegación principal"
        >
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link className={styles.adminLink} href="/acceso-organizacion" onClick={() => setOpen(false)}>
            Organización
          </Link>
        </nav>
      </div>
    </header>
  );
}
