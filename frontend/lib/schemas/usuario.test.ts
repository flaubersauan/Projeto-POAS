import { describe, expect, it } from "vitest";
import { loginSchema } from "./auth";
import { cadastroSchema, criarPerfilSchema } from "./usuario";

describe("schemas de usuário", () => {
  it("valida cadastro e normaliza nome e e-mail", () => {
    const resultado = cadastroSchema.safeParse({
      nome: "  Ana Silva ",
      email: "  ana@example.com ",
      senha: "senha-segura",
      confirmarSenha: "senha-segura",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.nome).toBe("Ana Silva");
      expect(resultado.data.email).toBe("ana@example.com");
    }
  });

  it("rejeita senhas divergentes e login incompleto", () => {
    expect(
      cadastroSchema.safeParse({
        nome: "Ana",
        email: "ana@example.com",
        senha: "senha-segura",
        confirmarSenha: "outra-senha",
      }).success,
    ).toBe(false);
    expect(loginSchema.safeParse({ email: "ana@example.com", senha: "" }).success)
      .toBe(false);
  });

  it("exige senha atual para alterar credenciais e valida gêneros do perfil", () => {
    const schema = criarPerfilSchema(["drama", "comedia"], "ana@example.com");
    expect(
      schema.safeParse({
        nome: "Ana",
        email: "novo@example.com",
        senha_atual: "",
        senha: "",
        sobre_mim: "",
        generos_favoritos: ["drama"],
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        nome: "Ana",
        email: "ana@example.com",
        senha_atual: "",
        senha: "",
        sobre_mim: "",
        generos_favoritos: ["drama", "drama"],
      }).success,
    ).toBe(false);
  });
});
