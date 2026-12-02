// Uso: node scripts/aplicar-paleta.cjs          (solo informa)
//      node scripts/aplicar-paleta.cjs --aplicar (modifica los archivos)
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const CARPETAS = ["app", "components", "lib"];
const APLICAR = process.argv.includes("--aplicar");

// Colores fuera de paleta -> colores oficiales (en contraste AA para texto)
const SUSTITUCIONES = {
    "#F5F6F6": "#F4F5F4",
    "#9BA4AB": "#65717B",
    "#84909A": "#65717B",
    "#EAF1F8": "#EAF2FC",
    "#1F5486": "#2767B1",
    "#A32828": "#C73535",
    "#0E6B47": "#0E6B47",
};

// Colores de la paleta que no deben usarse como texto sobre fondo claro
const AVISOS_TEXTO = [
    { regex: /color:\s*#B77912/gi, aviso: "#B77912 como texto (3,65:1): usar --color-warning-texto" },
    { regex: /color:\s*#16845B/gi, aviso: "#16845B como texto: usar --color-success-texto" },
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
        let contenido = fs.readFileSync(archivo, "utf8");
        const original = contenido;

        for (const [antiguo, nuevo] of Object.entries(SUSTITUCIONES)) {
            if (antiguo === nuevo) continue;
            contenido = contenido.replace(new RegExp(antiguo, "gi"), nuevo);
        }

        for (const { regex, aviso } of AVISOS_TEXTO) {
            if (regex.test(contenido)) {
                console.log(`AVISO ${path.relative(RAIZ, archivo)}: ${aviso}`);
            }
            regex.lastIndex = 0;
        }

        if (contenido !== original) {
            cambios++;
            console.log(`${APLICAR ? "MODIFICADO" : "PENDIENTE"} ${path.relative(RAIZ, archivo)}`);
            if (APLICAR) fs.writeFileSync(archivo, contenido, "utf8");
        }
    }
}

console.log(`\n${cambios} archivo(s) ${APLICAR ? "modificados" : "con cambios pendientes"}.`);