import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { createPairAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminParejasPage() {
  const { supabase } = await requireAdminPermission('pairs', 'read');
  const [{ data: tournaments }, { data: players }, { data: pairs, error }] = await Promise.all([
    supabase.from('tournaments').select('id,name').is('archived_at', null).order('created_at', { ascending: false }),
    supabase.from('players').select('id,first_name,last_name').is('archived_at', null).order('last_name').limit(1000),
    supabase.from('event_pairs').select('id,tournament_id,player_low_id,player_high_id,development_record').order('created_at', { ascending: false }).limit(500),
  ]);
  const tournamentNames = new Map((tournaments ?? []).map(item => [item.id, item.name]));
  const playerNames = new Map((players ?? []).map(item => [item.id, `${item.first_name} ${item.last_name}`]));
  return <>
    <AdminPageIntro title="Parejas" description="Forma parejas por convocatoria con jugadores activos." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Crear pareja</h2>{!tournaments?.length || (players?.length ?? 0) < 2 ? <p className={styles.empty}>Se necesitan una convocatoria y al menos dos jugadores activos.</p> : <AdminMutationForm action={createPairAction} submitLabel="Registrar pareja">
        <label>Torneo<select name="tournamentId" required defaultValue=""><option value="" disabled>Seleccionar…</option>{tournaments.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>Jugador 1<select name="playerOneId" required defaultValue=""><option value="" disabled>Seleccionar…</option>{players?.map(item => <option value={item.id} key={item.id}>{item.last_name}, {item.first_name}</option>)}</select></label>
        <label>Jugador 2<select name="playerTwoId" required defaultValue=""><option value="" disabled>Seleccionar…</option>{players?.map(item => <option value={item.id} key={item.id}>{item.last_name}, {item.first_name}</option>)}</select></label>
        <small>El servidor valida que sean dos identidades distintas y la base de datos impide duplicar jugador entre parejas de la misma convocatoria.</small>
      </AdminMutationForm>}</section>
      <section className={styles.panel}><h2>Parejas registradas</h2>{error ? <p role="alert">No se pudieron consultar parejas. Reintenta o contacta con soporte.</p> : !pairs?.length ? <p className={styles.empty}>No hay parejas registradas.</p> : <div className={styles.list}>{pairs.map(pair => <article className={styles.row} key={pair.id}><div><strong>{playerNames.get(pair.player_low_id) ?? 'Jugador archivado'} + {playerNames.get(pair.player_high_id) ?? 'Jugador archivado'}</strong><small>{tournamentNames.get(pair.tournament_id) ?? 'Torneo'}{pair.development_record ? ' · Desarrollo local' : ''}</small></div></article>)}</div>}</section>
    </div>
  </>;
}
