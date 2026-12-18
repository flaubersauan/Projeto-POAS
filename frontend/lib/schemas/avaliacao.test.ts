import { describe, expect, it } from "vitest";
import { avaliacaoSchema } from "./avaliacao";

describe("avaliacaoSchema", () => {
  it("rejeita envio sem nota explicitamente selecionada", () => {
    const resultado = avaliacaoSchema.safeParse({ comentario: "Boa história" });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0].message).toBe("Selecione uma nota");
    }
  });

  it("aceita uma nota válida quando selecionada", () => {
    expect(
      avaliacaoSchema.safeParse({ estrelas: 4.5, comentario: "" }).success,
    ).toBe(true);
  });
});
