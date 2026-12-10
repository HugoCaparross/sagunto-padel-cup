'use client';

import { useActionState } from 'react';
import type { AdminActionState } from '@/app/admin/actions';
import styles from './admin-data.module.css';

export function AdminArchiveForm({ id, resource, action }: { id: string; resource?: 'clubs' | 'sponsors'; action: (state: AdminActionState, data: FormData) => Promise<AdminActionState> }) {
  const [state, formAction, pending] = useActionState(action, { ok: false, message: '' });
  return <form action={formAction}><input type="hidden" name="id" value={id}/>{resource && <input type="hidden" name="resource" value={resource}/>}<label className={styles.reason}>Motivo<input name="reason" minLength={5} maxLength={500} required /></label><button disabled={pending}>{pending ? '…' : 'Archivar'}</button>{state.message && <span className={styles.empty} role={state.ok ? 'status' : 'alert'}>{state.message}</span>}</form>;
}
