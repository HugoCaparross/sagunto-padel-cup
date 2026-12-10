import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Trophy } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import styles from "./page.module.css";

export const instant = false;

export default function TorneoDetailPage() {
  return (
    <>
      <PageIntro eyebrow="Circuito SPC" title="Ficha del torneo" description="Información oficial de una prueba Sagunto Padel Cup." />
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.notice}><Trophy size={18} aria-hidden="true" /><span><strong>Ficha no publicada.</strong> No hay una prueba oficial vinculada a esta dirección.</span></div>
          <div className={styles.layout}>
            <article className={styles.main}>
              <p className={styles.statusRow}>Estado <strong>Información pendiente</strong></p>
              <h2>Detalles oficiales</h2>
              <p>La organización publicará aquí fechas, sede, categorías, modalidades, plazas y condiciones cuando estén confirmadas.</p>
              <dl className={styles.details}>
                <div><dt>Fechas</dt><dd>Pendientes de publicación</dd></div>
                <div><dt>Sede</dt><dd>Pendiente de publicación</dd></div>
                <div><dt>Categorías</dt><dd>Según la convocatoria oficial</dd></div>
                <div><dt>Modalidades</dt><dd>Según la convocatoria oficial</dd></div>
              </dl>
            </article>
            <aside className={styles.summary}>
              <h2>Inscripciones</h2>
              <p>No se aceptan inscripciones desde esta ficha mientras no exista una prueba publicada.</p>
              <span className={styles.disabledButton} aria-disabled="true">Inscripción no disponible</span>
              <p className={styles.summaryMeta}><CalendarDays size={16} aria-hidden="true" /> Convocatoria pendiente</p>
              <p className={styles.summaryMeta}><MapPin size={16} aria-hidden="true" /> Sede pendiente</p>
            </aside>
          </div>
          <Link className={styles.backLink} href="/torneos"><ArrowLeft size={16} aria-hidden="true" /> Volver al listado de torneos</Link>
        </div>
      </section>
    </>
  );
}
