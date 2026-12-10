import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminAuditoriaPage() {
  const { supabase } = await requireAdminPermission('audit', 'read');
  const { data: events, error } = await supabase.from('audit_events').select('id,actor_user_id,occurred_at,operation,resource_type,resource_id,reason,outcome').order('occurred_at', { ascending: false }).limit(200);
  return <>
    <AdminPageIntro title="Auditoría" description="Consulta las operaciones registradas por el sistema." status="Lectura protegida" />
    <section className={styles.panel} style={{ marginTop: 24 }}><h2>Actividad reciente</h2>
      {error ? <p role="alert">No se pudo consultar la auditoría. Reintenta o contacta con soporte.</p> : !events?.length ? <p className={styles.empty}>No hay eventos registrados.</p> : <div className={styles.list}>{events.map(event => <article className={styles.row} key={event.id}><div><strong>{event.operation} · {event.resource_type}</strong><small>{new Date(event.occurred_at).toLocaleString('es-ES')} · id {event.resource_id} · usuario {event.actor_user_id ?? 'sistema'} · {event.outcome}</small>{event.reason && <small>Motivo: {event.reason}</small>}</div></article>)}</div>}
      <p className={styles.empty} style={{ marginTop: 16 }}>La vista omite los valores antes/después para no exponer datos personales. La tabla de auditoría no admite edición ni borrado.</p>
    </section>
  </>;
}
