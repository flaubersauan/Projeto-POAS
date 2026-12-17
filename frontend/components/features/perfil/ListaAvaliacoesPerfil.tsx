"use client";

import { getAvaliacoesUsuario } from "@/actions/usuario";
import Button from "@/components/ui/Button";
import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import FiltroConteudo from "@/components/ui/filtros/FiltroConteudo";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import ImagemConteudo from "@/components/ui/ImagemConteudo";
import type { AvaliacaoUsuario } from "@/lib/types/avaliacao";
import type { CursorPagination } from "@/lib/types/pagination";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { TipoConteudo } from "@/lib/types/conteudo";
import { formatarDataConteudo } from "@/lib/conteudo-detalhe";
import { formatActionError, getConteudoHref } from "@/lib/utils";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

interface ListaAvaliacoesPerfilProps {
  usuarioId: number;
}

export default function ListaAvaliacoesPerfil({
  usuarioId,
}: ListaAvaliacoesPerfilProps) {
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoUsuario[]>([]);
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
        const resultado = await getAvaliacoesUsuario(usuarioId, {
          cursor,
          tipo: tipo || undefined,
          ordenacao,
        });
        if (idRequisicao !== requisicaoAtual.current) return;
        if (!resultado.success) {
          setErro(formatActionError(resultado.error));
          return;
        }
        if (!resultado.data) {
          setErro("Não foi possível carregar as avaliações.");
          return;
        }

        const pagina = resultado.data;
        setAvaliacoes((atuais) => {
          if (!anexar) return pagina.data;
          const idsExistentes = new Set(atuais.map((item) => item.id));
          return [
            ...atuais,
            ...pagina.data.filter((item) => !idsExistentes.has(item.id)),
          ];
        });
        setPaginacao(pagina.pagination);
      } catch {
        if (idRequisicao === requisicaoAtual.current) {
          setErro("Não foi possível carregar as avaliações. Tente novamente.");
        }
      } finally {
        if (idRequisicao === requisicaoAtual.current) setCarregando(false);
      }
    },
    [ordenacao, tipo, usuarioId],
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
    setAvaliacoes([]);
    setPaginacao(null);
    setTipo(novoTipo);
  }

  function alterarOrdenacao(valor: string) {
    const novaOrdenacao =
      Object.values(OrdenacaoPorData).find(
        (candidata) => candidata === valor,
      ) ?? OrdenacaoPorData.RECENTES;
    requisicaoAtual.current += 1;
    setAvaliacoes([]);
    setPaginacao(null);
    setOrdenacao(novaOrdenacao);
  }

  function carregarMais() {
    if (paginacao?.cursor !== null && paginacao?.cursor !== undefined) {
      void carregar(paginacao.cursor, true);
    }
  }

  return (
    <section aria-label="Avaliações do usuário">
      <div className="mb-5 flex flex-wrap gap-2">
        <FiltroConteudo
          ariaLabel="Filtrar avaliações por tipo de conteúdo"
          value={tipo}
          onChange={alterarTipo}
        />
        <FiltroOrdemRecentes
          ariaLabel="Ordenar avaliações"
          value={ordenacao}
          onChange={(event) => alterarOrdenacao(event.target.value)}
        />
      </div>

      {erro && avaliacoes.length === 0 ? (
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
      ) : avaliacoes.length === 0 ? (
        <p className="py-10 text-center text-foreground-muted" role="status">
          {carregando
            ? "Carregando avaliações..."
            : tipo
              ? "Nenhuma avaliação encontrada para este filtro."
              : "Este usuário ainda não publicou avaliações."}
        </p>
      ) : (
        <div aria-busy={carregando} className="space-y-4">
          {avaliacoes.map((avaliacao) => {
            const href = getConteudoHref(
              avaliacao.conteudo.tipo,
              avaliacao.conteudo.id,
            );
            return (
              <article
                key={avaliacao.id}
                className="flex gap-4 rounded-xl border border-surface-border bg-surface p-4"
              >
                <Link
                  href={href}
                  aria-label={`Ver ${avaliacao.conteudo.titulo}`}
                  className="relative aspect-2/3 w-20 shrink-0 overflow-hidden rounded-lg"
                >
                  <ImagemConteudo
                    src={avaliacao.conteudo.imagens.capa}
                    alt={`Capa de ${avaliacao.conteudo.titulo}`}
                    fill
                    sizes="80px"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link
                      href={href}
                      className="font-semibold hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {avaliacao.conteudo.titulo}
                    </Link>
                    <time
                      dateTime={avaliacao.data_criacao}
                      className="text-xs text-foreground-muted"
                    >
                      {formatarDataConteudo(avaliacao.data_criacao)}
                    </time>
                  </div>
                  <EstrelasAvaliacao
                    valor={avaliacao.estrelas}
                    className="mt-2"
                    tamanho="size-4"
                  />
                  {avaliacao.comentario?.trim() && (
                    <p className="mt-3 whitespace-pre-line text-sm text-foreground-muted">
                      {avaliacao.comentario}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {erro && avaliacoes.length > 0 && (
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
            {carregando ? "Carregando..." : erro ? "Tentar novamente" : "Carregar mais"}
          </Button>
        </div>
      )}
      <p className="sr-only" aria-live="polite" role="status">
        {carregando ? "Carregando avaliações..." : ""}
      </p>
    </section>
  );
}
