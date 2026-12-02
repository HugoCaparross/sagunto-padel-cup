import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerNoticia } from "@/actions/noticias";
import BotonesCompartir from "@/components/compartir/BotonesCompartir";
import CuerpoNoticia from "@/components/noticias/CuerpoNoticia";
import { fechaLarga } from "@/lib/formato";
import { metadatosPagina } from "@/lib/seo/metadatos";
import { ETIQUETAS_NOTICIA } from "@/lib/validadores/noticias";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const noticia = await obtenerNoticia(slug);

  if (!noticia) {
    return { title: "Noticia no encontrada" };
  }

  return metadatosPagina({
    titulo: noticia.titulo,
    descripcion: noticia.resumen,
    ruta: `/noticias/${slug}`,
    imagen: noticia.imagenUrl,
    tipo: "article",
  });
}

export default async function PaginaNoticia({ params }: Props) {
  const { slug } = await params;

  const noticia = await obtenerNoticia(slug);
  if (!noticia) notFound();

  return (
    <main className="container py-12">
      <article className="mx-auto max-w-[720px] space-y-8">
        <nav className="text-sm text-muted">
          <Link href="/noticias" className="hover:underline">
            Noticias
          </Link>
          <span> / {ETIQUETAS_NOTICIA[noticia.categoria]}</span>
        </nav>

        <header className="space-y-4">
          <p className="text-sm uppercase tracking-wide text-muted">
            {ETIQUETAS_NOTICIA[noticia.categoria]}
            {noticia.publicadaAt && ` · ${fechaLarga(noticia.publicadaAt)}`}
          </p>
          <h1 className="heading-font text-5xl leading-tight">{noticia.titulo}</h1>
          <p className="text-lg text-muted">{noticia.resumen}</p>
          <BotonesCompartir titulo={noticia.titulo} texto={noticia.resumen} />
        </header>

        {noticia.imagenUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={noticia.imagenUrl} alt="" className="w-full rounded-xl object-cover" />
        )}

        <CuerpoNoticia texto={noticia.contenido} />

        <footer className="border-t border-border pt-6">
          <Link href="/noticias" className="text-sm underline">
            Volver a las noticias
          </Link>
        </footer>
      </article>
    </main>
  );
}