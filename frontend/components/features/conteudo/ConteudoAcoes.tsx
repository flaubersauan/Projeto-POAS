"use client";

import { logout } from "@/actions/auth";
import { deleteAssistido, postAssistido } from "@/actions/assistido";
import { deleteFavorito, postFavorito } from "@/actions/favorito";
import Button from "@/components/ui/Button";
import { alert } from "@/lib/alert";
import type { TipoConteudo } from "@/lib/types/conteudo";
import { formatActionError } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HiEye, HiHeart, HiOutlineEye, HiOutlineHeart } from "react-icons/hi2";

interface ConteudoAcoesProps {
  tipo: TipoConteudo;
  id: number;
  favoritoInicial: boolean;
  assistidoInicial: boolean;
  autenticado: boolean;
}

export function ConteudoAcoes({
  tipo,
  id,
  favoritoInicial,
  assistidoInicial,
  autenticado,
}: ConteudoAcoesProps) {
  const [favorito, setFavorito] = useState(favoritoInicial);
  const [assistido, setAssistido] = useState(assistidoInicial);
  const [favoritoPendente, setFavoritoPendente] = useState(false);
  const [assistidoPendente, setAssistidoPendente] = useState(false);
  const router = useRouter();

  async function solicitarLogin() {
    const resultado = await alert.fire({
      icon: "info",
      title: "Entre na sua conta",
      text: "Faça login para salvar este conteúdo.",
      showCancelButton: true,
      confirmButtonText: "Ir para o login",
      cancelButtonText: "Agora não",
    });
    if (resultado.isConfirmed) router.push("/login");
  }

  async function atualizarEstado(
    estadoAtual: boolean,
    setEstado: (valor: boolean) => void,
    setPendente: (valor: boolean) => void,
    rotulo: string,
    acao: (adicionar: boolean) => Promise<
      Awaited<ReturnType<typeof postFavorito>>
    >,
  ) {
    if (estadoAtual === false && !autenticado) {
      await solicitarLogin();
      return;
    }

    const proximoEstado = !estadoAtual;
    setEstado(proximoEstado);
    setPendente(true);
    try {
      const resultado = await acao(proximoEstado);
      if (resultado.status === 401) {
        setEstado(estadoAtual);
        await logout();
        router.push("/login");
        return;
      }

      if (
        (proximoEstado && resultado.status === 409) ||
        (!proximoEstado && resultado.status === 404)
      ) {
        return;
      }

      if (!resultado.success) {
        setEstado(estadoAtual);
        await alert.fire({
          icon: "error",
          title: `Erro ao atualizar ${rotulo}`,
          text: formatActionError(resultado.error),
        });
      }
    } catch {
      setEstado(estadoAtual);
      await alert.fire({
        icon: "error",
        title: `Erro ao atualizar ${rotulo}`,
        text: `Não foi possível atualizar ${rotulo}. Tente novamente.`,
      });
    } finally {
      setPendente(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={favorito ? "primary" : "secondary"}
        aria-pressed={favorito}
        disabled={favoritoPendente}
        onClick={() =>
          atualizarEstado(
            favorito,
            setFavorito,
            setFavoritoPendente,
            "favorito",
            (adicionar) =>
              adicionar ? postFavorito(tipo, id) : deleteFavorito(tipo, id),
          )
        }
        className="inline-flex items-center gap-2"
      >
        {favorito ? (
          <HiHeart aria-hidden="true" className="size-4" />
        ) : (
          <HiOutlineHeart aria-hidden="true" className="size-4" />
        )}
        {favorito ? "Favoritado" : "Favoritar"}
      </Button>
      <Button
        type="button"
        variant={assistido ? "primary" : "secondary"}
        aria-pressed={assistido}
        disabled={assistidoPendente}
        onClick={() =>
          atualizarEstado(
            assistido,
            setAssistido,
            setAssistidoPendente,
            "lista de assistidos",
            (adicionar) =>
              adicionar ? postAssistido(tipo, id) : deleteAssistido(tipo, id),
          )
        }
        className="inline-flex items-center gap-2"
      >
        {assistido ? (
          <HiEye aria-hidden="true" className="size-4" />
        ) : (
          <HiOutlineEye aria-hidden="true" className="size-4" />
        )}
        {assistido ? "Assistido" : "Marcar como assistido"}
      </Button>
    </>
  );
}
