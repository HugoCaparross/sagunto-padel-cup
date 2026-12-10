import styles from "./AdminPageIntro.module.css";

type AdminPageIntroProps = {
  title: string;
  description: string;
  status?: string;
};

export function AdminPageIntro({ title, description, status = "Pendiente de conexión" }: AdminPageIntroProps) {
  return (
    <section className={styles.intro}>
      <p>Administración</p>
      <h1>{title}</h1>
      <div>
        <span>{description}</span>
        <span className={styles.status}>{status}</span>
      </div>
    </section>
  );
}
