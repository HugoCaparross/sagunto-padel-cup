'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminPermission } from '@/lib/admin/authorization';

export type AdminActionState = { ok: boolean; message: string };
const emptyState: AdminActionState = { ok: false, message: '' };

function value(formData: FormData, key: string) {
  const field = formData.get(key);
  return typeof field === 'string' ? field.trim() : '';
}

function safeDatabaseMessage(error: { code?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505') return 'Ya existe un registro con esos datos.';
  if (error.code === '23503') return 'La operación no es válida porque faltan referencias relacionadas.';
  if (error.code === '23514') return 'Los datos no cumplen las reglas de integridad.';
  if (error.code === '42501') return 'La sesión no tiene permiso para esta operación.';
  return fallback;
}

export async function createPlayerAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ firstName: z.string().trim().min(1).max(100), lastName: z.string().trim().min(1).max(120), email: z.union([z.literal(''), z.email()]), phone: z.string().max(40) }).safeParse({ firstName: value(formData, 'firstName'), lastName: value(formData, 'lastName'), email: value(formData, 'email'), phone: value(formData, 'phone') });
  if (!parsed.success) return { ...emptyState, message: 'Revisa nombre, apellidos y correo.' };
  if (!parsed.data.email && !parsed.data.phone) return { ...emptyState, message: 'Indica al menos un medio de contacto.' };
  const { supabase } = await requireAdminPermission('players', 'create');
  const { error } = await supabase.rpc('create_admin_player', { p_first_name: parsed.data.firstName, p_last_name: parsed.data.lastName, p_email: parsed.data.email || null, p_phone: parsed.data.phone || null });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo guardar el jugador.') };
  revalidatePath('/admin/jugadores');
  return { ok: true, message: 'Jugador guardado.' };
}

const slugSchema = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.');
export async function createTournamentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ name: z.string().trim().min(1).max(160), slug: slugSchema, maxPairs: z.coerce.number().int().positive().max(500), description: z.string().trim().max(3000) }).safeParse({ name: value(formData, 'name'), slug: value(formData, 'slug'), maxPairs: value(formData, 'maxPairs'), description: value(formData, 'description') });
  if (!parsed.success) return { ...emptyState, message: parsed.error.issues[0]?.message ?? 'Revisa los datos del torneo.' };
  const { supabase } = await requireAdminPermission('tournaments', 'create');
  const { error } = await supabase.from('tournaments').insert({ name: parsed.data.name, slug: parsed.data.slug, max_pairs: parsed.data.maxPairs, description: parsed.data.description || null, status: 'draft' });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo crear el torneo.') };
  revalidatePath('/admin/torneos');
  return { ok: true, message: 'Torneo guardado como borrador.' };
}

export async function createCategoryAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ tournamentId: z.string().uuid(), categoryCode: z.enum(['1', '2', '3', '4']), maxPairs: z.coerce.number().int().positive().max(500) }).safeParse({ tournamentId: value(formData, 'tournamentId'), categoryCode: value(formData, 'categoryCode'), maxPairs: value(formData, 'maxPairs') });
  if (!parsed.success) return { ...emptyState, message: 'Selecciona un torneo y revisa la categoría y su cupo.' };
  const { supabase } = await requireAdminPermission('categories', 'create');
  const { error } = await supabase.rpc('create_admin_category', { p_tournament_id: parsed.data.tournamentId, p_category_code: parsed.data.categoryCode, p_max_pairs: parsed.data.maxPairs });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo crear la categoría.') };
  revalidatePath('/admin/categorias');
  return { ok: true, message: 'Categoría y modalidades guardadas en borrador. El reparto de cupos permanece sin definir.' };
}

export async function createPairAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ tournamentId: z.string().uuid(), playerOneId: z.string().uuid(), playerTwoId: z.string().uuid() }).safeParse({ tournamentId: value(formData, 'tournamentId'), playerOneId: value(formData, 'playerOneId'), playerTwoId: value(formData, 'playerTwoId') });
  if (!parsed.success || parsed.data.playerOneId === parsed.data.playerTwoId) return { ...emptyState, message: 'Elige una convocatoria y dos jugadores distintos.' };
  const [playerLowId, playerHighId] = [parsed.data.playerOneId, parsed.data.playerTwoId].sort();
  const { supabase } = await requireAdminPermission('pairs', 'create');
  const { error } = await supabase.from('event_pairs').insert({ tournament_id: parsed.data.tournamentId, player_low_id: playerLowId, player_high_id: playerHighId, development_record: false });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo registrar la pareja. Comprueba que sus jugadores estén disponibles en esta convocatoria.') };
  revalidatePath('/admin/parejas');
  return { ok: true, message: 'Pareja registrada para la convocatoria.' };
}

export async function archiveTournamentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = z.string().uuid().safeParse(value(formData, 'id'));
  if (!id.success) return { ...emptyState, message: 'Identificador de torneo no válido.' };
  const reason = z.string().trim().min(5).max(500).safeParse(value(formData, 'reason'));
  if (!reason.success) return { ...emptyState, message: 'Indica un motivo de al menos cinco caracteres.' };
  const { supabase } = await requireAdminPermission('tournaments', 'archive');
  const { data, error } = await supabase.rpc('archive_admin_record', { p_resource: 'tournaments', p_id: id.data, p_reason: reason.data });
  if (error || data !== true) return { ...emptyState, message: safeDatabaseMessage(error, 'Solo se pueden archivar torneos en borrador.') };
  revalidatePath('/admin/torneos');
  return { ok: true, message: 'Torneo archivado.' };
}

export async function updateTournamentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(160), maxPairs: z.coerce.number().int().positive().max(500), description: z.string().trim().max(3000) }).safeParse({ id: value(formData, 'id'), name: value(formData, 'name'), maxPairs: value(formData, 'maxPairs'), description: value(formData, 'description') });
  if (!parsed.success) return { ...emptyState, message: 'Revisa los datos del torneo.' };
  const { supabase } = await requireAdminPermission('tournaments', 'update');
  const { data, error } = await supabase.from('tournaments').update({ name: parsed.data.name, max_pairs: parsed.data.maxPairs, description: parsed.data.description || null }).eq('id', parsed.data.id).eq('status', 'draft').is('archived_at', null).select('id').maybeSingle();
  if (error || !data) return { ...emptyState, message: error ? safeDatabaseMessage(error, 'No se pudieron guardar los cambios.') : 'Solo se pueden modificar torneos en borrador.' };
  revalidatePath('/admin/torneos');
  return { ok: true, message: 'Cambios guardados.' };
}

export async function createClubAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ name: z.string().trim().min(1).max(160), slug: slugSchema, website: z.union([z.literal(''), z.url()]), address: z.string().trim().max(250) }).safeParse({ name: value(formData, 'name'), slug: value(formData, 'slug'), website: value(formData, 'website'), address: value(formData, 'address') });
  if (!parsed.success) return { ...emptyState, message: parsed.error.issues[0]?.message ?? 'Revisa los datos del club.' };
  const { supabase } = await requireAdminPermission('clubs', 'create');
  const { error } = await supabase.from('clubs').insert({ name: parsed.data.name, slug: parsed.data.slug, website_url: parsed.data.website || null, address: parsed.data.address || null, status: 'draft' });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo guardar el club.') };
  revalidatePath('/admin/clubes');
  return { ok: true, message: 'Club guardado como borrador.' };
}

export async function createSponsorAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ name: z.string().trim().min(1).max(160), slug: slugSchema, website: z.union([z.literal(''), z.url()]), description: z.string().trim().max(1000) }).safeParse({ name: value(formData, 'name'), slug: value(formData, 'slug'), website: value(formData, 'website'), description: value(formData, 'description') });
  if (!parsed.success) return { ...emptyState, message: parsed.error.issues[0]?.message ?? 'Revisa los datos del patrocinador.' };
  const { supabase } = await requireAdminPermission('sponsors', 'create');
  const { error } = await supabase.from('sponsors').insert({ name: parsed.data.name, slug: parsed.data.slug, website_url: parsed.data.website || null, description: parsed.data.description || null, status: 'draft' });
  if (error) return { ...emptyState, message: safeDatabaseMessage(error, 'No se pudo guardar el patrocinador.') };
  revalidatePath('/admin/patrocinadores');
  return { ok: true, message: 'Patrocinador guardado como borrador.' };
}

export async function archiveCatalogItemAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ id: z.string().uuid(), resource: z.enum(['clubs', 'sponsors']) }).safeParse({ id: value(formData, 'id'), resource: value(formData, 'resource') });
  if (!parsed.success) return { ...emptyState, message: 'Registro o tipo no válido.' };
  const reason = z.string().trim().min(5).max(500).safeParse(value(formData, 'reason'));
  if (!reason.success) return { ...emptyState, message: 'Indica un motivo de al menos cinco caracteres.' };
  const { supabase } = await requireAdminPermission(parsed.data.resource, 'archive');
  const { data, error } = await supabase.rpc('archive_admin_record', { p_resource: parsed.data.resource, p_id: parsed.data.id, p_reason: reason.data });
  if (error || data !== true) return { ...emptyState, message: safeDatabaseMessage(error, 'Solo se pueden archivar borradores.') };
  revalidatePath(parsed.data.resource === 'clubs' ? '/admin/clubes' : '/admin/patrocinadores');
  return { ok: true, message: 'Registro archivado.' };
}

export async function updateCatalogItemAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ id: z.string().uuid(), resource: z.enum(['clubs', 'sponsors']), name: z.string().trim().min(1).max(160), website: z.union([z.literal(''), z.url()]), description: z.string().trim().max(3000), address: z.string().trim().max(250) }).safeParse({ id: value(formData, 'id'), resource: value(formData, 'resource'), name: value(formData, 'name'), website: value(formData, 'website'), description: value(formData, 'description'), address: value(formData, 'address') });
  if (!parsed.success) return { ...emptyState, message: parsed.error.issues[0]?.message ?? 'Revisa los datos.' };
  const { supabase } = await requireAdminPermission(parsed.data.resource, 'update');
  const fields = parsed.data.resource === 'clubs'
    ? { name: parsed.data.name, website_url: parsed.data.website || null, description: parsed.data.description || null, address: parsed.data.address || null }
    : { name: parsed.data.name, website_url: parsed.data.website || null, description: parsed.data.description || null };
  const { data, error } = await supabase.from(parsed.data.resource).update(fields).eq('id', parsed.data.id).neq('status', 'archived').select('id').maybeSingle();
  if (error || !data) return { ...emptyState, message: error ? safeDatabaseMessage(error, 'No se pudieron guardar los cambios.') : 'Registro inexistente o archivado.' };
  revalidatePath(parsed.data.resource === 'clubs' ? '/admin/clubes' : '/admin/patrocinadores');
  return { ok: true, message: 'Cambios guardados.' };
}

export async function archivePlayerAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = z.string().uuid().safeParse(value(formData, 'id'));
  if (!id.success) return { ...emptyState, message: 'Identificador de jugador no válido.' };
  const reason = z.string().trim().min(5).max(500).safeParse(value(formData, 'reason'));
  if (!reason.success) return { ...emptyState, message: 'Indica un motivo de al menos cinco caracteres.' };
  const { supabase } = await requireAdminPermission('players', 'archive');
  const { data, error } = await supabase.rpc('archive_admin_record', { p_resource: 'players', p_id: id.data, p_reason: reason.data });
  if (error || data !== true) return { ...emptyState, message: safeDatabaseMessage(error, 'No se puede archivar un jugador con referencias a competición.') };
  revalidatePath('/admin/jugadores');
  return { ok: true, message: 'Jugador archivado.' };
}
