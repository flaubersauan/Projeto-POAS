"use client";

import { postCreateUsuario } from "@/actions/usuario";
import Button from "@/components/ui/Button";
import InputAuth from "@/components/features/auth/InputAuth";
import { CadastroFormData, cadastroSchema } from "@/lib/schemas/usuario";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FieldError from "@/components/features/auth/FieldError";
import { alert } from "@/lib/alert";
import { useRouter } from "next/navigation";
import useStepForm from "@/hooks/useStepForm";


export default function FormCadastro() {
  const router = useRouter();
  const {register, handleSubmit, trigger, setFocus, formState: { isSubmitting, errors }} = useForm<CadastroFormData>({
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: {
      nome: "",
      email: "",
      senha: "",
      confirmarSenha: ""
    },
    resolver: zodResolver(cadastroSchema)
  });
  const { fields, step, handleNextStep, handleStepKeyDown } = useStepForm(
    cadastroSchema,
    trigger,
    setFocus,
  );

  async function onSubmit(data: CadastroFormData) {
    try {
      const response = await postCreateUsuario({
        nome: data.nome,
        email: data.email,
        senha: data.senha
      });

      if (response?.status === 201) {
        await alert.fire({
          icon: "success",
          title: "Usuário cadastrado",
          text: "Prossiga para fazer login"
        });
        router.push("/login");
      } else if (response?.status === 409) {
        const result = await alert.fire({
          icon: "error",
          title: "Email já cadastrado",
          text: "Insira outro email ou faça login",
          showCancelButton: true,
          cancelButtonText: "Voltar",
          confirmButtonText: "Iniciar sessão"
        });
        if (result.isConfirmed) router.push("/login");
      } else if (!response.success) {
        console.log(response.status, response.error);
        await alert.fire({
          icon: "error",
          title: "Erro",
          text: "Erro interno"
        });
      }
    } catch(error) {
      console.log(error)
      await alert.fire({
        icon: "question",
        title: "Erro",
        text: "Erro interno"
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="flex flex-col gap-2 w-90">
        <h1 className="text-4xl font-medium mb-8 text-center">Cadastro</h1>

        {step >= 0 && (
          <div>
            <InputAuth id="nome" labelValue="Nome de usuário" {...register("nome")} onKeyDown={handleStepKeyDown}/>
            {errors.nome && (<FieldError aria-invalid aria-describedby="nome">{errors.nome.message}</FieldError>)}
          </div>
        )}

        {step >= 1 && (
          <div>
            <InputAuth type="email" id="email" labelValue="Email" {...register("email")} onKeyDown={handleStepKeyDown}/>
            {errors.email && (<FieldError>{errors.email.message}</FieldError>)}
          </div>
        )}

        {step >= 2 && (
          <div>
            <InputAuth type="password" id="senha" labelValue="Senha" {...register("senha")} onKeyDown={handleStepKeyDown}/>
            {errors.senha && (<FieldError>{errors.senha.message}</FieldError>)}
          </div>
        )}

        {step >= 3 && (
          <div>
            <InputAuth type="password" id="confirmarSenha" labelValue="Confirme sua senha" {...register("confirmarSenha")}/>
            {errors.confirmarSenha && (<FieldError>{errors.confirmarSenha.message}</FieldError>)}
          </div>
        )}

        {step < fields.length - 1 ? (
          <Button
            type="button"
            variant="outline"
            onClick={handleNextStep}
          >
            Próximo
          </Button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Cadastrando..." : "Cadastrar-se"}
          </Button>
        )}
      </div>
    </form>
  );
}