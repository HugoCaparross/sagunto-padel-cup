import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageIntro } from "@/components/ui/PageIntro";
import styles from "./DirectoryContent.module.css";

export type DirectorySection = {
  title: string;
  description: string;
  icon: LucideIcon;
};

type DirectoryContentProps = {
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  sections: DirectorySection[];
};

export function DirectoryContent({
  eyebrow,
  title,
  description,
  emptyTitle,
  emptyDescription,
  sections,
}: DirectoryContentProps) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} description={description} />
      <div className={styles.page}>
        <section className={styles.emptyPanel} aria-label={title}>
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </section>
        <section className={styles.grid} aria-label={`Información de ${title.toLowerCase()}`}>
          {sections.map(({ title: sectionTitle, description: sectionDescription, icon: Icon }) => (
            <Card className={styles.card} key={sectionTitle}>
              <Icon size={22} aria-hidden="true" />
              <h2>{sectionTitle}</h2>
              <p>{sectionDescription}</p>
            </Card>
          ))}
        </section>
      </div>
    </>
  );
}
