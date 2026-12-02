"use client";

import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { ETIQUETAS_CATEGORIA, type Categoria } from "@/lib/constantes";
import { fechaCorta } from "@/lib/formato";
import type { PuntoEvolucion } from "@/lib/ranking/evolucion";

// Colores de trazo: todos cumplen 3:1 sobre blanco (elementos gráficos)
const COLORES = ["var(--color-coral)", "var(--color-navy)", "var(--color-info)", "var(--color-success)"];

type Props = { puntos: PuntoEvolucion[] };

function agrupar(puntos: PuntoEvolucion[], campo: "puntos" | "posicion") {
    const fechas = [...new Set(puntos.map((p) => p.fecha))].sort();
    const categorias = [...new Set(puntos.map((p) => p.categoria))];
    const filas = fechas.map((fecha) => {
        const fila: Record<string, string | number> = { fecha: fechaCorta(fecha) };
        for (const p of puntos) {
            if (p.fecha === fecha) fila[p.categoria] = p[campo];
        }
        return fila;
    });
    return { filas, categorias };
}

function Grafica({
    titulo,
    filas,
    categorias,
    invertida,
}: {
    titulo: string;
    filas: Record<string, string | number>[];
    categorias: Categoria[];
    invertida: boolean;
}) {
    return (
        <figure className="space-y-2">
            <figcaption className="text-sm font-semibold">{titulo}</figcaption>
            <div className="h-64 w-full" role="img" aria-label={`${titulo} a lo largo de la temporada`}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filas} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                        <XAxis dataKey="fecha" fontSize={12} />
                        <YAxis
                            fontSize={12}
                            allowDecimals={false}
                            reversed={invertida}
                            domain={invertida ? [1, "auto"] : ["auto", "auto"]}
                        />
                        <Tooltip />
                        <Legend />
                        {categorias.map((categoria, i) => (
                            <Line
                                key={categoria}
                                type="monotone"
                                dataKey={categoria}
                                name={ETIQUETAS_CATEGORIA[categoria]}
                                stroke={COLORES[i % COLORES.length]}
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                connectNulls
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </figure>
    );
}

export default function EvolucionJugador({ puntos }: Props) {
    if (puntos.length === 0) {
        return <p className="text-sm text-muted">Todavía no hay resultados suficientes para mostrar la evolución.</p>;
    }

    const porPuntos = agrupar(puntos, "puntos");
    const porPosicion = agrupar(puntos, "posicion");

    return (
        <div className="space-y-8">
            <Grafica titulo="Puntos" filas={porPuntos.filas} categorias={porPuntos.categorias} invertida={false} />
            <Grafica titulo="Posición" filas={porPosicion.filas} categorias={porPosicion.categorias} invertida />
        </div>
    );
}