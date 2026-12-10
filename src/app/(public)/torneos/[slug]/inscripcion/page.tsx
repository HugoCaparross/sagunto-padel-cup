import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import styles from "./page.module.css";

export const instant = false;

export default function InscripcionPage() {
  return (
    <>
      <PageIntro eyebrow="Inscripciones SPC" title="Inscripción no disponible" description="No se reciben solicitudes sin una convocatoria oficial publicada." />
      <section className={styles.section}>
        <div className={styles.form}>
          <div className={styles.message} role="status">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>Formulario deshabilitado</strong>
              <p>No se han solicitado ni guardado datos personales. La inscripción se habilitará cuando la organización publique una prueba y apruebe sus condiciones.</p>
            </div>
          </div>
          <Link className={styles.backLink} href="/torneos"><ArrowLeft size={16} aria-hidden="true" /> Consultar torneos publicados</Link>
        </div>
      </section>
    </>
  );
}
