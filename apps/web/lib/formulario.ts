import { z } from "zod";

export const equipoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(60, "El nombre no puede superar los 60 caracteres"),
  integrantes: z
    .array(z.number().int().positive())
    .min(2, "Debes incluir al menos 2 integrantes")
    .max(4, "Puedes incluir máximo 4 integrantes")
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Los IDs de integrantes no pueden repetirse",
    }),
});

export type EquipoInput = z.infer<typeof equipoSchema>;

export function leerFormulario(form: FormData) {
  const nombreRaw = form.get("nombre");
  const nombre = typeof nombreRaw === "string" ? nombreRaw : "";

  const integrantes = form.getAll("integrantes").map((valor) => {
    if (typeof valor === "string" && valor.trim() === "") {
      return Number.NaN;
    }
    return Number(valor);
  });

  return equipoSchema.safeParse({
    nombre,
    integrantes,
  });
}