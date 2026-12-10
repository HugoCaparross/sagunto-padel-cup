import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { AdminArchiveForm } from '@/components/admin/AdminArchiveForm';
import { archiveCatalogItemAction, createClubAction, updateCatalogItemAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminClubesPage() {
  const { supabase } = await requireAdminPermission('clubs', 'read');
  const { data: clubs, error } = await supabase.from('clubs').select('id,name,slug,address,website_url,description,status,development_record').order('name').limit(200);
  return <>
    <AdminPageIntro title="Clubes" description="Gestiona fichas de clubes y sedes colaboradoras." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Registrar club</h2><AdminMutationForm action={createClubAction} submitLabel="Guardar club">
        <label>Nombre<input name="name" maxLength={160} required /></label><label>Slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} required /></label>
        <label>Web<input name="website" type="url" maxLength={500} /></label><label>Dirección<input name="address" maxLength={250} /></label>
        <small>Se crea en borrador; publicar requiere permiso y revisión.</small>
      </AdminMutationForm></section>
      <section className={styles.panel}><h2>Clubes</h2>{error ? <p role="alert">No se pudieron consultar clubes. Reintenta o contacta con soporte.</p> : !clubs?.length ? <p className={styles.empty}>No hay clubes registrados.</p> : <div className={styles.list}>{clubs.map(club => <article className={styles.panel} key={club.id}>
        <div className={styles.row}><div><strong>{club.name}</strong><small>/{club.slug} · {club.status}{club.development_record ? ' · Desarrollo local' : ''}</small></div>{club.status === 'draft' && <AdminArchiveForm id={club.id} resource="clubs" action={archiveCatalogItemAction} />}</div>
        {club.status !== 'archived' && <div style={{ marginTop: 16 }}><AdminMutationForm action={updateCatalogItemAction} submitLabel="Guardar cambios"><input type="hidden" name="id" value={club.id}/><input type="hidden" name="resource" value="clubs"/><label>Nombre<input name="name" defaultValue={club.name} maxLength={160} required/></label><label>Web<input name="website" type="url" defaultValue={club.website_url ?? ''}/></label><label>Dirección<input name="address" defaultValue={club.address ?? ''} maxLength={250}/></label><label>Descripción<textarea name="description" defaultValue={club.description ?? ''} maxLength={3000}/></label></AdminMutationForm></div>}
      </article>)}</div>}</section>
    </div>
  </>;
}
