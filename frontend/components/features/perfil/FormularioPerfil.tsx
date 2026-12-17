"use client";

import { deleteUsuario, patchFotoPerfil, patchUsuario } from "@/actions/usuario";
import { logout } from "@/actions/auth";
import FieldError from "@/components/features/auth/FieldError";
import InputAuth from "@/components/features/auth/InputAuth";
import Button from "@/components/ui/Button";
import type { PerfilFormData } from "@/lib/schemas/usuario";
import { criarPerfilSchema } from "@/lib/schemas/usuario";
import type { GeneroPerfil, Usuario } from "@/lib/types/usuario";
import { formatActionError } from "@/lib/utils";
import { alert } from "@/lib/alert";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { HiUser } from "react-icons/hi2";

const TAMANHO_MAXIMO_FOTO = 4 * 1024 * 1024;

interface FormularioPerfilProps {
  usuario: Usuario;
  generos: GeneroPerfil[];
}

export default function FormularioPerfil({
  usuario,
  generos,
}: FormularioPerfilProps) {
  const router = useRouter();
  const [foto, setFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState(usuario.foto_perfil_url);
  const [erroGeral, setErroGeral] = useState<string>();
  const [mensagem, setMensagem] = useState<string>();
  const [excluindo, setExcluindo] = useState(false);
  const schema = useMemo(
    () =>
      criarPerfilSchema(
        generos.map((genero) => genero.id),
        usuario.email,
      ),
    [generos, usuario.email],
  );
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PerfilFormData>({
    mode: "onBlur",
    reValidateMode: "onBlur",
    resolver: zodResolver(schema),
    defaultValues: {
      nome: usuario.nome,
      email: usuario.email,
      senha_atual: "",
      senha: "",
      sobre_mim: usuario.sobre_mim ?? "",
      generos_favoritos: usuario.generos_favoritos.map((genero) => genero.id),
    },
  });
  const generosSelecionados =
    useWatch({ control, name: "generos_favoritos" }) ?? [];

  useEffect(
    () => () => {
      if (previewFoto?.startsWith("blob:")) URL.revokeObjectURL(previewFoto);
    },
    [previewFoto],
  );

  function selecionarFoto(arquivo: File | null) {
    setPreviewFoto(arquivo ? URL.createObjectURL(arquivo) : usuario.foto_perfil_url);
    setFoto(arquivo);
  }

  function selecionarGenero(id: string, selecionado: boolean) {
    const idsAtuais = getValues("generos_favoritos");
    const idsNovos = selecionado
      ? [...idsAtuais, id]
      : idsAtuais.filter((generoId) => generoId !== id);

    if (idsNovos.length > 10) {
      setError("generos_favoritos", {
        type: "max",
        message: "Selecione no máximo 10 gêneros",
      });
      return;
    }

    clearErrors("generos_favoritos");
    setValue("generos_favoritos", idsNovos, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  async function onSubmit(dados: PerfilFormData) {
    setErroGeral(undefined);
    setMensagem(undefined);

    const alterouCredenciais =
      dados.email !== usuario.email || dados.senha.length > 0;
    let fotoAtualizada = false;
    let erroFoto: string | undefined;

    if (foto) {
      const formData = new FormData();
      formData.append("foto_perfil", foto, foto.name);
      try {
        const resultadoFoto = await patchFotoPerfil(formData);
        if (resultadoFoto.status === 401) {
          await logout();
          router.replace("/login");
          return;
        }
        if (resultadoFoto.success) {
          fotoAtualizada = true;
          setFoto(null);
          setPreviewFoto(
            resultadoFoto.data?.foto_perfil_url ?? usuario.foto_perfil_url,
          );
        } else {
          erroFoto =
            resultadoFoto.status === 415
              ? "Formato de imagem não suportado. Use JPEG, PNG ou WebP."
              : formatActionError(resultadoFoto.error);
        }
      } catch {
        erroFoto = "Não foi possível enviar a foto. Tente novamente.";
      }
    }

    try {
      const payload = {
        nome: dados.nome,
        sobre_mim: dados.sobre_mim.trim() || null,
        generos_favoritos: dados.generos_favoritos,
        ...(dados.email !== usuario.email ? { email: dados.email } : {}),
        ...(dados.senha ? { senha: dados.senha } : {}),
        ...(alterouCredenciais ? { senha_atual: dados.senha_atual } : {}),
      };
      const resultado = await patchUsuario(payload);

      if (resultado.status === 401) {
        await logout();
        router.replace("/login");
        return;
      }
      if (!resultado.success) {
        const erro =
          resultado.status === 409
            ? "Este e-mail já está cadastrado."
            : formatActionError(resultado.error);
        setErroGeral(
          fotoAtualizada
            ? `A foto foi atualizada, mas os outros dados não foram salvos: ${erro}`
            : erro,
        );
        if (fotoAtualizada) router.refresh();
        return;
      }

      router.refresh();
      if (alterouCredenciais) {
        await alert.fire({
          icon: "success",
          title: "Perfil atualizado",
          text: "Entre novamente com suas novas credenciais.",
        });
        await logout();
        router.replace("/login");
        router.refresh();
        return;
      }

      if (erroFoto) {
        setErroGeral(`Os dados foram salvos, mas a foto não foi atualizada: ${erroFoto}`);
      } else {
        setMensagem("Perfil atualizado.");
      }
    } catch {
      setErroGeral(
        fotoAtualizada
          ? "A foto foi atualizada, mas não foi possível salvar os outros dados."
          : "Não foi possível salvar o perfil. Tente novamente.",
      );
      if (fotoAtualizada) router.refresh();
    }
  }

  async function excluirConta() {
    const confirmacao = await alert.fire({
      icon: "warning",
      title: "Excluir sua conta?",
      text: "Esta ação não pode ser desfeita. Suas listas e avaliações também serão removidas.",
      showCancelButton: true,
      confirmButtonText: "Excluir conta",
      cancelButtonText: "Cancelar",
    });
    if (!confirmacao.isConfirmed) return;

    setExcluindo(true);
    setErroGeral(undefined);
    try {
      const resultado = await deleteUsuario();
      if (resultado.status === 401) {
        await logout();
        router.replace("/login");
        return;
      }
      if (!resultado.success) {
        setErroGeral(formatActionError(resultado.error));
        return;
      }

      await alert.fire({
        icon: "success",
        title: "Conta excluída",
        text: "Sua conta foi removida.",
      });
      router.replace("/login");
      router.refresh();
    } catch {
      setErroGeral("Não foi possível excluir a conta. Tente novamente.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-7 rounded-2xl border border-surface-border bg-surface p-6"
      >
        <section>
          <h2 className="mb-4 text-lg font-semibold">Foto de perfil</h2>
          <div className="flex flex-wrap items-center gap-5">
            <div className="relative size-24 overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground-muted">
              {previewFoto ? (
                <Image
                  src={previewFoto}
                  alt="Prévia da foto de perfil"
                  fill
                  sizes="96px"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <HiUser aria-hidden="true" className="absolute inset-0 m-auto size-12" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="foto-perfil" className="text-sm font-medium">
                Escolher imagem
              </label>
              <input
                id="foto-perfil"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  const arquivo = event.target.files?.[0] ?? null;
                  if (arquivo && arquivo.size > TAMANHO_MAXIMO_FOTO) {
                    setErroGeral("A foto deve ter no máximo 4 MB.");
                    event.target.value = "";
                    return;
                  }
                  setErroGeral(undefined);
                  selecionarFoto(arquivo);
                }}
                className="max-w-full text-sm text-foreground-muted file:mr-3 file:rounded-md file:border-0 file:bg-neutral file:px-3 file:py-2 file:text-neutral-foreground"
              />
              <p className="text-xs text-foreground-muted">
                JPEG, PNG ou WebP; até 4 MB.
              </p>
            </div>
          </div>
        </section>

        <div>
          <label htmlFor="nome" className="mb-1 block text-sm font-medium">
            Nome
          </label>
          <input
            id="nome"
            autoComplete="name"
            {...register("nome")}
            aria-invalid={Boolean(errors.nome)}
            aria-describedby={errors.nome ? "erro-nome" : undefined}
            className="w-full rounded-md border border-input-border bg-background px-3 py-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          {errors.nome?.message && (
            <FieldError id="erro-nome">{errors.nome.message}</FieldError>
          )}
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "erro-email" : undefined}
            className="w-full rounded-md border border-input-border bg-background px-3 py-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          {errors.email?.message && (
            <FieldError id="erro-email">{errors.email.message}</FieldError>
          )}
        </div>

        <div>
          <InputAuth
            id="senha-atual"
            labelValue="Senha atual (necessária para alterar e-mail ou senha)"
            labelClassName="mb-1 text-sm font-medium"
            type="password"
            autoComplete="current-password"
            className="w-full rounded-md border border-input-border bg-background px-3 py-2"
            {...register("senha_atual")}
          />
          {errors.senha_atual?.message && (
            <FieldError>{errors.senha_atual.message}</FieldError>
          )}
        </div>

        <div>
          <InputAuth
            id="senha"
            labelValue="Nova senha (opcional)"
            labelClassName="mb-1 text-sm font-medium"
            type="password"
            autoComplete="new-password"
            className="w-full rounded-md border border-input-border bg-background px-3 py-2"
            {...register("senha")}
          />
          {errors.senha?.message && (
            <FieldError>{errors.senha.message}</FieldError>
          )}
        </div>

        <div>
          <label htmlFor="sobre-mim" className="mb-1 block text-sm font-medium">
            Sobre mim
          </label>
          <textarea
            id="sobre-mim"
            rows={4}
            maxLength={500}
            {...register("sobre_mim")}
            aria-invalid={Boolean(errors.sobre_mim)}
            aria-describedby={errors.sobre_mim ? "erro-sobre-mim" : "dica-sobre-mim"}
            className="w-full resize-y rounded-md border border-input-border bg-background px-3 py-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <p id="dica-sobre-mim" className="mt-1 text-xs text-foreground-muted">
            Até 500 caracteres.
          </p>
          {errors.sobre_mim?.message && (
            <FieldError id="erro-sobre-mim">{errors.sobre_mim.message}</FieldError>
          )}
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Gêneros favoritos (até 10)</legend>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {generos.map((genero) => {
              const checked = generosSelecionados.includes(genero.id);
              return (
                <label key={genero.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && generosSelecionados.length >= 10}
                    onChange={(event) =>
                      selecionarGenero(genero.id, event.target.checked)
                    }
                    className="size-4 accent-primary"
                  />
                  {genero.nome}
                </label>
              );
            })}
          </div>
          {errors.generos_favoritos?.message && (
            <FieldError>{errors.generos_favoritos.message}</FieldError>
          )}
          <p className="mt-2 text-xs text-foreground-muted">
            Selecionados: {generosSelecionados.length}/10
          </p>
        </fieldset>

        {erroGeral && (
          <p className="text-sm text-red-500" role="alert">
            {erroGeral}
          </p>
        )}
        {mensagem && (
          <p className="text-sm text-green-600" role="status">
            {mensagem}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting || excluindo}>
            {isSubmitting ? "Salvando..." : "Salvar alterações"}
          </Button>
          <Link
            href="/perfil"
            className="inline-flex h-10 items-center rounded-lg bg-neutral px-6 text-neutral-foreground hover:bg-neutral-hover"
          >
            Cancelar
          </Link>
        </div>
      </form>

      <section className="rounded-2xl border border-red-500/40 bg-surface p-6">
        <h2 className="text-lg font-semibold text-red-500">Excluir conta</h2>
        <p className="my-3 text-sm text-foreground-muted">
          A exclusão remove seu perfil, listas e avaliações permanentemente.
        </p>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting || excluindo}
          onClick={excluirConta}
        >
          {excluindo ? "Excluindo..." : "Excluir minha conta"}
        </Button>
      </section>
    </div>
  );
}
