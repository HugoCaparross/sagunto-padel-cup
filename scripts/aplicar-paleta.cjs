// Uso: node scripts/aplicar-paleta.cjs            (solo informa)
//      node scripts/aplicar-paleta.cjs --aplicar  (modifica los archivos)
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const CARPETAS = ["app", "components", "lib"];
const APLICAR = process.argv.includes("--aplicar");

// Colores fuera de paleta -> colores oficiales
const SUSTITUCIONES = {
    "#F5F6F6": "#F4F5F4",
    "#9BA4AB": "#65717B",
    "#84909A": "#65717B",
    "#EAF1F8": "#EAF2FC",
    "#1F5486": "#2767B1",
    "#A32828": "#C73535",
    "#F7F8F6": "#FAFAF9",
    "#5B6670": "#65717B",
};

// Reglas de texto: el color de advertencia (#B77912) no cumple AA como texto sobre blanco
const REGLAS_TEXTO = [
    { regex: /text-\[var\(--color-warning\)\]/g, cambio: "text-[var(--color-warning-texto)]" },
    { regex: /color:\s*var\(--color-warning\)/g, cambio: "color: var(--color-warning-texto)" },
];

// Avisos que requieren revisión manual
const AVISOS = [
    { regex: /color:\s*#16845B/gi, aviso: "#16845B como texto: usar --color-success-texto" },
    { regex: /color:\s*#B77912/gi, aviso: "#B77912 como texto: usar --color-warning-texto" },
];

function recorrer(dir, salida = []) {
    if (!fs.existsSync(dir)) return salida;
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, entrada.name);
        if (entrada.isDirectory()) {
            if (entrada.name === "node_modules" || entrada.name.startsWith(".")) continue;
            recorrer(ruta, salida);
        } else if (/\.(css|tsx|ts)$/.test(entrada.name)) {
            salida.push(ruta);
        }
    }
    return salida;
}

let cambios = 0;
for (const carpeta of CARPETAS) {
    for (const archivo of recorrer(path.join(RAIZ, carpeta))) {
        const relativa = path.relative(RAIZ, archivo);
        const original = fs.readFileSync(archivo, "utf8");
        let contenido = original;

        for (const [antiguo, nuevo] of Object.entries(SUSTITUCIONES)) {
            contenido = contenido.replace(new RegExp(antiguo, "gi"), nuevo);
        }
        for (const { regex, cambio } of REGLAS_TEXTO) {
            contenido = contenido.replace(regex, cambio);
        }
        for (const { regex, aviso } of AVISOS) {
            if (regex.test(contenido)) console.log(`AVISO ${relativa}: ${aviso}`);
            regex.lastIndex = 0;
        }

        if (contenido !== original) {
            cambios++;
            console.log(`${APLICAR ? "MODIFICADO" : "PENDIENTE"} ${relativa}`);
            if (APLICAR) fs.writeFileSync(archivo, contenido, "utf8");
        }
    }
}

console.log(`\n${cambios} archivo(s) ${APLICAR ? "modificados" : "con cambios pendientes"}.`);