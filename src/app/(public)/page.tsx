import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, MapPin, Trophy, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeading } from "@/components/ui/SectionHeading";
import styles from "./page.module.css";

const quickLinks = [
  { number: "01", title: "El circuito", body: "Conoce cómo se organiza la competición.", href: "/circuito", label: "Descubrir el circuito" },
  { number: "02", title: "Calendario", body: "Consulta las pruebas cuando la organización las publique.", href: "/calendario", label: "Ver calendario" },
  { number: "03", title: "Resultados", body: "Revisa horarios y resultados oficiales publicados.", href: "/resultados", label: "Consultar resultados" },
];

export default function HomePage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroGrid}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>Sagunto · Circuito amateur de pádel</p>
            <h1>El pádel se juega <span>en equipo.</span></h1>
            <p className={styles.intro}>Sigue las pruebas, consulta la información oficial y encuentra tu próximo reto en Sagunto.</p>
            <div className={styles.actions}>
              <Link className={styles.primaryAction} href="/torneos">Explorar torneos <ArrowUpRight size={18} aria-hidden="true" /></Link>
              <Link className={styles.secondaryAction} href="/circuito">Cómo funciona</Link>
            </div>
            <a className={styles.scrollLink} href="#proxima-prueba"><ArrowDown size={16} aria-hidden="true" /> Descubre el circuito</a>
          </div>
          <div className={styles.heroVisual}>
            <div className={styles.heroMark}><Image src="/spc-logo.png" alt="Sagunto Padel Cup" fill sizes="(max-width: 900px) 0px, 360px" priority /></div>
            <span className={styles.visualLabel}>Competición · Comunidad · Pádel</span>
          </div>
        </div>
        <div className={styles.heroRule} aria-hidden="true"><span /></div>
      </section>

      <section className={styles.facts} aria-label="Formato del circuito">
        <div className={styles.factsInner}>
          <div><strong>04</strong><span>Categorías<br />1.ª a 4.ª</span></div>
          <div><strong>02</strong><span>Modalidades<br />masculina y mixta</span></div>
          <div><strong>02</strong><span>Jugadores<br />por pareja</span></div>
          <Link href="/circuito">Conoce el formato <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className={styles.section} id="proxima-prueba">
        <div className={styles.sectionInner}>
          <div className={styles.sectionTopline}>
            <SectionHeading eyebrow="Calendario oficial" title="Próxima prueba" description="Fechas, plazas y condiciones se mostrarán aquí cuando la organización publique una prueba." />
            <Link className={styles.textLink} href="/calendario">Ver calendario <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
          <div className={styles.emptyPanel}>
            <div className={styles.emptyIcon}><CalendarDays size={24} aria-hidden="true" /></div>
            <div><h3>Aún no hay pruebas publicadas</h3><p>La información oficial aparecerá en el calendario y en la ficha de cada torneo.</p></div>
            <Link href="/torneos">Consultar torneos</Link>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.darkSection}`}>
        <div className={styles.sectionInner}>
          <SectionHeading eyebrow="Sagunto Padel Cup" title="Un circuito para jugarlo" description="Compite en pareja, sigue cada prueba y consulta la información publicada por la organización." />
          <div className={styles.quickLinks}>
            {quickLinks.map((item) => <article className={styles.quickCard} key={item.number}>
              <span className={styles.cardNumber}>{item.number}</span><h3>{item.title}</h3><p>{item.body}</p>
              <Link href={item.href}>{item.label} <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </article>)}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionTopline}>
            <SectionHeading eyebrow="Competición" title="Últimos resultados" description="Marcadores y clasificaciones se publicarán después de su validación oficial." />
            <Link className={styles.textLink} href="/resultados">Ir a resultados <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
          <EmptyState title="Todavía no hay resultados publicados" description="Cuando termine una prueba y se aprueben sus resultados, podrás consultarlos aquí." />
        </div>
      </section>

      <section className={`${styles.section} ${styles.softSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.communityHeader}>
            <div><p className={styles.eyebrowDark}>Comunidad SPC</p><h2>Clubes, colaboradores<br />y actualidad.</h2></div>
            <p>Un punto de encuentro para jugadores, clubes y personas que impulsan el pádel en Sagunto.</p>
          </div>
          <div className={styles.communityGrid}>
            <Link className={styles.communityCard} href="/clubes"><MapPin size={22} aria-hidden="true" /><span>Clubes</span><strong>Conoce las sedes del circuito</strong><ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link className={styles.communityCard} href="/patrocinadores"><UsersRound size={22} aria-hidden="true" /><span>Colaboradores</span><strong>Marcas que apoyan el pádel</strong><ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link className={styles.communityCard} href="/noticias"><Trophy size={22} aria-hidden="true" /><span>Actualidad</span><strong>Noticias de Sagunto Padel Cup</strong><ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
          <div className={styles.communityNote}><span>Contenido oficial pendiente de publicación.</span><Link href="/noticias">Ver noticias</Link></div>
        </div>
      </section>
    </>
  );
}
