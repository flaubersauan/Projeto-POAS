import z from "zod";


export const cadastroSchema = z.object({
    nome: z.string().trim()
        .nonempty("Insira um nome")
        .min(3, "O nome de usuário deve conter pelo menos 3 caracteres")
        .max(50, "O nome de usuário deve conter no máximo 50 caracteres"),
    email: z.string().trim()
        .nonempty("Insira um email")
        .pipe(z.email("Email inválido")),
    senha: z.string()
        .nonempty("Insira uma senha")
        .min(8, "A senha deve conter pelo menos 8 caracteres"),
    confirmarSenha: z.string()
        .nonempty("Confirme a senha")
        .min(8, "A senha deve conter pelo menos 8 caracteres")
}).refine((data) => data.senha === data.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"]
});

export type CadastroFormData = z.infer<typeof cadastroSchema>;

export function criarPerfilSchema(
    generoIdsPermitidos: string[],
    emailAtual: string,
) {
    return z.object({
        nome: z.string().trim()
            .min(3, "O nome deve conter pelo menos 3 caracteres")
            .max(50, "O nome deve conter no máximo 50 caracteres"),
        email: z.string().trim()
            .pipe(z.email("Email inválido")),
        senha_atual: z.string(),
        senha: z.string(),
        sobre_mim: z.string()
            .max(500, "O texto deve conter no máximo 500 caracteres"),
        generos_favoritos: z.array(z.string())
            .max(10, "Selecione no máximo 10 gêneros")
            .refine((ids) => new Set(ids).size === ids.length, {
                message: "Não repita gêneros favoritos",
            })
            .refine((ids) => ids.every((id) => generoIdsPermitidos.includes(id)), {
                message: "Selecione gêneros válidos",
            }),
    }).superRefine((data, context) => {
        if (data.senha && data.senha.length < 8) {
            context.addIssue({
                code: "custom",
                path: ["senha"],
                message: "A nova senha deve conter pelo menos 8 caracteres",
            });
        }

        if (
            (data.email !== emailAtual || data.senha.length > 0) &&
            data.senha_atual.length === 0
        ) {
            context.addIssue({
                code: "custom",
                path: ["senha_atual"],
                message: "Informe sua senha atual para alterar e-mail ou senha",
            });
        }
    });
}

export type PerfilFormData = z.infer<ReturnType<typeof criarPerfilSchema>>;