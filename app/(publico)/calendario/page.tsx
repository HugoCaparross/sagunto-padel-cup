import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  Sparkles,
  Trophy,
} from "lucide-react";

import { fechaRangoPrueba } from "@/lib/formato";
import { listarPruebasPublicas } from "@/lib/pruebas/publico";

import CalendarBrowser from "./CalendarBrowser";
import "./page.module.css";

import { cargarPublico } from "@/lib/publico/cargar";
import AvisoCarga from "@/components/ui/AvisoCarga";
export const metadata = {
  title: "Calendario | Sagunto Padel Cup",
  description:
    "Consulta las pruebas de Sagunto Padel Cup, sus fechas, categorías, sedes y estado de inscripción.",
};

export default async function CalendarioPage() {
  const resPruebas = await cargarPublico("calendario", listarPruebasPublicas);
  const cargaOk = resPruebas.ok;
  const pruebas = resPruebas.ok ? resPruebas.datos : [];

  const abiertas = pruebas.filter((p) => p.estado === "abierta").length;
  const finalizadas = pruebas.filter((p) => p.estado === "finalizada").length;
  const proxima = pruebas.find((p) => p.estado !== "finalizada" && !p.esMaster) ?? null;

  return (
    <main className="spc-calendar">
      {/* HERO */}

      <section className="spc-calendar-hero">
        <div className="spc-calendar-hero__image" aria-hidden="true" />

        <div className="spc-calendar-container spc-calendar-hero__content">
          <p className="spc-calendar-eyebrow">
            <CalendarDays size={15} aria-hidden="true" />
            SAGUNTO PADEL CUP · TEMPORADA 2026 / 2027
          </p>

          <h1>El circuito se juega aquí.</h1>

          <p className="spc-calendar-hero__description">
            Todas las pruebas, fechas y sedes de la temporada.
            Encuentra tu próxima cita y prepárate para competir.
          </p>

          <a href="#pruebas" className="spc-calendar-hero__link">
            Explorar calendario
            <ChevronRight size={17} aria-hidden="true" />
          </a>
        </div>

        <div className="spc-calendar-hero__bottom">
          <span>UNA TEMPORADA. VARIAS PRUEBAS. UN MISMO CIRCUITO.</span>
          <span>SAGUNTO · COMUNITAT VALENCIANA</span>
        </div>
      </section>

      <div className="spc-calendar-container spc-calendar-content">
        {/* RESUMEN */}

        <section className="spc-calendar-stats" aria-label="Resumen de temporada">
          <div className="spc-calendar-stat">
            <Trophy size={19} aria-hidden="true" />
            <strong>{cargaOk ? pruebas.length : "—"}</strong>
            <span>Pruebas en calendario</span>
          </div>

          <div className="spc-calendar-stat">
            <CalendarDays size={19} aria-hidden="true" />
            <strong>{cargaOk ? abiertas : "—"}</strong>
            <span>Inscripciones abiertas</span>
          </div>

          <div className="spc-calendar-stat">
            <Clock3 size={19} aria-hidden="true" />
            <strong>{cargaOk ? finalizadas : "—"}</strong>
            <span>Pruebas finalizadas</span>
          </div>

          <div className="spc-calendar-stat spc-calendar-stat--next">
            <span>PRÓXIMA CITA</span>
            <strong>
              {!cargaOk ? "—" : proxima
                ? fechaRangoPrueba(proxima.fechaInicio, proxima.fechaFin)
                : "Próximamente"}
            </strong>
          </div>
        </section>

        {/* TODAS LAS PRUEBAS */}

        <section className="spc-calendar-section" id="pruebas">
          <div className="spc-calendar-section-heading">
            <div>
              <p className="spc-calendar-kicker">CALENDARIO OFICIAL</p>
              <h2>Todas las pruebas</h2>
            </div>
          </div>

          {cargaOk ? <CalendarBrowser pruebas={pruebas} /> : <AvisoCarga />}
        </section>

        {/* INSCRIPCIÓN SIN CUENTA */}
        <section className="spc-calendar-account">
          <div>
            <p className="spc-calendar-account__eyebrow">FORMA PARTE DEL CIRCUITO</p>
            <h2>Tu próxima prueba empieza aquí.</h2>
            <p>Elige una prueba del calendario y completa la inscripción de tu pareja sin crear una cuenta.</p>
          </div>
          <div className="spc-calendar-account__actions">
            <a href="#pruebas" className="spc-calendar-button spc-calendar-button--primary">
              Ver pruebas disponibles
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* MASTER FINAL */}

        <section className="spc-calendar-master">
          <div className="spc-calendar-master__identity">
            <Sparkles size={25} aria-hidden="true" />

            <div>
              <p>EL CIERRE DE TEMPORADA</p>
              <h2>Master Final</h2>
            </div>
          </div>

          <div className="spc-calendar-master__description">
            <span>
              <strong>Clasificación:</strong> Race to Master
            </span>

            <span>
              <strong>Formato:</strong> Evento final de temporada
            </span>
          </div>

          <Link href="/ranking" className="spc-calendar-button spc-calendar-button--light">
            Ver el ranking
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
}