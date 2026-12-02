import type { Metadata } from "next";
import { listarNoticias } from "@/actions/noticias";
import BarraInscripcionMovil from "@/components/home/BarraInscripcionMovil";
import ComoFunciona from "@/components/home/ComoFunciona";
import Hero from "@/components/home/Hero";
import LlamadaFinal from "@/components/home/LlamadaFinal";
import LineaCalendario from "@/components/home/LineaCalendario";
import PatrocinadoresHome from "@/components/home/PatrocinadoresHome";
import RankingTop5 from "@/components/home/RankingTop5";
import ResultadosRecientes from "@/components/home/ResultadosRecientes";
import UltimasNoticias from "@/components/home/UltimasNoticias";
import { CATEGORIAS, type Categoria } from "@/lib/constantes";
import { cargarDatosHome, DATOS_HOME_VACIOS, type FilaTop } from "@/lib/home/datos";
import {
  NOTICIAS_DEMO,
  PRUEBA_DEMO,
  PRUEBAS_DEMO,
  RANKING_DEMO,
  RANKING_GENERAL_DEMO,
} from "@/lib/home/datos-demo";
import { historicoPatrocinadores } from "@/lib/patrocinio/publico";
import { listarUltimosResultados } from "@/lib/pruebas/publico";

import { cargarPublico } from "@/lib/publico/cargar";
import AvisoCarga from "@/components/ui/AvisoCarga";
export const metadata: Metadata = { title: "Inicio" };

function combinarRankingGeneral(reales: FilaTop[], demostracion: FilaTop[]): FilaTop[] {
  return [...reales, ...demostracion]
    .sort((a, b) => b.puntos - a.puntos || b.victorias - a.victorias)
    .slice(0, 5)
    .map((fila, index) => ({ ...fila, posicion: index + 1 }));
}

export default async function PaginaInicio() {
  const [resHome, resNoticias, resResultados] = await Promise.all([
    cargarPublico("home", cargarDatosHome),
    cargarPublico("noticias de la home", () => listarNoticias({ limite: 3 })),
    cargarPublico("ultimos resultados", () => listarUltimosResultados(3)),
  ]);
  const datos = resHome.ok ? resHome.datos : DATOS_HOME_VACIOS;
  const noticias = resNoticias.ok ? resNoticias.datos : [];
  const resultados = resResultados.ok ? resResultados.datos : [];

  const usarDatosDemo = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DATOS_DEMO === "1";
  const pruebaReal = datos.proxima;
  const prueba = usarDatosDemo ? PRUEBA_DEMO : pruebaReal;
  const resHistorial = await cargarPublico("historico de patrocinadores (home)", historicoPatrocinadores);
  const historialPatrocinadoresVista = resHistorial.ok ? resHistorial.datos : [];

  const calendario = usarDatosDemo
    ? [
      ...datos.calendario,
      ...PRUEBAS_DEMO.filter((demo) => !datos.calendario.some((real) => real.id === demo.id)).slice(
        0,
        Math.max(0, 6 - datos.calendario.length)
      ),
    ]
    : datos.calendario;
  const ranking = usarDatosDemo
    ? CATEGORIAS.reduce(
      (vista, categoria) => {
        const real = datos.ranking[categoria] ?? [];
        const muestras = RANKING_DEMO[categoria]
          .slice(real.length)
          .map((fila, index) => ({ ...fila, posicion: real.length + index + 1 }));
        vista[categoria] = [...real, ...muestras].slice(0, 5);
        return vista;
      },
      {} as Record<Categoria, (typeof RANKING_DEMO)[Categoria]>
    )
    : datos.ranking;
  const rankingGeneral = usarDatosDemo
    ? combinarRankingGeneral(datos.rankingGeneral, RANKING_GENERAL_DEMO)
    : datos.rankingGeneral;
  const noticiasVista = usarDatosDemo
    ? [...noticias, ...NOTICIAS_DEMO].slice(0, 3)
    : noticias;
  const pruebasDeCircuito = calendario.filter((p) => !p.esMaster).length;

  return (
    <main className="pb-24 lg:pb-0" data-homepage="true">
      {!resHome.ok && (
        <div className="container pt-6">
          <AvisoCarga
            titulo="Algunos datos no están disponibles"
            texto="No hemos podido cargar el calendario ni el ranking. Vuelve a intentarlo en unos minutos."
          />
        </div>
      )}
      {/* Orden de la portada: próximo torneo, resumen de la temporada, resultados,
          ranking, calendario, noticias y cierre con llamada a inscribirse */}
      <Hero
        temporada={datos.temporada}
        proxima={prueba}
        pruebas={pruebasDeCircuito}
        proximaHref={usarDatosDemo ? "/calendario" : undefined}
      />
      <ComoFunciona />
      <ResultadosRecientes resultados={resultados} />
      <RankingTop5 ranking={ranking} rankingGeneral={rankingGeneral} />
      <LineaCalendario
        pruebas={calendario}
        proximaId={prueba?.id ?? null}
        temporada={datos.temporada}
      />
      <UltimasNoticias noticias={noticiasVista} />
      <PatrocinadoresHome historial={historialPatrocinadoresVista} />
      <LlamadaFinal />

      {pruebaReal && (
        <BarraInscripcionMovil
          slug={pruebaReal.slug}
          nombre={pruebaReal.nombre}
          abierta={pruebaReal.estado === "abierta"}
          plazasLibres={pruebaReal.plazasLibres}
          plazasMaximas={pruebaReal.plazasMaximas}
        />
      )}
    </main>
  );
}