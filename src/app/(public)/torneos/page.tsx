import Link from "next/link";
import { CalendarDays, ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageIntro } from "@/components/ui/PageIntro";
import styles from "./page.module.css";

export default function TorneosPage() {
  return (
    <>
      <PageIntro
        eyebrow="Calendario deportivo"
        title="Torneos"
        description="Consulta las pruebas oficiales y sus condiciones cuando la organización las publique."
      />
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.emptyPanel}>
            <CalendarDays size={28} aria-hidden="true" />
            <div>
              <h2>No hay torneos publicados</h2>
              <p>Las fichas aparecerán aquí cuando estén confirmados sus datos, categorías, plazas y cierre de inscripción.</p>
            </div>
            <Link href="/circuito">Cómo funciona el circuito <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <EmptyState title="Calendario pendiente de publicación" description="No mostramos fechas, clubes ni cupos de demostración como si fueran información oficial." />
        </div>
      </section>
    </>
  );
}
