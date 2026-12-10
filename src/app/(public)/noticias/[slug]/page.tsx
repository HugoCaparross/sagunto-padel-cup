import { notFound } from "next/navigation";

export default function NoticiaDetailPage() {
  // There are no published news records until the content source is connected.
  notFound();
}
export const instant = false;

