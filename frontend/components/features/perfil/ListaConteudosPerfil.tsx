"use client";

import {
  getAssistidosUsuarioPublico,
  getFavoritosUsuarioPublico,
} from "@/actions/usuario";
import Button from "@/components/ui/Button";
import CardConteudo from "@/components/ui/CardConteudo";
import FiltroConteudo from "@/components/ui/filtros/FiltroConteudo";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import type { AssistidoUsuario } from "@/lib/types/assistidos";
import type { FavoritoUsuario } from "@/lib/types/favoritos";
import type { CursorPagination } from "@/lib/types/pagination";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { TipoConteudo } from "@/lib/types/conteudo";
import { formatActionError } from "@/lib/utils";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

type ItemListaPerfil = FavoritoUsuario | AssistidoUsuario;
type ListaPerfil = "favoritos" | "assistidos";

interface ListaConteudosPerfilProps {
  usuarioId: number;
  lista: ListaPerfil;
}

export default function ListaConteudosPerfil({
  usuarioId,
  lista,
}: ListaConteudosPerfilProps) {
  const [itens, setItens] = useState<ItemListaPerfil[]>([]);
  const [paginacao, setPaginacao] = useState<CursorPagination | null>(null);
  const [tipo, setTipo] = useState<TipoConteudo | "">("");
  const [ordenacao, setOrdenacao] = useState(OrdenacaoPorData.RECENTES);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string>();
  const requisicaoAtual = useRef(0);

  const carregar = useCallback(
    async (cursor: number, anexar: boolean) => {
      const idRequisicao = ++requisicaoAtual.current;
      setCarregando(true);
      setErro(undefined);

      try {
        const params = {
          cursor,
          tipo: tipo || undefined,
          ordenacao,
        };
        const resultado =
          lista === "favoritos"
            ? await getFavoritosUsuarioPublico(usuarioId, params)
            : await getAssistidosUsuarioPublico(usuarioId, params);

        if (idRequisicao !== requisicaoAtual.current) return;
        if (!resultado.success) {
          setErro(formatActionError(resultado.error));
          return;
        }
        if (!resultado.data) {
          setErro("Não foi possível carregar esta lista.");
          return;
        }

        const novaPagina = resultado.data;
        setItens((atuais) => {
          if (!anexar) return novaPagina.data;
          const idsExistentes = new Set(atuais.map((item) => item.id));
          return [
            ...atuais,
            ...novaPagina.data.filter((item) => !idsExistentes.has(item.id)),
          ];
        });
        setPaginacao(novaPagina.pagination);
      } catch {
        if (idRequisicao === requisicaoAtual.current) {
          setErro("Não foi possível carregar esta lista. Tente novamente.");
        }
      } finally {
        if (idRequisicao === requisicaoAtual.current) setCarregando(false);
      }
    },
    [lista, ordenacao, tipo, usuarioId],
  );

  useEffect(() => {
    let ativo = true;
    void Promise.resolve().then(() => {
      if (ativo) void carregar(0, false);
    });
    return () => {
      ativo = false;
      requisicaoAtual.current += 1;
    };
  }, [carregar]);

  function alterarTipo(event: ChangeEvent<HTMLSelectElement>) {
    const novoTipo =
      Object.values(TipoConteudo).find(
        (valor) => valor === event.target.value,
      ) ?? "";
    requisicaoAtual.current += 1;
    setItens([]);
    setPaginacao(null);
    setTipo(novoTipo);
  }

  function alterarOrdenacao(valor: string) {
    const novaOrdenacao =
      Object.values(OrdenacaoPorData).find(
        (candidata) => candidata === valor,
      ) ?? OrdenacaoPorData.RECENTES;
    requisicaoAtual.current += 1;
    setItens([]);
    setPaginacao(null);
    setOrdenacao(novaOrdenacao);
  }

  function carregarMais() {
    if (paginacao?.cursor !== null && paginacao?.cursor !== undefined) {
      void carregar(paginacao.cursor, true);
    }
  }

  return (
    <section aria-label={lista === "favoritos" ? "Favoritos" : "Assistidos"}>
      <div className="mb-5 flex flex-wrap gap-2">
        <FiltroConteudo
          ariaLabel="Filtrar lista por tipo de conteúdo"
          value={tipo}
          onChange={alterarTipo}
        />
        <FiltroOrdemRecentes
          ariaLabel="Ordenar lista"
          value={ordenacao}
          onChange={(event) => alterarOrdenacao(event.target.value)}
        />
      </div>

      {erro && itens.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-red-500" role="alert">
            {erro}
          </p>
          <Button
            type="button"
            className="mt-4"
            disabled={carregando}
            onClick={() => void carregar(0, false)}
          >
            {carregando ? "Carregando..." : "Tentar novamente"}
          </Button>
        </div>
      ) : itens.length === 0 ? (
        <p className="py-10 text-center text-foreground-muted" role="status">
          {carregando
            ? "Carregando lista..."
            : tipo
              ? "Nenhum conteúdo encontrado para este filtro."
              : lista === "favoritos"
                ? "Este usuário ainda não adicionou favoritos."
                : "Este usuário ainda não adicionou conteúdos aos assistidos."}
        </p>
      ) : (
        <div
          aria-busy={carregando}
          className="grid grid-cols-2 justify-items-center gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        >
          {itens.map((item) => (
            <CardConteudo
              key={item.id}
              conteudo={item.conteudo}
              tipo={item.conteudo.tipo}
            />
          ))}
        </div>
      )}

      {erro && itens.length > 0 && (
        <p className="mt-4 text-center text-sm text-red-500" role="alert">
          {erro}
        </p>
      )}
      {paginacao?.has_more && paginacao.cursor !== null && (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            disabled={carregando}
            onClick={carregarMais}
          >
            {carregando ? "Carregando..." : "Carregar mais"}
          </Button>
        </div>
      )}
      <p className="sr-only" aria-live="polite" role="status">
        {carregando ? "Carregando conteúdos..." : ""}
      </p>
    </section>
  );
}
