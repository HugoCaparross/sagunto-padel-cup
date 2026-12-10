"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarRange,
  LayoutDashboard,
  Trophy,
  UserRound,
  UsersRound,
  Swords,
  Clock3,
  Building2,
  BadgeDollarSign,
  Tags,
  GitBranch,
  FileClock,
  Newspaper,
  History,
  Settings,
  LogOut,
} from "lucide-react";
import styles from "./AdminSidebar.module.css";

const navigation = [
  { label: "Resumen", href: "/admin", icon: LayoutDashboard },
  { label: "Historial", href: "/admin/importacion-historica", icon: History },
  { label: "Torneos", href: "/admin/torneos", icon: CalendarRange },
  { label: "Categorías", href: "/admin/categorias", icon: Tags },
  { label: "Inscripciones", href: "/admin/inscripciones", icon: BadgeDollarSign },
  { label: "Jugadores", href: "/admin/jugadores", icon: UserRound },
  { label: "Parejas", href: "/admin/parejas", icon: UsersRound },
  { label: "Cuadros", href: "/admin/cuadros", icon: GitBranch },
  { label: "Partidos", href: "/admin/partidos", icon: Swords },
  { label: "Horarios y pistas", href: "/admin/horarios", icon: Clock3 },
  { label: "Resultados", href: "/admin/resultados", icon: Trophy },
  { label: "Clubes", href: "/admin/clubes", icon: Building2 },
  { label: "Patrocinadores", href: "/admin/patrocinadores", icon: Clock3 },
  { label: "Noticias", href: "/admin/noticias", icon: Newspaper },
  { label: "Auditoría", href: "/admin/auditoria", icon: FileClock },
  { label: "Configuración", href: "/admin/configuracion", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <Link className={styles.brand} href="/admin">
        SPC <span>Organización</span>
      </Link>
      <nav aria-label="Navegación administrativa">
        {navigation.map((item) => {
          const active = item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? styles.active : ""}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link className={styles.exit} href="/">
        <LogOut size={18} />
        Volver a la web
      </Link>
    </aside>
  );
}
