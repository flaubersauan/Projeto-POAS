"use client";

import { logout } from "@/actions/auth";
import { patchAvaliacao, postAvaliacao } from "@/actions/avaliacao";
import ModalAvaliacao from "@/components/features/conteudo/ModalAvaliacao";
import Button from "@/components/ui/Button";
import { alert } from "@/lib/alert";
import type { AvaliacaoConteudoBase } from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { AvaliacaoFormData } from "@/lib/schemas/avaliacao";
import { formatActionError } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { HiOutlineStar, HiStar } from "react-icons/hi2";

interface BotaoAvaliarProps {
  tipo: TipoConteudo;
  id: number;
  titulo: string;
  autenticado: boolean;
  avaliacao: AvaliacaoConteudoBase | null;
}

export default function BotaoAvaliar({
  tipo,
  id,
  titulo,
  autenticado,
  avaliacao,
}: BotaoAvaliarProps) {
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const botaoRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const [, iniciarTransicao] = useTransition();

  async function solicitarLogin() {
    const confirmacao = await alert.fire({
      icon: "info",
      title: "Entre na sua conta",
      text: "Faça login para avaliar este conteúdo.",
      showCancelButton: true,
      confirmButtonText: "Ir para o login",
      cancelButtonText: "Agora não",
    });
    if (confirmacao.isConfirmed) router.push("/login");
  }

  function atualizarPagina() {
    iniciarTransicao(() => router.refresh());
  }

  async function enviar(dados: AvaliacaoFormData) {
    setEnviando(true);
    try {
      const acao = avaliacao
        ? patchAvaliacao(tipo, id, {
            estrelas: dados.estrelas,
            comentario: dados.comentario?.trim() || null,
          })
        : postAvaliacao(tipo, id, {
            estrelas: dados.estrelas,
            comentario: dados.comentario?.trim() || null,
          });
      const resultado = await acao;

      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }
      if (resultado.status === 409) {
        atualizarPagina();
        await alert.fire({
          icon: "info",
          title: "Avaliação já existente",
          text: "Você já avaliou este conteúdo.",
        });
        setAberto(false);
        return;
      }
      if (resultado.status === 404) {
        atualizarPagina();
        setAberto(false);
        return;
      }
      if (!resultado.success) {
        await alert.fire({
          icon: "error",
          title: "Erro ao salvar avaliação",
          text: formatActionError(resultado.error),
        });
        return;
      }

      setAnuncio(avaliacao ? "Avaliação atualizada" : "Avaliação enviada");
      setAberto(false);
      atualizarPagina();
    } catch {
      await alert.fire({
        icon: "error",
        title: "Erro ao salvar avaliação",
        text: "Não foi possível salvar a avaliação. Tente novamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Button
        ref={botaoRef}
        type="button"
        variant="primary"
        onClick={() => {
          if (!autenticado) void solicitarLogin();
          else setAberto(true);
        }}
        className="inline-flex items-center gap-2"
      >
        {avaliacao ? (
          <HiStar aria-hidden="true" className="size-4" />
        ) : (
          <HiOutlineStar aria-hidden="true" className="size-4" />
        )}
        {avaliacao ? "Editar avaliação" : "Avaliar"}
      </Button>
      <ModalAvaliacao
        aberto={aberto}
        titulo={titulo}
        avaliacao={avaliacao}
        onFechar={() => setAberto(false)}
        onSubmit={enviar}
        enviando={enviando}
        botaoOrigemRef={botaoRef}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {anuncio}
      </span>
    </>
  );
}
