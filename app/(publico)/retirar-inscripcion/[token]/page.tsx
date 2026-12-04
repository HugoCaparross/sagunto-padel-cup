import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RetiradaInscripcion from "@/components/inscripciones/RetiradaInscripcion";

export const metadata: Metadata = {
    title: "Retirar inscripción",
    robots: {
        index: false,
        follow: false,
    },
};

type Props = {
    params: Promise<{ token: string }>;
};

export default async function PaginaRetirada({ params }: Props) {
    const { token } = await params;

    if (!/^[A-Za-z0-9_-]{32,200}$/.test(token)) {
        notFound();
    }

    return (
        <main className="mx-auto max-w-lg px-4 py-12">
            <RetiradaInscripcion token={token} />
        </main>
    );
}