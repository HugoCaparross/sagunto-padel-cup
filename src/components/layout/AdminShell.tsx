"use client";

import type { ReactNode } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import styles from "./AdminShell.module.css";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <AdminSidebar />
      <main className={styles.content}>
        <div className={styles.topbar}><AdminLogoutButton /></div>
        {children}
      </main>
    </div>
  );
}
