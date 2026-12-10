import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { AdminArchiveForm } from '@/components/admin/AdminArchiveForm';
import { archivePlayerAction, createPlayerAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminJugadoresPage() {
  const { supabase } = await requireAdminPermission('players', 'read');
  const { data: players, error } = await supabase.from('players').select('id,first_name,last_name,archived_at,development_record,player_contacts(email,phone)').order('last_name').limit(200);
  return <>
    <AdminPageIntro title="Jugadores" description="Alta y consulta de fichas de jugadores." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Registrar jugador</h2><AdminMutationForm action={createPlayerAction} submitLabel="Guardar jugador">
        <label>Nombre<input name="firstName" maxLength={100} required /></label>
        <label>Apellidos<input name="lastName" maxLength={120} required /></label>
        <label>Correo electrónico<input name="email" type="email" maxLength={254} /></label>
        <label>Teléfono<input name="phone" type="tel" maxLength={40} /></label>
        <small>Se exige al menos un medio de contacto. No se asigna visibilidad pública ni consentimiento automáticamente.</small>
      </AdminMutationForm></section>
      <section className={styles.panel}><h2>Fichas registradas</h2>{error ? <p role="alert">No se pudo consultar jugadores. Reintenta o contacta con soporte.</p> : !players?.length ? <p className={styles.empty}>No hay jugadores registrados.</p> : <div className={styles.list}>{players.map((player) => {
        const contact = Array.isArray(player.player_contacts) ? player.player_contacts[0] : player.player_contacts;
        return <article className={styles.row} key={player.id}><div><strong>{player.first_name} {player.last_name}</strong><small>{contact?.email || contact?.phone || 'Sin contacto visible'}{player.development_record ? ' · Desarrollo local' : ''}{player.archived_at ? ' · Archivado' : ''}</small></div>{!player.archived_at && <AdminArchiveForm id={player.id} action={archivePlayerAction} />}</article>;
      })}</div>}</section>
    </div>
  </>;
}
