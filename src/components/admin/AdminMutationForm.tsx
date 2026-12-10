'use client';

import { useActionState, type ReactNode } from 'react';
import type { AdminActionState } from '@/app/admin/actions';
import styles from './admin-data.module.css';

export function AdminMutationForm({ action, children, submitLabel }: { action: (state: AdminActionState, data: FormData) => Promise<AdminActionState>; children: ReactNode; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(action, { ok: false, message: '' });
  return <form className={styles.form} action={formAction}>{children}<button disabled={pending}>{pending ? 'Guardando…' : submitLabel}</button>{state.message && <p role={state.ok ? 'status' : 'alert'}>{state.message}</p>}</form>;
}
