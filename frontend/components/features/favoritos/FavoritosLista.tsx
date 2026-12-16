"use client";

import { logout } from "@/actions/auth";
import { deleteFavorito } from "@/actions/favorito";
import { getFavoritosUsuario } from "@/actions/usuario";
import BotaoRemoverFavorito from "@/components/features/favoritos/BotaoRemoverFavorito";
import CardConteudo from "@/components/ui/CardConteudo";
import FiltroConteudo from "@/components/ui/filtros/FiltroConteudo";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import Button from "@/components/ui/Button";
import { alert } from "@/lib/alert";
import type { FavoritoUsuario } from "@/lib/types/favoritos";
import type { CursorPagination } from "@/lib/types/pagination";
import { TipoConteudo } from "@/lib/types/conteudo";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { formatActionError } from "@/lib/utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";

interface FavoritosListaProps {
  favoritos: FavoritoUsuario[];
  paginacao: CursorPagination | null;
  tipo?: TipoConteudo;
  ordenacao: OrdenacaoPorData;
  erroInicial?: string;
}

export default function FavoritosLista({
  favoritos,
  paginacao,
  tipo,
  ordenacao,
  erroInicial,
}: FavoritosListaProps) {
  const [itens, setItens] = useState(favoritos);
  const [paginaAtual, setPaginaAtual] = useState(paginacao);
  const [erroProximaPagina, setErroProximaPagina] = useState<string>();
  const [carregando, setCarregando] = useState(false);
  const [removendoFavorito, setRemovendoFavorito] = useState(false);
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
      const resultado = await getFavoritosUsuario({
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
        setErroProximaPagina("Não foi possível carregar mais favoritos.");
        return;
      }

      const pagina = resultado.data;
      setItens((atuais) => {
        const idsExistentes = new Set(atuais.map((favorito) => favorito.id));
        return [
          ...atuais,
          ...pagina.data.filter((favorito) => !idsExistentes.has(favorito.id)),
        ];
      });
      setPaginaAtual(pagina.pagination);
    } catch {
      setErroProximaPagina("Não foi possível carregar mais favoritos. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  async function removerFavorito(favorito: FavoritoUsuario) {
    if (remocaoEmAndamento.current) return;

    const confirmacao = await alert.fire({
      icon: "warning",
      title: "Remover favorito?",
      text: favorito.conteudo.titulo,
      showCancelButton: true,
      confirmButtonText: "Remover",
      cancelButtonText: "Cancelar",
    });
    if (!confirmacao.isConfirmed) return;

    const indiceOriginal = itens.findIndex((item) => item.id === favorito.id);
    if (indiceOriginal < 0) return;

    remocaoEmAndamento.current = true;
    setRemovendoFavorito(true);
    setItens((atuais) => atuais.filter((item) => item.id !== favorito.id));

    const restaurarFavorito = () => {
      setItens((atuais) => {
        if (atuais.some((item) => item.id === favorito.id)) return atuais;
        const indice = Math.min(indiceOriginal, atuais.length);
        return [
          ...atuais.slice(0, indice),
          favorito,
          ...atuais.slice(indice),
        ];
      });
    };

    try {
      const resultado = await deleteFavorito(favorito.conteudo.tipo, favorito.conteudo.id);

      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }

      if (!resultado.success && resultado.status !== 404) {
        restaurarFavorito();
        await alert.fire({
          icon: "error",
          title: "Erro ao remover favorito",
          text: formatActionError(resultado.error),
        });
        return;
      }

      if (itens.length === 1 && paginaAtual?.has_more) {
        await carregarMais();
      }
    } catch {
      restaurarFavorito();
      await alert.fire({
        icon: "error",
        title: "Erro ao remover favorito",
        text: formatActionError("Não foi possível remover o favorito. Tente novamente."),
      });
    } finally {
      remocaoEmAndamento.current = false;
      setRemovendoFavorito(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <FiltroConteudo
          ariaLabel="Filtrar favoritos por tipo de conteúdo"
          value={tipo ?? ""}
          onChange={(event) => atualizarFiltro("tipo", event.target.value)}
        />
        <FiltroOrdemRecentes
          ariaLabel="Ordenar favoritos"
          value={ordenacao}
          onChange={(event) => atualizarFiltro("ordenacao", event.target.value)}
        />
      </div>

      <div aria-busy={navegando}>
        <p className="sr-only" role="status" aria-live="polite">
          {carregando ? "Carregando mais favoritos..." : ""}
        </p>

        {erroInicial ? (
          <p className="py-10 text-center text-red-500" role="alert">{erroInicial}</p>
        ) : itens.length === 0 ? (
          <>
            <p className="py-10 text-center text-foreground-muted" role="status">
              {carregando
                ? "Carregando mais favoritos..."
                : paginaAtual?.has_more
                  ? "Nenhum favorito nesta página."
                  : tipo
                    ? "Nenhum favorito encontrado para este filtro."
                    : "Você ainda não adicionou favoritos."}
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
              {itens.map((favorito) => (
                <CardConteudo
                  key={favorito.id}
                  conteudo={favorito.conteudo}
                  tipo={favorito.conteudo.tipo}
                  acao={
                    <BotaoRemoverFavorito
                      titulo={favorito.conteudo.titulo}
                      onRemover={() => removerFavorito(favorito)}
                      disabled={removendoFavorito || carregando}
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