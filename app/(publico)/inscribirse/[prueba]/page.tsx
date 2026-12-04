import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormularioInscripcion, {
    type DatosInscripcion,
} from "@/components/inscripciones/FormularioInscripcion";
import { CATEGORIAS, type Categoria } from "@/lib/constantes";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = {
    title: "Inscripción de pareja",
};

type Props = {
    params: Promise<{ prueba: string }>;
};

type PruebaRow = {
    id: string;
    slug: string;
    nombre: string;
    estado: string;
    fecha_inicio: string;
    fecha_fin: string;
    sede: string;
    precio_pareja_centimos: number;
    plazas_maximas: number;
};

type CategoriaRow = {
    categoria: string;
};

type OcupacionRow = {
    ocupadas: number;
};

export default async function PaginaInscribirse({ params }: Props) {
    const { prueba: slug } = await params;
    const supabase = await crearClienteServidor();

    const { data: prueba, error: errorPrueba } = await supabase
        .from("pruebas")
        .select(
            "id, slug, nombre, estado, fecha_inicio, fecha_fin, sede, precio_pareja_centimos, plazas_maximas"
        )
        .eq("slug", slug)
        .maybeSingle<PruebaRow>();

    if (errorPrueba || !prueba) notFound();

    const [
        { data: categorias, error: errorCategorias },
        { data: ocupacion, error: errorOcupacion },
    ] = await Promise.all([
        supabase
            .from("prueba_categorias")
            .select("categoria")
            .eq("prueba_id", prueba.id),

        supabase
            .from("v_ocupacion")
            .select("ocupadas")
            .eq("prueba_id", prueba.id),
    ]);

    if (errorCategorias || errorOcupacion) {
        throw new Error(
            "No se ha podido cargar la información de inscripción."
        );
    }

    const disponibles = new Set(
        ((categorias ?? []) as CategoriaRow[]).map((fila) => fila.categoria)
    );

    const ocupadas = ((ocupacion ?? []) as OcupacionRow[])
        .reduce((total, fila) => total + fila.ocupadas, 0);

    const datos: DatosInscripcion = {
        prueba: {
            id: prueba.id,
            slug: prueba.slug,
            nombre: prueba.nombre,
            sede: prueba.sede,
            fechaInicio: prueba.fecha_inicio,
            fechaFin: prueba.fecha_fin,
            precioCentimos: prueba.precio_pareja_centimos,
            estado: prueba.estado,
        },
        categorias: CATEGORIAS.filter(
            (categoria) => disponibles.has(categoria)
        ) as Categoria[],
        plazasLibres: Math.max(0, prueba.plazas_maximas - ocupadas),
    };

    return (
        <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
            <nav className="text-sm text-muted">
                <Link href="/calendario" className="hover:underline">
                    Calendario
                </Link>
                <span> / Inscripción</span>
            </nav>

            <FormularioInscripcion datos={datos} />
        </main>
    );
}