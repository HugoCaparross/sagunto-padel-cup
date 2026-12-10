import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { AdminArchiveForm } from '@/components/admin/AdminArchiveForm';
import { archiveCatalogItemAction, createSponsorAction, updateCatalogItemAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminPatrocinadoresPage() {
  const { supabase } = await requireAdminPermission('sponsors', 'read');
  const { data: sponsors, error } = await supabase.from('sponsors').select('id,name,slug,website_url,description,status,development_record').order('name').limit(200);
  return <>
    <AdminPageIntro title="Patrocinadores" description="Administra fichas y presencia de los colaboradores del circuito." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Registrar patrocinador</h2><AdminMutationForm action={createSponsorAction} submitLabel="Guardar patrocinador">
        <label>Nombre<input name="name" maxLength={160} required /></label><label>Slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} required /></label>
        <label>Web<input name="website" type="url" maxLength={500} /></label><label>Descripción<textarea name="description" maxLength={1000} /></label>
        <small>Se crea como borrador y no aparece en la web pública hasta su publicación autorizada.</small>
      </AdminMutationForm></section>
      <section className={styles.panel}><h2>Colaboradores</h2>{error ? <p role="alert">No se pudieron consultar patrocinadores. Reintenta o contacta con soporte.</p> : !sponsors?.length ? <p className={styles.empty}>No hay patrocinadores registrados.</p> : <div className={styles.list}>{sponsors.map(sponsor => <article className={styles.panel} key={sponsor.id}>
        <div className={styles.row}><div><strong>{sponsor.name}</strong><small>/{sponsor.slug} · {sponsor.status}{sponsor.development_record ? ' · Desarrollo local' : ''}</small></div>{sponsor.status === 'draft' && <AdminArchiveForm id={sponsor.id} resource="sponsors" action={archiveCatalogItemAction} />}</div>
        {sponsor.status !== 'archived' && <div style={{ marginTop: 16 }}><AdminMutationForm action={updateCatalogItemAction} submitLabel="Guardar cambios"><input type="hidden" name="id" value={sponsor.id}/><input type="hidden" name="resource" value="sponsors"/><label>Nombre<input name="name" defaultValue={sponsor.name} maxLength={160} required/></label><label>Web<input name="website" type="url" defaultValue={sponsor.website_url ?? ''}/></label><label>Descripción<textarea name="description" defaultValue={sponsor.description ?? ''} maxLength={3000}/></label></AdminMutationForm></div>}
      </article>)}</div>}</section>
    </div>
  </>;
}
