import Link from 'next/link';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from './page.module.css';

export default async function AdminDashboardPage() {
  const { supabase, role } = await requireAdminPermission('dashboard', 'read');
  const canSeeRegistrationCount = role === 'owner' || role === 'organizer';
  const [tournaments, players, registrations, matches] = await Promise.all([
    supabase.from('tournaments').select('id', { count: 'exact', head: true }).is('archived_at', null),
    supabase.from('players').select('id', { count: 'exact', head: true }).is('archived_at', null),
    canSeeRegistrationCount ? supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('status', 'registered') : Promise.resolve({ count: null, error: null }),
    supabase.from('matches').select('id', { count: 'exact', head: true }).in('status', ['programado', 'en_juego']),
  ]);
  const errors = [tournaments.error, players.error, registrations.error, matches.error].filter(Boolean);
  const values = [tournaments.count, players.count, registrations.count, matches.count];
  const labels = ['Torneos activos', 'Jugadores', 'Inscripciones vigentes', 'Partidos pendientes'];
  const destinations = ['/admin/torneos', '/admin/jugadores', '/admin/inscripciones', '/admin/partidos'];
  return <>
    <header className={styles.header}><div><p>Centro de organización</p><h1>Administración</h1><span>Resumen de la información persistida.</span></div></header>
    {errors.length > 0 && <section className={styles.notice} role="alert"><span className={styles.noticeMark}>!</span><div><p>Error de consulta</p><h2>No se pudo completar el resumen</h2><span>Error de consulta. Reintenta o contacta con soporte.</span></div></section>}
    <section className={styles.readiness} aria-label="Resumen operativo">{labels.map((label, index) => <Link className={styles.readinessItem} href={destinations[index]} key={label}><span>{label}</span><strong>{values[index] ?? '—'}</strong><small>Consulta en PostgreSQL</small></Link>)}</section>
    <section className={styles.panelGrid} aria-label="Accesos de gestión">
      <article className={styles.panel}><p className={styles.panelEyebrow}>Operaciones</p><h2>Gestión disponible</h2><ul><li><Link href="/admin/torneos">Convocatorias en borrador</Link></li><li><Link href="/admin/jugadores">Jugadores y fichas</Link></li><li><Link href="/admin/clubes">Clubes</Link></li><li><Link href="/admin/patrocinadores">Patrocinadores</Link></li></ul></article>
      <article className={styles.panel}><p className={styles.panelEyebrow}>Reglas pendientes</p><h2>Operaciones bloqueadas</h2><p>La inscripción y apertura de torneo siguen bloqueadas hasta aprobar el reparto de cupos por modalidad. Publicación, cuadros y resultados se activarán al cerrar las decisiones deportivas y de permisos que les afectan.</p></article>
    </section>
    <p className={styles.historyLink}><Link href="/admin/importacion-historica">Consultar conciliación histórica (solo lectura)</Link></p>
  </>;
}

