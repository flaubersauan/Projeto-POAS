"use client";

import { logout } from "@/actions/auth";
import { deleteAvaliacao, patchAvaliacao } from "@/actions/avaliacao";
import FormAvaliacao from "@/components/features/conteudo/FormAvaliacao";
import Button from "@/components/ui/Button";
import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import { alert } from "@/lib/alert";
import type { AvaliacaoConteudoBase } from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { AvaliacaoFormData } from "@/lib/schemas/avaliacao";
import { formatActionError } from "@/lib/utils";
import { formatarDataConteudo } from "@/lib/conteudo-detalhe";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HiUser } from "react-icons/hi2";
import type { Usuario } from "@/lib/types/usuario";

interface MinhaAvaliacaoProps {
  tipo: TipoConteudo;
  id: number;
  usuario: Usuario;
  avaliacao: AvaliacaoConteudoBase;
}

export default function MinhaAvaliacao({
  tipo,
  id,
  usuario,
  avaliacao,
}: MinhaAvaliacaoProps) {
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const router = useRouter();
  const [, iniciarTransicao] = useTransition();

  function atualizarPagina() {
    iniciarTransicao(() => router.refresh());
  }

  async function enviar(dados: AvaliacaoFormData) {
    setEnviando(true);
    try {
      const resultado = await patchAvaliacao(tipo, id, {
        estrelas: dados.estrelas,
        comentario: dados.comentario?.trim() || null,
      });
      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }
      if (resultado.status === 404) {
        atualizarPagina();
        setEditando(false);
        return;
      }
      if (!resultado.success) {
        await alert.fire({
          icon: "error",
          title: "Erro ao atualizar avaliação",
          text: formatActionError(resultado.error),
        });
        return;
      }
      setAnuncio("Avaliação atualizada");
      setEditando(false);
      atualizarPagina();
    } catch {
      await alert.fire({
        icon: "error",
        title: "Erro ao atualizar avaliação",
        text: "Não foi possível atualizar a avaliação. Tente novamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  async function excluir() {
    const confirmacao = await alert.fire({
      icon: "warning",
      title: "Excluir avaliação?",
      text: "Esta ação não pode ser desfeita.",
      showCancelButton: true,
      confirmButtonText: "Excluir",
      cancelButtonText: "Cancelar",
    });
    if (!confirmacao.isConfirmed) return;

    setEnviando(true);
    try {
      const resultado = await deleteAvaliacao(tipo, id);
      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }
      if (resultado.status === 404 || resultado.success) {
        setAnuncio("Avaliação removida");
        atualizarPagina();
        return;
      }
      await alert.fire({
        icon: "error",
        title: "Erro ao remover avaliação",
        text: formatActionError(resultado.error),
      });
    } catch {
      await alert.fire({
        icon: "error",
        title: "Erro ao remover avaliação",
        text: "Não foi possível remover a avaliação. Tente novamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <article className="rounded-xl border border-primary bg-background p-4">
      <p className="mb-3 text-sm font-semibold text-primary">Sua avaliação</p>
      {editando ? (
        <FormAvaliacao
          valoresIniciais={{
            estrelas: avaliacao.estrelas,
            comentario: avaliacao.comentario ?? "",
          }}
          onSubmit={enviar}
          onCancelar={() => setEditando(false)}
          enviando={enviando}
          variante="inline"
        />
      ) : (
        <>
          <div className="flex items-start gap-3">
            <Link
              href={`/usuarios/${usuario.id}`}
              aria-label={`Ver perfil de ${usuario.nome}`}
              className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground-muted focus-visible:outline-2 focus-visible:outline-primary"
            >
              {usuario.foto_perfil_url ? (
                <Image
                  src={usuario.foto_perfil_url}
                  alt=""
                  fill
                  sizes="40px"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <HiUser aria-hidden="true" className="size-6" />
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/usuarios/${usuario.id}`}
                  className="font-medium hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {usuario.nome}
                </Link>
                <time className="text-xs text-foreground-muted" dateTime={avaliacao.data_criacao}>
                  {formatarDataConteudo(avaliacao.data_criacao)}
                  {avaliacao.data_atualizacao ? " (editada)" : ""}
                </time>
              </div>
              <EstrelasAvaliacao
                valor={avaliacao.estrelas}
                className="mt-1"
                tamanho="size-4"
              />
              {avaliacao.comentario?.trim() && (
                <p className="mt-2 whitespace-pre-line text-sm text-foreground-muted">
                  {avaliacao.comentario}
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={enviando}
              onClick={() => setEditando(true)}
            >
              Editar
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={enviando}
              onClick={excluir}
            >
              Excluir
            </Button>
          </div>
        </>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {anuncio}
      </span>
    </article>
  );
}
