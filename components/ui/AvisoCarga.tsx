type Props = {
    titulo?: string;
    texto?: string;
};

/** Aviso cuando una sección no ha podido cargarse. No significa que no haya datos. */
export default function AvisoCarga({
    titulo = "No podemos cargar esta información ahora",
    texto = "Ha habido un problema al consultar los datos. Vuelve a intentarlo en unos minutos.",
}: Props) {
    return (
        <div role="alert" className="card p-6">
            <p className="font-semibold">{titulo}</p>
            <p className="mt-1 text-sm text-muted">{texto}</p>
        </div>
    );
}