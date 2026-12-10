import Link from "next/link";
import { ArrowRight, Check, CircleHelp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PageIntro } from "@/components/ui/PageIntro";
import { SectionHeading } from "@/components/ui/SectionHeading";
import styles from "./page.module.css";

const formats = [
  ["4 parejas", "Un grupo de cuatro; todos contra todos. Las dos primeras disputan la final."],
  ["6 parejas", "Dos grupos de tres. Las dos primeras de cada grupo juegan semifinales cruzadas y final."],
  ["8 parejas", "Dos grupos de cuatro. Las dos primeras de cada grupo juegan semifinales cruzadas y final."],
];

export default function CircuitoPage() {
  return (
    <>
      <PageIntro eyebrow="Sagunto Padel Cup" title="El circuito" description="Competiciones amateur de pádel en Sagunto, con información oficial de pruebas, cuadros y resultados en un mismo lugar." />
      <div className={styles.page}>
        <section className={styles.introBlock}>
          <div><p className={styles.kicker}>Cómo funciona</p><h2>De la inscripción al último partido.</h2></div>
          <p>Las pruebas publican sus fechas, sede, plazas y categorías cuando la organización confirma los datos. Los jugadores pueden inscribirse en pareja sin crear una cuenta.</p>
        </section>
        <section className={styles.section} aria-labelledby="categories-title">
          <SectionHeading eyebrow="Competición" title="Categorías y modalidades" />
          <div className={styles.grid}>
            <Card className={styles.card}><span>01</span><h3 id="categories-title">Cuatro categorías</h3><ul><li>1.ª</li><li>2.ª</li><li>3.ª</li><li>4.ª</li></ul></Card>
            <Card className={styles.card}><span>02</span><h3>Dos modalidades</h3><ul><li>Masculina</li><li>Mixta</li></ul><p>La modalidad se elige dentro de una categoría.</p></Card>
            <Card className={styles.card}><span>03</span><h3>Parejas completas</h3><p>Cada inscripción corresponde a dos jugadores distintos. Cada integrante acepta individualmente las condiciones y el reglamento vigentes.</p></Card>
          </div>
        </section>
        <section className={styles.section} aria-labelledby="formats-title">
          <SectionHeading eyebrow="Formatos confirmados" title="Grupos y eliminatorias" description="La organización distribuye las parejas en grupos y confirma su composición." />
          <div className={styles.formatGrid}>{formats.map(([pairs, details]) => <Card className={styles.format} key={pairs}><h3 id={pairs === "4 parejas" ? "formats-title" : undefined}>{pairs}</h3><p>{details}</p></Card>)}</div>
          <p className={styles.notice}><CircleHelp size={18} aria-hidden="true" /> Los formatos para otros tamaños y los criterios para resolver empates siguen pendientes; no se aplican automáticamente.</p>
        </section>
        <section className={styles.section} aria-labelledby="rules-title">
          <SectionHeading eyebrow="Reglamento deportivo" title="Formato de los partidos" />
          <div className={styles.grid}>
            <Card className={styles.rule}><h3 id="rules-title">Grupos</h3><p>Un set a seis juegos. En 6-6 se juega un tie-break a siete puntos, con diferencia mínima de dos.</p><span><Check size={16} /> Punto de oro en 40-40</span></Card>
            <Card className={styles.rule}><h3>Eliminatorias</h3><p>Un set a nueve juegos. En 8-8 se juega un tie-break a siete puntos, con diferencia mínima de dos.</p><span><Check size={16} /> Punto de oro en 40-40</span></Card>
            <Card className={styles.rule}><h3>Final</h3><p>Dos sets a seis juegos. Si cada pareja gana un set, un super tie-break a diez puntos sustituye al tercer set.</p><span><Check size={16} /> Diferencia mínima de dos puntos</span></Card>
          </div>
        </section>
        <section className={styles.cta}><div><p className={styles.kicker}>Participa</p><h2>Consulta las pruebas disponibles.</h2><p>Las inscripciones se abrirán cuando haya una prueba publicada con fecha y hora de cierre configuradas.</p></div><Link href="/torneos">Ver torneos <ArrowRight size={18} /></Link></section>
      </div>
    </>
  );
}
