import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { AdminArchiveForm } from '@/components/admin/AdminArchiveForm';
import { archiveTournamentAction, createTournamentAction, updateTournamentAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminTorneosPage() {
  const { supabase } = await requireAdminPermission('tournaments', 'read');
  const { data: tournaments, error } = await supabase.from('tournaments').select('id,name,slug,description,max_pairs,status,archived_at,development_record').order('created_at', { ascending: false }).limit(200);
  return <>
    <AdminPageIntro title="Torneos" description="Crea y mantiene convocatorias en borrador." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Crear convocatoria</h2><AdminMutationForm action={createTournamentAction} submitLabel="Crear borrador">
        <label>Nombre<input name="name" maxLength={160} required /></label>
        <label>Identificador URL<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} required /></label>
        <label>Cupo global de parejas<input name="maxPairs" type="number" min="1" max="500" required /></label>
        <label>Descripción<textarea name="description" maxLength={3000} /></label>
        <small>Las fechas, categorías, reparto de cupos y publicación se configuran aparte. El torneo se crea siempre en borrador.</small>
      </AdminMutationForm></section>
      <section className={styles.panel}><h2>Convocatorias</h2>{error ? <p role="alert">No se pudieron consultar torneos. Reintenta o contacta con soporte.</p> : !tournaments?.length ? <p className={styles.empty}>No hay torneos registrados.</p> : <div className={styles.list}>{tournaments.map((tournament) => <article className={styles.panel} key={tournament.id}>
        <div className={styles.row}><div><strong>{tournament.name}</strong><small>/{tournament.slug} · {tournament.status} · máximo {tournament.max_pairs} parejas{tournament.development_record ? ' · Desarrollo local' : ''}</small></div>{tournament.status === 'draft' && !tournament.archived_at && <AdminArchiveForm id={tournament.id} action={archiveTournamentAction} />}</div>
        {tournament.status === 'draft' && !tournament.archived_at && <div style={{ marginTop: 16 }}><AdminMutationForm action={updateTournamentAction} submitLabel="Guardar cambios">
          <input type="hidden" name="id" value={tournament.id} />
          <label>Nombre<input name="name" defaultValue={tournament.name} maxLength={160} required /></label>
          <label>Cupo global<input name="maxPairs" defaultValue={tournament.max_pairs} type="number" min="1" max="500" required /></label>
          <label>Descripción<textarea name="description" defaultValue={tournament.description ?? ''} maxLength={3000} /></label>
        </AdminMutationForm></div>}
      </article>)}</div>}</section>
    </div>
  </>;
}
