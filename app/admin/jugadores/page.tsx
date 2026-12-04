import Boton from "@/components/ui/Boton";
import type { Metadata } from "next";
import Link from "next/link";
import { cargarListadoJugadores } from "@/lib/jugadores/admin-datos";
import { fechaCorta } from "@/lib/formato";

export const metadata: Metadata = { title: "Jugadores · Admin" };

type Props = {
  searchParams: Promise<{ q?: string; estado?: string }>;
};

export default async function PaginaJugadores({ searchParams }: Props) {
  const sp = await searchParams;
  const jugadores = await cargarListadoJugadores();

  const termino = (sp.q ?? "").trim().toLowerCase();
  const estado = sp.estado ?? "todos";

  const filtrados = jugadores.filter((j) => {
    if (estado === "activos" && !j.activo) return false;
    if (estado === "inactivos" && j.activo) return false;
    if (!termino) return true;
    return (
      j.nombre.toLowerCase().includes(termino) ||
      (j.email ?? "").toLowerCase().includes(termino) ||
      (j.telefono ?? "").toLowerCase().includes(termino) ||
      j.codigo.toLowerCase().includes(termino)
    );
  });

  const activos = jugadores.filter((j) => j.activo).length;

  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Jugadores</h1>
        <p className="text-sm text-[var(--color-muted)]">
          {jugadores.length} registrados · {activos} activos
        </p>
      </header>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 text-sm ring-1 ring-[var(--color-border)]">
        <label className="flex min-w-[220px] flex-1 flex-col gap-1">
          <span className="text-[var(--color-muted)]">Buscar por nombre, código, email o teléfono</span>
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            className="rounded-md border border-[var(--color-border)] px-2 py-1.5"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[var(--color-muted)]">Mostrar</span>
          <select name="estado" defaultValue={estado} className="rounded-md border border-[var(--color-border)] px-2 py-1.5">
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </label>

        <Boton variante="secundario" tamano="md" type="submit" className="">
          Filtrar
        </Boton>
      </form>

      {filtrados.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">No hay jugadores con esos filtros.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-[var(--color-border)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-surface)] text-left text-sm uppercase text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-2">Jugador</th>
                <th className="px-4 py-2">Código</th>
                <th className="px-4 py-2">Email / teléfono</th>
                <th className="px-4 py-2 text-right">Activas</th>
                <th className="px-4 py-2 text-right">Pruebas</th>
                <th className="px-4 py-2 text-right">Puntos</th>
                <th className="px-4 py-2">Última inscripción</th>
                <th className="px-4 py-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((j) => (
                <tr key={j.id} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-2">
                    <Link href={`/admin/jugadores/${j.id}`} className="font-medium hover:underline">
                      {j.nombre}
                    </Link>
                    {!j.visible && (
                      <span className="ml-2 text-sm text-[var(--color-muted)]">no aparece en el ranking público</span>
                    )}
                  </td>
                  <td className="px-4 py-2">{j.codigo}</td>
                  <td className="px-4 py-2 text-[var(--color-muted)]">{j.email ?? "—"}<span className="block">{j.telefono ?? "—"}</span></td>
                  <td className="px-4 py-2 text-right">{j.inscripcionesActivas}</td>
                  <td className="px-4 py-2 text-right">{j.pruebasJugadas}</td>
                  <td className="px-4 py-2 text-right">{j.puntos}</td>
                  <td className="px-4 py-2">
                    {j.ultimaActividad ? fechaCorta(j.ultimaActividad) : "—"}
                  </td>
                  <td className="px-4 py-2">
                    {j.activo ? (
                      <span className="text-[var(--color-success)]">Activo</span>
                    ) : (
                      <span className="text-[var(--color-muted)]">Inactivo</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}