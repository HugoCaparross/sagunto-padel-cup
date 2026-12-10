import { Suspense } from "react";
import type { ReactNode } from "react";
import { requireAdminAuthorization } from "@/lib/admin/authorization";
import { AdminShell } from "@/components/layout/AdminShell";

export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status">Verificando acceso administrativo…</p>}>
      <ProtectedAdminLayout>{children}</ProtectedAdminLayout>
    </Suspense>
  );
}

async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  await requireAdminAuthorization();
  return <AdminShell>{children}</AdminShell>;
}
