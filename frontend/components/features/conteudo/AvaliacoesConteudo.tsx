"use client";

import { getAvaliacoesConteudo } from "@/actions/avaliacao";
import Button from "@/components/ui/Button";
import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import { formatarDataConteudo } from "@/lib/conteudo-detalhe";
import type { AvaliacaoConteudo } from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { CursorPagination } from "@/lib/types/pagination";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { formatActionError } from "@/lib/utils";
import Image from "next/image";
import { useRef, useState } from "react";
import { HiUser } from "react-icons/hi2";

interface AvaliacoesConteudoProps {
  tipo: TipoConteudo;
  id: number;
  avaliacoesIniciais: AvaliacaoConteudo[];
  paginacaoInicial: CursorPagination;
  erroInicial?: string;
}

export default function AvaliacoesConteudo({
  tipo,
  id,
  avaliacoesIniciais,
  paginacaoInicial,
  erroInicial,
}: AvaliacoesConteudoProps) {
  const [avaliacoes, setAvaliacoes] = useState(avaliacoesIniciais);
  const [paginacao, setPaginacao] = useState(paginacaoInicial);
  const [ordenacao, setOrdenacao] = useState(OrdenacaoPorData.RECENTES);
  const [erro, setErro] = useState(erroInicial);
  const [carregando, setCarregando] = useState(false);
  const carregamentoEmAndamento = useRef(false);

  async function carregar(
    cursor: number,
    ordem: OrdenacaoPorData,
    anexar: boolean,
  ) {
    if (carregamentoEmAndamento.current) return;
    carregamentoEmAndamento.current = true;
    setCarregando(true);
    setErro(undefined);
    try {
      const resultado = await getAvaliacoesConteudo(tipo, id, {
        cursor,
        ordenacao: ordem,
      });
      if (!resultado.success || !resultado.data) {
        setErro(
          resultado.success
            ? "Não foi possível carregar as avaliações."
            : formatActionError(resultado.error),
        );
        return;
      }

      const novaPagina = resultado.data;
      setAvaliacoes((atuais) => {
        if (!anexar) return novaPagina.data;
        const idsExistentes = new Set(atuais.map((avaliacao) => avaliacao.id));
        return [
          ...atuais,
          ...novaPagina.data.filter(
            (avaliacao) => !idsExistentes.has(avaliacao.id),
          ),
        ];
      });
      setPaginacao(novaPagina.pagination);
    } catch {
      setErro("Não foi possível carregar as avaliações. Tente novamente.");
    } finally {
      carregamentoEmAndamento.current = false;
      setCarregando(false);
    }
  }

  function alterarOrdenacao(valor: string) {
    if (carregamentoEmAndamento.current) return;
    const novaOrdenacao = Object.values(OrdenacaoPorData).find(
      (candidata) => candidata === valor,
    );
    if (!novaOrdenacao) return;
    setOrdenacao(novaOrdenacao);
    setAvaliacoes([]);
    setPaginacao({ cursor: null, has_more: false });
    void carregar(0, novaOrdenacao, false);
  }

  return (
    <div aria-busy={carregando}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <FiltroOrdemRecentes
          ariaLabel="Ordenar avaliações"
          value={ordenacao}
          onChange={(event) => alterarOrdenacao(event.target.value)}
        />
      </div>

      {erro && avaliacoes.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-red-400" role="alert">{erro}</p>
          <Button
            type="button"
            variant="primary"
            disabled={carregando}
            className="mt-4"
            onClick={() => void carregar(0, ordenacao, false)}
          >
            {carregando ? "Carregando..." : "Tentar novamente"}
          </Button>
        </div>
      ) : avaliacoes.length === 0 ? (
        <p className="py-8 text-center text-sm text-foreground-muted" role="status">
          {carregando ? "Carregando avaliações..." : "Ainda não há avaliações para este conteúdo."}
        </p>
      ) : (
        <div className="space-y-4">
          {avaliacoes.map((avaliacao) => (
            <article
              key={avaliacao.id}
              className="rounded-xl border border-surface-border bg-background p-4"
            >
              <div className="flex items-start gap-3">
                <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground-muted">
                  {avaliacao.usuario.foto_perfil_url ? (
                    <Image
                      src={avaliacao.usuario.foto_perfil_url}
                      alt=""
                      fill
                      sizes="40px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <HiUser aria-hidden="true" className="size-6" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="truncate font-medium">{avaliacao.usuario.nome}</p>
                    <time
                      className="text-xs text-foreground-muted"
                      dateTime={avaliacao.data_criacao}
                    >
                      {formatarDataConteudo(avaliacao.data_criacao)}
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
            </article>
          ))}
        </div>
      )}

      {erro && avaliacoes.length > 0 && (
        <p className="mt-4 text-center text-sm text-red-400" role="alert">
          {erro}
        </p>
      )}

      {paginacao.has_more && paginacao.cursor !== null && (
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            variant="primary"
            disabled={carregando}
            onClick={() => {
              const cursor = paginacao.cursor;
              if (cursor !== null) void carregar(cursor, ordenacao, true);
            }}
          >
            {carregando ? "Carregando..." : erro ? "Tentar novamente" : "Carregar mais"}
          </Button>
        </div>
      )}
    </div>
  );
}
