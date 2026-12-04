import { redirect } from "next/navigation";

// El registro público de jugadores se ha retirado: las inscripciones
// se realizarán sin crear cuentas. Las cuentas nuevas las gestiona
// exclusivamente la organización desde Supabase Auth.

export default function PaginaRegistroRetirada(): never {
  redirect("/");
}