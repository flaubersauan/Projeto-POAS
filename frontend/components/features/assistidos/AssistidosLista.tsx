"use client";

import { logout } from "@/actions/auth";
import { deleteAssistido } from "@/actions/assistido";
import { getAssistidosUsuario } from "@/actions/usuario";
import BotaoRemoverAssistido from "@/components/features/assistidos/BotaoRemoverAssistido";
import CardConteudo from "@/components/ui/CardConteudo";
import Button from "@/components/ui/Button";
import FiltroConteudo from "@/components/ui/filtros/FiltroConteudo";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import type { AssistidoUsuario } from "@/lib/types/assistidos";
import type { CursorPagination } from "@/lib/types/pagination";
import { TipoConteudo } from "@/lib/types/conteudo";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { alert } from "@/lib/alert";
import { formatActionError } from "@/lib/utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";

interface AssistidosListaProps {
  assistidos: AssistidoUsuario[];
  paginacao: CursorPagination | null;
  tipo?: TipoConteudo;
  ordenacao: OrdenacaoPorData;
  erroInicial?: string;
}

export default function AssistidosLista({
  assistidos,
  paginacao,
  tipo,
  ordenacao,
  erroInicial,
}: AssistidosListaProps) {
  const [itens, setItens] = useState(assistidos);
  const [paginaAtual, setPaginaAtual] = useState(paginacao);
  const [erroProximaPagina, setErroProximaPagina] = useState<string>();
  const [carregando, setCarregando] = useState(false);
  const [removendoAssistido, setRemovendoAssistido] = useState(false);
  const remocaoEmAndamento = useRef(false);
  const [navegando, iniciarNavegacao] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function atualizarFiltro(chave: "tipo" | "ordenacao", valor: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (valor) {
      params.set(chave, valor);
    } else {
      params.delete(chave);
    }
    const query = params.toString();
    iniciarNavegacao(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }),
    );
  }

  async function carregarMais() {
    if (carregando || !paginaAtual?.has_more || paginaAtual.cursor === null) return;

    setCarregando(true);
    setErroProximaPagina(undefined);
    try {
      const resultado = await getAssistidosUsuario({
        cursor: paginaAtual.cursor,
        tipo,
        ordenacao,
      });

      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }

      if (!resultado.success) {
        setErroProximaPagina(formatActionError(resultado.error));
        return;
      }

      if (!resultado.data) {
        setErroProximaPagina("Não foi possível carregar mais conteúdos assistidos.");
        return;
      }

      const pagina = resultado.data;
      setItens((atuais) => {
        const idsExistentes = new Set(atuais.map((assistido) => assistido.id));
        return [
          ...atuais,
          ...pagina.data.filter((assistido) => !idsExistentes.has(assistido.id)),
        ];
      });
      setPaginaAtual(pagina.pagination);
    } catch {
      setErroProximaPagina("Não foi possível carregar mais conteúdos assistidos. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  async function removerAssistido(assistido: AssistidoUsuario) {
    if (remocaoEmAndamento.current) return;

    const confirmacao = await alert.fire({
      icon: "warning",
      title: "Remover dos assistidos?",
      text: assistido.conteudo.titulo,
      showCancelButton: true,
      confirmButtonText: "Remover",
      cancelButtonText: "Cancelar",
    });
    if (!confirmacao.isConfirmed) return;

    const indiceOriginal = itens.findIndex((item) => item.id === assistido.id);
    if (indiceOriginal < 0) return;

    remocaoEmAndamento.current = true;
    setRemovendoAssistido(true);
    setItens((atuais) => atuais.filter((item) => item.id !== assistido.id));

    const restaurarAssistido = () => {
      setItens((atuais) => {
        if (atuais.some((item) => item.id === assistido.id)) return atuais;
        const indice = Math.min(indiceOriginal, atuais.length);
        return [
          ...atuais.slice(0, indice),
          assistido,
          ...atuais.slice(indice),
        ];
      });
    };

    try {
      const resultado = await deleteAssistido(assistido.conteudo.tipo, assistido.conteudo.id);

      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }

      if (!resultado.success && resultado.status !== 404) {
        restaurarAssistido();
        await alert.fire({
          icon: "error",
          title: "Erro ao remover dos assistidos",
          text: formatActionError(resultado.error),
        });
        return;
      }

      if (itens.length === 1 && paginaAtual?.has_more) {
        await carregarMais();
      }
    } catch {
      restaurarAssistido();
      await alert.fire({
        icon: "error",
        title: "Erro ao remover dos assistidos",
        text: formatActionError("Não foi possível remover o conteúdo. Tente novamente."),
      });
    } finally {
      remocaoEmAndamento.current = false;
      setRemovendoAssistido(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <FiltroConteudo
          ariaLabel="Filtrar conteúdos assistidos por tipo"
          value={tipo ?? ""}
          onChange={(event) => atualizarFiltro("tipo", event.target.value)}
        />
        <FiltroOrdemRecentes
          ariaLabel="Ordenar conteúdos assistidos"
          value={ordenacao}
          onChange={(event) => atualizarFiltro("ordenacao", event.target.value)}
        />
      </div>

      <div aria-busy={navegando}>
        <p className="sr-only" role="status" aria-live="polite">
          {carregando ? "Carregando mais conteúdos assistidos..." : ""}
        </p>

        {erroInicial ? (
          <p className="py-10 text-center text-red-500" role="alert">{erroInicial}</p>
        ) : itens.length === 0 ? (
          <>
            <p className="py-10 text-center text-foreground-muted" role="status">
              {carregando
                ? "Carregando mais conteúdos assistidos..."
                : paginaAtual?.has_more
                  ? "Nenhum conteúdo assistido nesta página."
                  : tipo
                    ? "Nenhum conteúdo assistido encontrado para este filtro."
                    : "Você ainda não adicionou conteúdos à lista de assistidos."}
            </p>
            {erroProximaPagina && (
              <p className="mt-5 text-center text-red-500" role="alert">
                {erroProximaPagina}
              </p>
            )}
            {paginaAtual?.has_more && paginaAtual.cursor !== null && (
              <div className="mt-8 flex justify-center">
                <Button
                  type="button"
                  variant="primary"
                  disabled={carregando}
                  onClick={carregarMais}
                >
                  {carregando ? "Carregando..." : erroProximaPagina ? "Tentar novamente" : "Carregar mais"}
                </Button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 justify-items-center gap-5 pt-6 ${navegando ? "pointer-events-none opacity-60" : ""}`}>
              {itens.map((assistido) => (
                <CardConteudo
                  key={assistido.id}
                  conteudo={assistido.conteudo}
                  tipo={assistido.conteudo.tipo}
                  acao={
                    <BotaoRemoverAssistido
                      titulo={assistido.conteudo.titulo}
                      onRemover={() => removerAssistido(assistido)}
                      disabled={removendoAssistido || carregando}
                    />
                  }
                />
              ))}
            </div>

            {erroProximaPagina && (
              <p className="mt-5 text-center text-red-500" role="alert">
                {erroProximaPagina}
              </p>
            )}

            {paginaAtual?.has_more && paginaAtual.cursor !== null && (
              <div className="mt-8 flex justify-center">
                <Button
                  type="button"
                  variant="primary"
                  disabled={carregando}
                  onClick={carregarMais}
                >
                  {carregando ? "Carregando..." : erroProximaPagina ? "Tentar novamente" : "Carregar mais"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
