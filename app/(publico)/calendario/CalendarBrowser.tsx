"use client";

import Link from "next/link";
import { useState } from "react";
import GoogleIcon from "@/components/ui/GoogleIcon";
import { CATEGORIAS, ETIQUETAS_CATEGORIA, ETIQUETAS_ESTADO_PRUEBA } from "@/lib/constantes";
import { fechaRangoPrueba } from "@/lib/formato";
import { formatoFechaInscripcion } from "@/lib/pruebas/fechas-clave";
import type { PruebaPublica } from "@/lib/pruebas/publico";
import s from "./page.module.css";

const OPCIONES_ESTADO = [
  { valor: "todas", etiqueta: "Todas las pruebas" },
  { valor: "proximas", etiqueta: "Por disputar" },
  { valor: "finalizadas", etiqueta: "Finalizadas" },
];

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];

// La temporada va de septiembre a julio. Agosto pertenece a la temporada que termina.
export function temporadaDe(fecha: string): string {
  const [anio, mes] = fecha.split("-").map(Number);
  const inicio = mes >= 9 ? anio : anio - 1;
  return `${inicio}/${inicio + 1}`;
}

// Día en horario de Madrid (yyyy-mm-dd) de un instante ISO.
function diaMadrid(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

type TipoEvento = "torneo" | "apertura" | "cierre";

const ETIQUETA_EVENTO: Record<TipoEvento, string> = {
  torneo: "Fechas de la prueba",
  apertura: "Apertura de inscripciones",
  cierre: "Cierre de inscripciones",
};

const COLOR_EVENTO: Record<TipoEvento, string> = {
  torneo: "bg-navy",
  apertura: "bg-success",
  cierre: "bg-coral",
};

function eventosDelDia(prueba: PruebaPublica, dia: string): TipoEvento[] {
  const eventos: TipoEvento[] = [];
  if (dia >= prueba.fechaInicio && dia <= prueba.fechaFin) eventos.push("torneo");
  if (prueba.inscripcionesAbrenAt && diaMadrid(prueba.inscripcionesAbrenAt) === dia) eventos.push("apertura");
  if (prueba.inscripcionesCierranAt && diaMadrid(prueba.inscripcionesCierranAt) === dia) eventos.push("cierre");
  return eventos;
}

// Celdas del mes empezando en lunes. null = celda vacía.
function diasDelMes(anio: number, mes: number): (string | null)[] {
  const primero = new Date(Date.UTC(anio, mes, 1));
  const huecos = (primero.getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();

  const celdas: (string | null)[] = Array(huecos).fill(null);
  for (let dia = 1; dia <= total; dia++) {
    celdas.push(new Date(Date.UTC(anio, mes, dia)).toISOString().slice(0, 10));
  }
  while (celdas.length % 7 !== 0) celdas.push(null);
  return celdas;
}

function VistaMes({
  pruebas,
  anio,
  mes,
  cambiarMes,
}: {
  pruebas: PruebaPublica[];
  anio: number;
  mes: number;
  cambiarMes: (delta: number) => void;
}) {
  const dias = diasDelMes(anio, mes);
  const titulo = new Date(Date.UTC(anio, mes, 1)).toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const hayEventos = dias.some((dia) => dia && pruebas.some((p) => eventosDelDia(p, dia).length > 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => cambiarMes(-1)}
          aria-label="Mes anterior"
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-white hover:border-navy"
        >
          <GoogleIcon name="chevron_left" />
        </button>
        <h3 className="text-lg font-semibold capitalize">{titulo}</h3>
        <button
          type="button"
          onClick={() => cambiarMes(1)}
          aria-label="Mes siguiente"
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-white hover:border-navy"
        >
          <GoogleIcon name="chevron_right" />
        </button>
      </div>

      <ul className="flex flex-wrap gap-4 text-sm text-muted" aria-label="Leyenda del calendario">
        {(Object.keys(ETIQUETA_EVENTO) as TipoEvento[]).map((tipo) => (
          <li key={tipo} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${COLOR_EVENTO[tipo]}`} />
            {ETIQUETA_EVENTO[tipo]}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border text-sm">
        {DIAS_SEMANA.map((letra) => (
          <div key={letra} className="bg-surface-alt px-2 py-2 text-center text-sm font-semibold text-muted">
            {letra}
          </div>
        ))}

        {dias.map((dia, indice) => (
          <div key={indice} className={`min-h-24 p-1.5 md:p-2 ${dia ? "bg-white" : "bg-surface-alt"}`}>
            {dia && (
              <>
                <span className="spc-cifra text-sm font-semibold">{Number(dia.slice(8))}</span>
                <ul className="mt-1 space-y-1">
                  {pruebas.flatMap((prueba) =>
                    eventosDelDia(prueba, dia).map((tipo) => ({ prueba, tipo }))
                  ).map(({ prueba, tipo }, j) => (
                    <li key={`${prueba.id}-${tipo}-${j}`}>
                      <Link
                        href={`/pruebas/${prueba.slug}`}
                        className="flex items-center gap-1.5 rounded px-1 py-0.5 hover:bg-surface-alt"
                      >
                        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${COLOR_EVENTO[tipo]}`} />
                        <span className="hidden truncate md:inline">{prueba.nombre}</span>
                        <span className="sr-only md:hidden">
                          {ETIQUETA_EVENTO[tipo]}: {prueba.nombre}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ))}
      </div>

      {!hayEventos && (
        <p className="text-sm text-muted">No hay fechas de competición ni de inscripción en este mes.</p>
      )}
    </div>
  );
}

export default function CalendarBrowser({ pruebas }: { pruebas: PruebaPublica[] }) {
  const hoy = new Date();
  const [categoria, setCategoria] = useState("todas");
  const [estado, setEstado] = useState("todas");
  const [temporada, setTemporada] = useState("todas");
  const [vista, setVista] = useState<"lista" | "mes">("lista");
  const [mesVisible, setMesVisible] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });

  const temporadas = [...new Set(pruebas.map((p) => temporadaDe(p.fechaInicio)))].sort().reverse();

  const visibles = pruebas.filter((prueba) =>
    (categoria === "todas" || prueba.categorias.includes(categoria as PruebaPublica["categorias"][number])) &&
    (estado === "todas" || (estado === "finalizadas" ? prueba.estado === "finalizada" : prueba.estado !== "finalizada")) &&
    (temporada === "todas" || temporadaDe(prueba.fechaInicio) === temporada)
  );

  function cambiarMes(delta: number) {
    setMesVisible(({ anio, mes }) => {
      const nuevo = new Date(Date.UTC(anio, mes + delta, 1));
      return { anio: nuevo.getUTCFullYear(), mes: nuevo.getUTCMonth() };
    });
  }

  return (
    <div className={s.browser}>
      <header className={s.browserCabecera}>
        <h2 className="sr-only">Pruebas disponibles</h2>
        <div className={s.filtros}>
          <label className={s.selector} htmlFor="filtro-temporada">
            <span className={s.selectorEtiqueta}>Temporada</span>
            <select id="filtro-temporada" value={temporada} onChange={(event) => setTemporada(event.target.value)}>
              <option value="todas">Todas las temporadas</option>
              {temporadas.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className={s.selector} htmlFor="filtro-categoria">
            <span className={s.selectorEtiqueta}>Categoría</span>
            <select id="filtro-categoria" value={categoria} onChange={(event) => setCategoria(event.target.value)}>
              <option value="todas">Todas las categorías</option>
              {CATEGORIAS.map((item) => (
                <option value={item} key={item}>{ETIQUETAS_CATEGORIA[item]}</option>
              ))}
            </select>
          </label>
          <label className={s.selector} htmlFor="filtro-estado">
            <span className={s.selectorEtiqueta}>Estado</span>
            <select id="filtro-estado" value={estado} onChange={(event) => setEstado(event.target.value)}>
              {OPCIONES_ESTADO.map((item) => (
                <option value={item.valor} key={item.valor}>{item.etiqueta}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex gap-2" role="group" aria-label="Forma de ver el calendario">
          <button
            type="button"
            aria-pressed={vista === "lista"}
            onClick={() => setVista("lista")}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${vista === "lista" ? "border-navy bg-navy text-white" : "border-border bg-white text-navy"}`}
          >
            <GoogleIcon name="event" />
            Lista
          </button>
          <button
            type="button"
            aria-pressed={vista === "mes"}
            onClick={() => setVista("mes")}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${vista === "mes" ? "border-navy bg-navy text-white" : "border-border bg-white text-navy"}`}
          >
            <GoogleIcon name="calendar_month" />
            Mes
          </button>
        </div>
      </header>

      <p className={s.cuentaPruebas} role="status" aria-live="polite">
        <strong>{visibles.length}</strong> {visibles.length === 1 ? "prueba" : "pruebas"} mostradas
      </p>

      {vista === "mes" ? (
        <VistaMes pruebas={visibles} anio={mesVisible.anio} mes={mesVisible.mes} cambiarMes={cambiarMes} />
      ) : visibles.length > 0 ? (
        <ol className={s.listaPruebas}>
          {visibles.map((prueba) => {
            const apertura = prueba.inscripcionesAbrenAt;
            const cierre = prueba.inscripcionesCierranAt;
            const torneo = fechaRangoPrueba(prueba.fechaInicio, prueba.fechaFin);
            return (
              <li key={prueba.id}>
                <Link href={`/pruebas/${prueba.slug}`} className={`${s.tarjetaPrueba} tarjeta-interactiva`}>
                  <header className={s.tarjetaCabecera}>
                    <div>
                      <p className={s.tarjetaEyebrow}>{prueba.esMaster ? "Máster Final" : "Prueba del circuito"}</p>
                      <h3>{prueba.nombre}</h3>
                    </div>
                    <span className={s.estadoPrueba} data-estado={prueba.estado}>
                      {ETIQUETAS_ESTADO_PRUEBA[prueba.estado]}
                    </span>
                  </header>
                  <div className={s.hitos}>
                    <div className={`${s.hito} ${s.hitoApertura}`}>
                      <span className={s.hitoIcono}><GoogleIcon name="event_available" /></span>
                      <span className={s.hitoTexto}>
                        <span className={s.hitoEtiqueta}>Apertura de inscripciones</span>
                        {apertura ? <time dateTime={apertura}>{formatoFechaInscripcion(apertura)}</time> : <span>{formatoFechaInscripcion(apertura)}</span>}
                        <small>{apertura ? "Fecha indicada por la organización" : "La organización la anunciará"}</small>
                      </span>
                    </div>
                    <div className={s.hito}>
                      <span className={s.hitoIcono}><GoogleIcon name="event" /></span>
                      <span className={s.hitoTexto}>
                        <span className={s.hitoEtiqueta}>Cierre de inscripciones</span>
                        {cierre ? <time dateTime={cierre}>{formatoFechaInscripcion(cierre)}</time> : <span>{formatoFechaInscripcion(cierre)}</span>}
                        <small>{cierre ? "Fecha indicada por la organización" : "La organización la anunciará"}</small>
                      </span>
                    </div>
                    <div className={`${s.hito} ${s.hitoTorneo}`}>
                      <span className={s.hitoIcono}><GoogleIcon name="sports_tennis" /></span>
                      <span className={s.hitoTexto}>
                        <span className={s.hitoEtiqueta}>Fechas de la prueba</span>
                        <span>{torneo}</span>
                        <small>Calendario del torneo</small>
                      </span>
                    </div>
                  </div>
                  <footer className={s.tarjetaPie}>
                    <span><GoogleIcon name="location_on" />{prueba.sede}</span>
                    <span>{prueba.categorias.map((item) => ETIQUETAS_CATEGORIA[item]).join(" · ")}</span>
                    <span className={s.verPrueba}>Ver detalles <GoogleIcon name="arrow_forward" /></span>
                  </footer>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className={s.sinPruebas}>
          <GoogleIcon name="event" />
          <h3>No hay pruebas para estos filtros</h3>
          <p>Prueba otra temporada, categoría o estado para consultar el calendario.</p>
          <button
            type="button"
            onClick={() => {
              setTemporada("todas");
              setCategoria("todas");
              setEstado("todas");
            }}
          >
            Mostrar todas las pruebas
          </button>
        </div>
      )}
    </div>
  );
}