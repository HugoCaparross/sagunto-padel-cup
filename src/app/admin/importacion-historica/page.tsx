import { AlertTriangle, CheckCircle2, Database, FileSearch } from "lucide-react";
import { AdminPageIntro } from "@/components/ui/AdminPageIntro";
import { Card } from "@/components/ui/Card";
import audit from "@/data/historical-audit-summary.json";
import styles from "./page.module.css";

export default function AdminImportacionHistoricaPage() {
  const reviewIssues = audit.issues.filter((issue) => issue.severity === "review");
  const blockers = audit.issues.filter((issue) => issue.severity === "blocked" || issue.severity === "critical");

  return (
    <>
      <AdminPageIntro
        title="Revisión histórica"
        description="Conciliación estructural de solo lectura del export CRM del 9 de diciembre de 2026."
      />
      <section className={styles.content}>
        <Card className={styles.status}>
          <div className={styles.statusIcon} aria-hidden="true"><AlertTriangle size={22} /></div>
          <div>
            <p className={styles.eyebrow}>Importación bloqueada</p>
            <h2>Auditoría estructural completada; falta aprobar modelo y escala</h2>
            <p>No se han escrito datos en Supabase ni se ha modificado el archivo de origen. El informe no muestra nombres personales en este panel.</p>
          </div>
        </Card>

        <div className={styles.stats} aria-label="Resumen de la fuente">
          <Card className={styles.stat}><FileSearch size={20} aria-hidden="true" /><span>Partidos revisados</span><strong>{audit.counts.matches}</strong></Card>
          <Card className={styles.stat}><Database size={20} aria-hidden="true" /><span>Asignaciones de puntos</span><strong>{audit.counts.pointAwards}</strong></Card>
          <Card className={styles.stat}><CheckCircle2 size={20} aria-hidden="true" /><span>Relaciones estructurales incoherentes</span><strong>{audit.integrity.pairLabelMismatches + audit.integrity.awardPairKeyMismatches + audit.integrity.awardsWithoutMatchingPairInSameTestCategory}</strong></Card>
        </div>

        <div className={styles.columns}>
          <Card className={styles.panel}>
            <h2>Revisión pendiente</h2>
            <ul>
              {reviewIssues.map((issue) => (
                <li key={issue.code}>
                  <strong>{issue.recordCount} registros candidatos</strong>
                  <span>{issue.code === "NAME_VARIANTS"
                    ? "Revisar variantes de escritura; no se fusionó ninguna identidad."
                    : issue.code === "CROSS_TEST_IDENTITIES"
                      ? "Confirmar las personas que aparecen en ambas pruebas antes de consolidar historial."
                      : "Confirmar el mapeo histórico antes de mostrar o convertir marcadores."}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className={styles.panel}>
            <h2>Bloqueos para importar</h2>
            <ul>
              <li><strong>{blockers.length} bloqueo técnico/funcional</strong><span>La escala oficial de puntos no está disponible para validar los 36 pointAwards.</span></li>
              <li><strong>Modelo de datos pendiente</strong><span>Hace falta aprobar el contrato y el mapeo antes de preparar persistencia.</span></li>
              <li><strong>Sin operación de escritura</strong><span>El panel no ejecuta importaciones ni ofrece acciones que aparenten guardarlas.</span></li>
            </ul>
          </Card>
        </div>

        <Card className={styles.legacy}>
          <h2>Formatos del CRM histórico verificados</h2>
          <p>La interfaz v9 permitía elegir fase y formato por separado: 6 juegos en un set, 9 juegos en un set, o dos sets a 6 con super tie-break si se dividían.</p>
          <p>Las 96 marcaciones pasan el validador histórico. Las siete combinaciones 6/finales y super/grupos son aceptadas por el sistema de origen; se preservan literalmente y no se traducen a reglas actuales.</p>
          <p>El código de origen define pointAwards como puntos para cada integrante y suma también una vez al total de pareja. Se conserva cada asignación original; no se generaron filas individuales ni se unificaron identidades.</p>
        </Card>

        <p className={styles.reportLink}>Informe detallado: <code>docs/historico/CONCILIACION_HISTORICO_2026-12-09.md</code></p>
      </section>
    </>
  );
}
