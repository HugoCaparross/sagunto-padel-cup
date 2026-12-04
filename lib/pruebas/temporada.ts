// Regla del circuito: Sagunto Padel Cup no celebra pruebas en junio, julio ni agosto.
// Se valida en servidor. Las fechas son yyyy-mm-dd en horario local; no usa Date local
// para evitar desplazamientos de zona horaria.

export const MESES_SIN_PRUEBAS = [6, 7, 8] as const;

export const MENSAJE_TEMPORADA_CERRADA =
    "Sagunto Padel Cup no celebra pruebas en junio, julio ni agosto. Elige fechas entre septiembre y mayo.";

function mesDe(fecha: string): number {
    return Number(fecha.slice(5, 7));
}

// Lista de meses (año, mes) cubiertos por el rango, de inicio a fin, ambos incluidos.
function mesesDelRango(inicio: string, fin: string): { anio: number; mes: number }[] {
    const [anioIni, mesIni] = inicio.split("-").map(Number);
    const [anioFin, mesFin] = fin.split("-").map(Number);
    const meses: { anio: number; mes: number }[] = [];
    let anio = anioIni;
    let mes = mesIni;
    while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
        meses.push({ anio, mes });
        mes += 1;
        if (mes > 12) {
            mes = 1;
            anio += 1;
        }
    }
    return meses;
}

// true si la fecha (yyyy-mm-dd) cae en un mes sin pruebas.
export function fechaEnTemporadaCerrada(fecha: string): boolean {
    return (MESES_SIN_PRUEBAS as readonly number[]).includes(mesDe(fecha));
}

// Comprueba que ningún día del rango [inicio, fin] cae en un mes sin pruebas.
// Así una prueba que empieza el 31 de mayo y acaba el 1 de junio también se rechaza.
export function rangoPermitidoEnTemporada(inicio: string, fin: string): boolean {
    return !mesesDelRango(inicio, fin).some(({ mes }) =>
        (MESES_SIN_PRUEBAS as readonly number[]).includes(mes)
    );
}