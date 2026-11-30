import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import { createServerClient } from "@/lib/supabase/server";

import "./calendario.css";

export const metadata = {
  title: "Calendario | Sagunto Padel Cup",
  description:
    "Consulta las pruebas de Sagunto Padel Cup, sus fechas, categorías, clubes y estado de inscripción.",
};

type SearchParams = {
  estado?: string;
  categoria?: string;
};

type Props = {
  searchParams: Promise<SearchParams>;
};

type Category = {
  id: string;
  nombre: string;
};

type TournamentCategory = {
  categories: Category | null;
  cupo_maximo: number | null;
};

type Tournament = {
  id: string;
  nombre: string;
  slug: string;
  estado: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  club_id: string | null;
  clubs: {
    nombre: string;
  } | null;
  tournament_categories: TournamentCategory[];
};

const ESTADOS_VISIBLES = [
  "publicado",
  "inscripciones_abiertas",
  "inscripciones_cerradas",
  "en_preparacion",
  "en_juego",
  "finalizado",
  "cancelado",
  "archivado",
] as const;

const ESTADO_TORNEO: Record<string, string> = {
  borrador: "Borrador",
  publicado: "Publicado",
  inscripciones_abiertas: "Inscripciones abiertas",
  inscripciones_cerradas: "Inscripciones cerradas",
  en_preparacion: "En preparación",
  en_juego: "En juego",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
  archivado: "Archivado",
};

function getStatusLabel(estado: string): string {
  return ESTADO_TORNEO[estado] ?? estado;
}

function getDateParts(date: string) {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return {
      day: "--",
      month: "--",
      year: "",
    };
  }

  return {
    day: new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
    }).format(parsed),

    month: new Intl.DateTimeFormat("es-ES", {
      month: "short",
    })
      .format(parsed)
      .replace(".", "")
      .toUpperCase(),

    year: new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
    }).format(parsed),
  };
}

function formatDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Fecha por confirmar";
  }

  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function getTournamentCategories(torneo: Tournament): string[] {
  return (torneo.tournament_categories ?? [])
    .map((item) => item.categories?.nombre)
    .filter((nombre): nombre is string => Boolean(nombre));
}

function getTournamentCapacity(torneo: Tournament): number {
  return (torneo.tournament_categories ?? []).reduce(
    (total, item) => total + (Number(item.cupo_maximo) || 0),
    0,
  );
}

function isUpcomingTournament(torneo: Tournament): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = new Date(`${torneo.fecha_inicio}T00:00:00`);

  return (
    !Number.isNaN(start.getTime()) &&
    start >= today &&
    !["cancelado", "archivado", "finalizado"].includes(torneo.estado)
  );
}

function getStatusClass(estado: string): string {
  switch (estado) {
    case "inscripciones_abiertas":
      return "spc-status spc-status--open";

    case "finalizado":
      return "spc-status spc-status--finished";

    case "cancelado":
      return "spc-status spc-status--cancelled";

    case "en_juego":
      return "spc-status spc-status--playing";

    default:
      return "spc-status";
  }
}

function StatusBadge({ estado }: { estado: string }) {
  return (
    <span className={getStatusClass(estado)}>
      {getStatusLabel(estado)}
    </span>
  );
}

export default async function CalendarioPage({
  searchParams,
}: Props) {
  const filters = await searchParams;

  const estadoActivo = filters.estado ?? "todos";
  const categoriaActiva =
    filters.categoria?.trim().toLowerCase() ?? "";

  const supabase = await createServerClient();

  const [
    { data: torneosData, error: torneosError },
    { data: categoriasData, error: categoriasError },
    { data: userData },
  ] = await Promise.all([
    supabase
      .from("tournaments")
      .select(
        "id, nombre, slug, estado, fecha_inicio, fecha_fin, club_id, clubs(nombre), tournament_categories(categories(id, nombre), cupo_maximo)",
      )
      .neq("estado", "borrador")
      .order("fecha_inicio", { ascending: true }),

    supabase
      .from("categories")
      .select("id, nombre")
      .order("nombre", { ascending: true }),

    supabase.auth.getUser(),
  ]);

  if (torneosError) {
    console.error("Error al cargar el calendario:", torneosError);
  }

  if (categoriasError) {
    console.error("Error al cargar las categorías:", categoriasError);
  }

  const torneos = (torneosData ?? []) as unknown as Tournament[];

  const categorias: Category[] = (categoriasData ?? []) as Category[];

  const torneosFiltrados = torneos.filter((torneo) => {
    if (
      estadoActivo !== "todos" &&
      !ESTADOS_VISIBLES.includes(
        estadoActivo as (typeof ESTADOS_VISIBLES)[number],
      )
    ) {
      return false;
    }

    if (estadoActivo !== "todos" && torneo.estado !== estadoActivo) {
      return false;
    }

    if (!categoriaActiva) {
      return true;
    }

    return (torneo.tournament_categories ?? []).some((item) => {
      const category = item.categories;

      return (
        category?.id === filters.categoria ||
        category?.nombre?.trim().toLowerCase() === categoriaActiva
      );
    });
  });

  const torneosProximos = torneos
    .filter(isUpcomingTournament)
    .sort(
      (a, b) =>
        new Date(`${a.fecha_inicio}T00:00:00`).getTime() -
        new Date(`${b.fecha_inicio}T00:00:00`).getTime(),
    );

  const proximoTorneo = torneosProximos[0] ?? null;

  const torneosAbiertos = torneos.filter(
    (torneo) => torneo.estado === "inscripciones_abiertas",
  ).length;

  const torneosFinalizados = torneos.filter(
    (torneo) => torneo.estado === "finalizado",
  ).length;

  const user = userData.user;

  return (
    <main className="spc-calendar">

      {/* HERO */}

      <section className="spc-calendar-hero">
        <div
          className="spc-calendar-hero__image"
          aria-hidden="true"
        />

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

          <a
            href="#pruebas"
            className="spc-calendar-hero__link"
          >
            Explorar calendario
            <ChevronRight size={17} aria-hidden="true" />
          </a>

          <div
            className="spc-calendar-hero__timeline"
            aria-hidden="true"
          >
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="spc-calendar-hero__bottom">
          <span>
            UNA TEMPORADA. VARIAS PRUEBAS. UN MISMO CIRCUITO.
          </span>

          <span>
            SAGUNTO · COMUNITAT VALENCIANA
          </span>
        </div>
      </section>

      <div className="spc-calendar-container spc-calendar-content">

        {/* RESUMEN */}

        <section
          className="spc-calendar-stats"
          aria-label="Resumen de temporada"
        >
          <div className="spc-calendar-stat">
            <Trophy size={19} aria-hidden="true" />
            <strong>{torneos.length}</strong>
            <span>Pruebas en calendario</span>
          </div>

          <div className="spc-calendar-stat">
            <CalendarDays size={19} aria-hidden="true" />
            <strong>{torneosAbiertos}</strong>
            <span>Inscripciones abiertas</span>
          </div>

          <div className="spc-calendar-stat">
            <Clock3 size={19} aria-hidden="true" />
            <strong>{torneosFinalizados}</strong>
            <span>Pruebas finalizadas</span>
          </div>

          <div className="spc-calendar-stat spc-calendar-stat--next">
            <span>PRÓXIMA CITA</span>
            <strong>
              {proximoTorneo
                ? formatDate(proximoTorneo.fecha_inicio)
                : "Próximamente"}
            </strong>
          </div>
        </section>

        {/* LÍNEA DEL TIEMPO */}

        <section className="spc-calendar-section spc-calendar-timeline-section">
          <div className="spc-calendar-section-heading">
            <div>
              <p className="spc-calendar-kicker">
                LA TEMPORADA, EN ORDEN
              </p>

              <h2>Línea del tiempo</h2>
            </div>

            <span>{torneos.length} pruebas</span>
          </div>

          {torneos.length > 0 ? (
            <ol className="spc-calendar-timeline">
              {torneos.map((torneo, index) => {
                const date = getDateParts(torneo.fecha_inicio);

                return (
                  <li
                    className={`spc-calendar-timeline__item ${torneo.id === proximoTorneo?.id
                        ? "spc-calendar-timeline__item--next"
                        : ""
                      }`}
                    key={torneo.id}
                  >
                    <span className="spc-calendar-timeline__number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <Link
                      href={`/torneo/${torneo.slug}`}
                      className="spc-calendar-timeline__card"
                    >
                      <span className="spc-calendar-timeline__date">
                        <strong>{date.day}</strong>
                        <span>{date.month}</span>
                        <small>{date.year}</small>
                      </span>

                      <span className="spc-calendar-timeline__info">
                        <small>
                          {getStatusLabel(torneo.estado)}
                        </small>

                        <strong>{torneo.nombre}</strong>

                        <span>
                          <MapPin size={13} aria-hidden="true" />
                          {torneo.clubs?.nombre ??
                            "Club por confirmar"}
                        </span>
                      </span>

                      <ChevronRight
                        className="spc-calendar-timeline__arrow"
                        size={19}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="spc-calendar-empty">
              <CalendarDays size={25} aria-hidden="true" />

              <h3>El calendario se está preparando</h3>

              <p>
                Próximamente publicaremos las fechas de las pruebas.
              </p>
            </div>
          )}
        </section>

        {/* CUENTA DE JUGADOR */}

        <section className="spc-calendar-account">
          <div className="spc-calendar-account__icon">
            {user ? (
              <ShieldCheck size={23} aria-hidden="true" />
            ) : (
              <Users size={23} aria-hidden="true" />
            )}
          </div>

          <div className="spc-calendar-account__copy">
            <p className="spc-calendar-kicker">
              {user
                ? "ÁREA DE JUGADOR"
                : "FORMA PARTE DEL CIRCUITO"}
            </p>

            <h2>
              {user
                ? "Accede a tu espacio de jugador."
                : "Tu próxima prueba empieza aquí."}
            </h2>

            <p>
              {user
                ? "Consulta tu información y accede a las funcionalidades de tu área privada."
                : "Crea tu cuenta para inscribirte en las pruebas y seguir tu participación en el circuito."}
            </p>
          </div>

          <div className="spc-calendar-account__actions">
            {user ? (
              <Link
                href="/app"
                className="spc-calendar-button spc-calendar-button--primary"
              >
                Mi área de jugador
                <ChevronRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  href="/registro"
                  className="spc-calendar-button spc-calendar-button--primary"
                >
                  Crear cuenta
                  <ChevronRight size={16} />
                </Link>

                <Link
                  href="/login"
                  className="spc-calendar-button spc-calendar-button--secondary"
                >
                  Iniciar sesión
                </Link>
              </>
            )}
          </div>
        </section>

        {/* TODAS LAS PRUEBAS */}

        <section
          className="spc-calendar-section"
          id="pruebas"
        >
          <div className="spc-calendar-section-heading">
            <div>
              <p className="spc-calendar-kicker">
                CALENDARIO OFICIAL
              </p>

              <h2>Todas las pruebas</h2>
            </div>

            <span>
              {torneosFiltrados.length}{" "}
              {torneosFiltrados.length === 1
                ? "prueba"
                : "pruebas"}
            </span>
          </div>

          {/* FILTROS */}

          <form
            method="get"
            className="spc-calendar-filters"
          >
            <div className="spc-calendar-filter">
              <label htmlFor="calendario-estado">
                Estado
              </label>

              <select
                id="calendario-estado"
                name="estado"
                defaultValue={estadoActivo}
              >
                <option value="todos">
                  Todos los estados
                </option>

                {ESTADOS_VISIBLES.map((estado) => (
                  <option key={estado} value={estado}>
                    {getStatusLabel(estado)}
                  </option>
                ))}
              </select>
            </div>

            <div className="spc-calendar-filter">
              <label htmlFor="calendario-categoria">
                Categoría
              </label>

              <select
                id="calendario-categoria"
                name="categoria"
                defaultValue={filters.categoria ?? ""}
              >
                <option value="">
                  Todas las categorías
                </option>

                {categorias.map((categoria: Category) => (
                  <option
                    key={categoria.id}
                    value={categoria.id}
                  >
                    {categoria.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="spc-calendar-button spc-calendar-button--primary"
            >
              Aplicar filtros
            </button>

            {estadoActivo !== "todos" || categoriaActiva ? (
              <Link
                href="/calendario"
                className="spc-calendar-clear"
              >
                Limpiar filtros
              </Link>
            ) : null}
          </form>

          {/* RESULTADOS */}

          {torneosFiltrados.length === 0 ? (
            <div className="spc-calendar-empty">
              <CalendarDays size={25} aria-hidden="true" />

              <h3>
                No hay pruebas para estos filtros
              </h3>

              <p>
                Prueba a cambiar el estado o la categoría seleccionada.
              </p>

              <Link
                href="/calendario"
                className="spc-calendar-button spc-calendar-button--secondary"
              >
                Ver calendario completo
              </Link>
            </div>
          ) : (
            <ol className="spc-calendar-list">
              {torneosFiltrados.map((torneo) => {
                const date = getDateParts(torneo.fecha_inicio);

                const tournamentCategories =
                  getTournamentCategories(torneo);

                const capacity =
                  getTournamentCapacity(torneo);

                return (
                  <li
                    className="spc-calendar-row"
                    key={torneo.id}
                  >
                    <Link
                      href={`/torneo/${torneo.slug}`}
                      className="spc-calendar-row__date"
                      aria-label={`Ver ${torneo.nombre}`}
                    >
                      <strong>{date.day}</strong>
                      <span>{date.month}</span>
                      <small>{date.year}</small>
                    </Link>

                    <div className="spc-calendar-row__main">
                      <div className="spc-calendar-row__heading">
                        <div>
                          <p className="spc-calendar-kicker">
                            {getStatusLabel(torneo.estado)}
                          </p>

                          <h3>{torneo.nombre}</h3>
                        </div>

                        <StatusBadge estado={torneo.estado} />
                      </div>

                      <div className="spc-calendar-row__meta">
                        <span>
                          <CalendarDays
                            size={14}
                            aria-hidden="true"
                          />

                          {formatDate(torneo.fecha_inicio)}

                          {torneo.fecha_fin &&
                            torneo.fecha_fin !== torneo.fecha_inicio
                            ? ` — ${formatDate(torneo.fecha_fin)}`
                            : ""}
                        </span>

                        <span>
                          <MapPin
                            size={14}
                            aria-hidden="true"
                          />

                          {torneo.clubs?.nombre ??
                            "Club por confirmar"}
                        </span>

                        {capacity > 0 ? (
                          <span>
                            <Users
                              size={14}
                              aria-hidden="true"
                            />

                            Hasta {capacity} plazas
                          </span>
                        ) : null}
                      </div>

                      <div className="spc-calendar-tags">
                        {tournamentCategories.length > 0 ? (
                          tournamentCategories.map((categoria) => (
                            <span key={categoria}>
                              {categoria}
                            </span>
                          ))
                        ) : (
                          <span>
                            Categorías por confirmar
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="spc-calendar-row__action">
                      <Link
                        href={`/torneo/${torneo.slug}`}
                        className="spc-calendar-button spc-calendar-button--secondary"
                      >
                        Ver torneo
                        <ChevronRight size={16} />
                      </Link>

                      {torneo.estado ===
                        "inscripciones_abiertas" ? (
                        <Link
                          href={
                            user
                              ? `/torneo/${torneo.slug}/inscribirse`
                              : "/registro"
                          }
                          className="spc-calendar-row__register"
                        >
                          {user
                            ? "Inscribirme"
                            : "Crear cuenta"}
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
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

          <Link
            href="/master-final"
            className="spc-calendar-button spc-calendar-button--light"
          >
            Conocer el Master
            <ChevronRight size={16} />
          </Link>
        </section>
      </div>
    </main>
  );
}