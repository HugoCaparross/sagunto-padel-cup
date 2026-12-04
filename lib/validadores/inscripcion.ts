import { z } from "zod";
import { CATEGORIAS } from "@/lib/constantes";

// Esquemas heredados: se mantienen mientras se terminan de retirar
// las pantallas antiguas de cuenta y búsqueda de pareja.
export const esquemaCrearInscripcion = z.object({
    pruebaId: z.uuid(),
    categoria: z.enum(CATEGORIAS),
});

export const esquemaInscripcionId = z.object({
    inscripcionId: z.uuid(),
});

const esquemaJugadorInscripcion = z.object({
    nombre: z.string().trim().min(2, "Introduce el nombre").max(80),
    apellidos: z.string().trim().min(2, "Introduce los apellidos").max(100),
    telefono: z.string().trim().min(9, "Introduce un teléfono válido").max(30)
        .refine((value) => value.replace(/\D/g, "").length >= 9, "Introduce un teléfono válido"),
    correo: z.union([
        z.email("Introduce un email válido"),
        z.literal(""),
    ]).optional().default(""),
    aceptaPrivacidad: z.literal(true, {
        error: "Es necesario aceptar la política de privacidad",
    }),
    confirmaMayoria: z.literal(true, {
        error: "Confirma que el jugador es mayor de edad o cuenta con autorización de su tutor",
    }),
    consentimientoImagen: z.boolean(),
    visibilidadPublica: z.boolean(),
});

export const esquemaInscripcionPublica = z.object({
    pruebaId: z.uuid(),
    categoria: z.enum(CATEGORIAS),
    modalidad: z.enum(["masculina", "femenina", "mixta"]),
    jugador1: esquemaJugadorInscripcion,
    jugador2: esquemaJugadorInscripcion,
});

export const esquemaRetiradaPublica = z.object({
    token: z.string().min(32).max(200).regex(/^[A-Za-z0-9_-]+$/),
});

export type DatosInscripcionPublica = z.infer<typeof esquemaInscripcionPublica>;