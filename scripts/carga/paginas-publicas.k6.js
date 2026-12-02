// Prueba de carga progresiva de las páginas públicas.
//
// NO EJECUTADA: requiere un entorno de staging con datos representativos.
// Uso (en una máquina con k6 instalado):
//   BASE_URL=https://staging.tu-dominio.es k6 run scripts/carga/paginas-publicas.k6.js
//
// Nota: 1.000 usuarios simultáneos desde una sola máquina suele quedarse corto;
// para cargas mayores usa k6 en varias máquinas (k6 cloud o k6-operator).

import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
    stages: [
        { duration: "1m", target: 100 },   // funcionamiento inicial
        { duration: "3m", target: 1000 },  // carga esperada en un lanzamiento
        { duration: "2m", target: 1000 },  // mantener
        { duration: "1m", target: 0 },     // bajada
    ],
    thresholds: {
        http_req_failed: ["rate<0.01"],          // menos del 1 % de errores
        http_req_duration: ["p(95)<1500", "p(99)<3000"],
    },
};

const RUTAS = ["/", "/calendario", "/ranking", "/jugadores", "/noticias", "/patrocinadores", "/circuito", "/puntos", "/faq"];

export default function () {
    const ruta = RUTAS[Math.floor(Math.random() * RUTAS.length)];
    const res = http.get(`${BASE}${ruta}`, { tags: { ruta } });

    check(res, {
        "respuesta 200": (r) => r.status === 200,
        "sin error de servidor": (r) => r.status < 500,
    });

    sleep(1);
}