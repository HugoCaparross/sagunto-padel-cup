import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIAS, ETIQUETAS_CATEGORIA, type Categoria } from "@/lib/constantes";
import { listarJugadoresPagina } from "@/lib/jugadores/listado";
import {
  JUGADORES_POR_PAGINA,
  urlJugadores,
  type FiltrosJugadores,
} from "@/lib/jugadores/filtros";
import AvatarJugador from "@/components/ui/AvatarJugador";

import { cargarPublico } from "@/lib/publico/cargar";
import AvisoCarga from "@/components/ui/AvisoCarga";

export const metadata: Metadata = { title: "Jugadores" };

type Props = {
  searchParams: Promise<{ q?: string; categoria?: string; nivel?: string; pagina?: string }>;
};

const NIVELES_MINIMOS = [0, 5, 10, 20, 30, 40];

export default async function PaginaJugadores({ searchParams }: Props) {
  const sp = await searchParams;

  const filtros: FiltrosJugadores = {
    q: (sp.q ?? "").trim(),
    categoria: (CATEGORIAS as readonly string[]).includes(sp.categoria ?? "")
      ? (sp.categoria as Categoria)
      : "",
    nivel: Number(sp.nivel) || 0,
  };

  const res = await cargarPublico("jugadores", () =>
    listarJugadoresPagina({
      filtros,
      pagina: Number(sp.pagina) || 1,
      porPagina: JUGADORES_POR_PAGINA,
    })
  );
  const pag = res.ok ? res.datos : null;

  return (
    <main className="container space-y-8 py-12">
      <header className="space-y-2">
        <h1 className="heading-font text-5xl sm:text-6xl">Jugadores</h1>
        <p className="text-lg text-muted">
          Jugadores del circuito con perfil público. Pulsa en uno para ver su historial.
        </p>
      </header>

      <form method="get" className="card grid gap-3 p-4 text-sm md:grid-cols-[1fr_200px_200px_auto] md:items-end">
        <label className="flex flex-col gap-1">
          <span className="text-muted">Buscar por nombre</span>
          <input name="q" defaultValue={filtros.q} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted">Categoría</span>
          <select name="categoria" defaultValue={filtros.categoria}>
            <option value="">Todas</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {ETIQUETAS_CATEGORIA[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted">Nivel mínimo</span>
          <select name="nivel" defaultValue={String(filtros.nivel)}>
            {NIVELES_MINIMOS.map((n) => (
              <option key={n} value={n}>
                {n === 0 ? "Cualquiera" : `Nivel ${n}+`}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-primario">
          Filtrar
        </button>
      </form>

      {!res.ok || !pag ? (
        <AvisoCarga />
      ) : pag.total === 0 ? (
        <p className="card p-6 text-sm text-muted">No hay jugadores con estos filtros.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {pag.total} {pag.total === 1 ? "jugador" : "jugadores"}
          </p>

          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pag.items.map((j) => (
              <li key={j.id}>
                <Link href={`/jugadores/${j.slug}`} className="card block h-full space-y-4 p-5 hover:border-navy">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AvatarJugador nombre={j.nombre} src={j.fotoUrl} className="h-14 w-14 rounded-full text-lg" sizes="56px" />
                      <div>
                        <p className="heading-font text-2xl leading-tight">{j.nombre}</p>
                        <p className="text-sm text-muted">
                          {j.categoria ? ETIQUETAS_CATEGORIA[j.categoria] : "Sin categoría"}
                        </p>
                      </div>
                    </div>
                    <span className="badge badge-marca">Nivel {j.nivel}</span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-sage" style={{ width: `${Math.round(j.progreso * 100)}%` }} />
                  </div>

                  <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                    <div>
                      <dt className="text-sm text-muted">Puntos</dt>
                      <dd className="font-semibold">{j.puntos}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted">Pruebas</dt>
                      <dd className="font-semibold">{j.pruebas}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted">% victorias</dt>
                      <dd className="font-semibold">{j.porcentajeVictorias}%</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>

          {pag.totalPaginas > 1 && (
            <nav aria-label="Paginación de jugadores" className="flex items-center justify-between gap-4 text-sm">
              {pag.pagina > 1 ? (
                <Link href={urlJugadores(filtros, pag.pagina - 1)} className="card px-4 py-2 hover:border-navy">
                  ← Anterior
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Página {pag.pagina} de {pag.totalPaginas}
              </span>
              {pag.pagina < pag.totalPaginas ? (
                <Link href={urlJugadores(filtros, pag.pagina + 1)} className="card px-4 py-2 hover:border-navy">
                  Siguiente →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </main>
  );
}