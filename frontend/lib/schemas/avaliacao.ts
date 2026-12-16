import z from "zod";

export const avaliacaoSchema = z.object({
  estrelas: z
    .number({
      error: "Selecione uma nota",
    })
    .min(0.5, "Selecione uma nota")
    .max(5, "Selecione uma nota")
    .refine(
      (valor) => Math.round(valor * 2) === valor * 2,
      "Selecione uma nota",
    ),
  comentario: z
    .string()
    .trim()
    .max(1000, "O comentário deve conter no máximo 1000 caracteres")
    .optional(),
});

export type AvaliacaoFormData = z.infer<typeof avaliacaoSchema>;
