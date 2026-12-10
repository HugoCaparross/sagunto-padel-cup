import { AlertTriangle, CircleDashed } from "lucide-react";
import { AdminPageIntro } from "@/components/ui/AdminPageIntro";
import styles from "./AdminModuleNotice.module.css";

type AdminModuleNoticeProps = {
  title: string;
  description: string;
  scope: readonly string[];
  requirements: readonly string[];
};

export function AdminModuleNotice({
  title,
  description,
  scope,
  requirements,
}: AdminModuleNoticeProps) {
  return (
    <>
      <AdminPageIntro title={title} description={description} />
      <div className={styles.content}>
        <section className={styles.notice} role="status" aria-labelledby="admin-module-status">
          <div className={styles.noticeIcon} aria-hidden="true"><AlertTriangle size={20} /></div>
          <div>
            <p className={styles.eyebrow}>Módulo sin operaciones conectadas</p>
            <h2 id="admin-module-status">No hay operaciones habilitadas</h2>
            <p>La ruta requiere sesión y membresía administrativa cuando el acceso local está habilitado. Este módulo aún no consulta ni persiste registros.</p>
          </div>
        </section>

        <div className={styles.grid}>
          <section className={styles.panel} aria-labelledby="scope-heading">
            <div className={styles.panelHeading}>
              <CircleDashed size={18} aria-hidden="true" />
              <h2 id="scope-heading">Alcance del módulo</h2>
            </div>
            <ul>{scope.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>

          <section className={styles.panel} aria-labelledby="requirements-heading">
            <div className={styles.panelHeading}>
              <AlertTriangle size={18} aria-hidden="true" />
              <h2 id="requirements-heading">Requisitos pendientes</h2>
            </div>
            <ul>{requirements.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
