import { AdminPageIntro } from '@/components/ui/AdminPageIntro';
import { AdminMutationForm } from '@/components/admin/AdminMutationForm';
import { createCategoryAction } from '../actions';
import { requireAdminPermission } from '@/lib/admin/authorization';
import styles from '@/components/admin/admin-data.module.css';

export default async function AdminCategoriasPage() {
  const { supabase } = await requireAdminPermission('categories', 'read');
  const [{ data: tournaments }, { data: categories, error }] = await Promise.all([
    supabase.from('tournaments').select('id,name,status').neq('status', 'archived').order('created_at', { ascending: false }),
    supabase.from('tournament_categories').select('id,tournament_id,category_code,max_pairs,capacity_mode,status,tournament_modalities(code,max_pairs)').order('category_code'),
  ]);
  const tournamentNames = new Map((tournaments ?? []).map(item => [item.id, item.name]));
  return <>
    <AdminPageIntro title="Categorías y modalidades" description="Configura categorías sin resolver el reparto de cupos pendiente." status="Persistencia Supabase" />
    <div className={styles.layout}>
      <section className={styles.panel}><h2>Nueva categoría</h2>{!tournaments?.length ? <p className={styles.empty}>Crea primero un torneo en borrador.</p> : <AdminMutationForm action={createCategoryAction} submitLabel="Crear categoría">
        <label>Torneo<select name="tournamentId" required defaultValue=""><option value="" disabled>Seleccionar…</option>{tournaments.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>Categoría<select name="categoryCode" required defaultValue=""><option value="" disabled>Seleccionar…</option>{['1','2','3','4'].map(code => <option value={code} key={code}>{code}ª categoría</option>)}</select></label>
        <label>Cupo máximo de categoría<input name="maxPairs" type="number" min="1" max="500" required /></label>
        <small>La operación crea ambas modalidades con cupos nulos y el reparto pendiente. No abre inscripciones.</small>
      </AdminMutationForm>}</section>
      <section className={styles.panel}><h2>Categorías configuradas</h2>{error ? <p role="alert">No se pudieron consultar categorías. Reintenta o contacta con soporte.</p> : !categories?.length ? <p className={styles.empty}>No hay categorías configuradas.</p> : <div className={styles.list}>{categories.map(category => <article className={styles.row} key={category.id}><div><strong>{tournamentNames.get(category.tournament_id) ?? 'Torneo'} · {category.category_code}ª</strong><small>Máximo {category.max_pairs} parejas · {category.status} · reparto {category.capacity_mode ?? 'pendiente de aprobación'}</small><small>{(category.tournament_modalities ?? []).map(modality => `${modality.code}: ${modality.max_pairs ?? 'sin cupo asignado'}`).join(' · ')}</small></div></article>)}</div>}</section>
    </div>
  </>;
}
