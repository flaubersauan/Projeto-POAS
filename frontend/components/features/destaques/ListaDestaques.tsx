"use client";

import {
  getAnimesDestaque,
  getAnimesPopulares,
} from "@/actions/anime";
import { getFilmesDestaque, getFilmesEmAlta } from "@/actions/filme";
import { getSeriesDestaque, getSeriesEmAlta } from "@/actions/serie";
import Button from "@/components/ui/Button";
import type { ActionResult } from "@/lib/types/action-result";
import type {
  ConteudoCarrossel,
  ConteudosPopularesInicial,
  DestaquePage,
} from "@/lib/types/destaque";
import type { ResultadosPesquisa } from "@/lib/types/pesquisa";
import type { TipoConteudo } from "@/lib/types/conteudo";
import { formatActionError } from "@/lib/utils";
import { useState } from "react";
import CardDestaque from "./CardDestaque";

const ACOES_POR_TIPO = {
  anime: getAnimesDestaque,
  filme: getFilmesDestaque,
  serie: getSeriesDestaque,
} satisfies Record<
  TipoConteudo,
  (params: { cursor?: string | null; limit?: number }) => Promise<
    ActionResult<DestaquePage>
  >
>;

const ACOES_POPULARES_POR_TIPO = {
  anime: getAnimesPopulares,
  filme: getFilmesEmAlta,
  serie: getSeriesEmAlta,
} satisfies Record<
  TipoConteudo,
  (params: { page: number }) => Promise<
    ActionResult<ResultadosPesquisa<ConteudoCarrossel>>
  >
>;

interface ListaDestaquesProps {
  tipo: TipoConteudo;
  resultadoInicial: ActionResult<DestaquePage>;
  fallbackInicial?: ConteudosPopularesInicial;
}

export default function ListaDestaques({
  tipo,
  resultadoInicial,
  fallbackInicial,
}: ListaDestaquesProps) {
  const paginaInicial =
    resultadoInicial.success ? resultadoInicial.data : undefined;
  const modoFallback = fallbackInicial !== undefined;
  const [itens, setItens] = useState<ConteudoCarrossel[]>(
    fallbackInicial?.data ?? paginaInicial?.data ?? [],
  );
  const [cursor, setCursor] = useState(paginaInicial?.pagination.cursor ?? null);
  const [paginaFallback, setPaginaFallback] = useState(
    fallbackInicial?.page ?? 1,
  );
  const [temMais, setTemMais] = useState(
    fallbackInicial
      ? fallbackInicial.page < fallbackInicial.totalPages
      : (paginaInicial?.pagination.has_more ?? false),
  );
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(
    fallbackInicial
      ? fallbackInicial.erro
      : resultadoInicial.success
      ? paginaInicial
        ? undefined
        : "Não foi possível carregar os destaques."
      : formatActionError(resultadoInicial.error),
  );

  async function carregar(continuar: boolean) {
    setCarregando(true);
    setErro(undefined);
    try {
      if (modoFallback) {
        const resultado = await ACOES_POPULARES_POR_TIPO[tipo]({
          page: continuar ? paginaFallback + 1 : 1,
        });
        if (!resultado.success) {
          setErro(formatActionError(resultado.error));
          return;
        }
        if (!resultado.data) {
          setErro("Não foi possível carregar conteúdos populares.");
          return;
        }

        const pagina = resultado.data;
        setItens((atuais) => {
          if (!continuar) return pagina.data;
          const idsAtuais = new Set(atuais.map((item) => item.id));
          return [
            ...atuais,
            ...pagina.data.filter((item) => !idsAtuais.has(item.id)),
          ];
        });
        setPaginaFallback(pagina.page);
        setTemMais(pagina.page < pagina.totalPages);
        return;
      }

      const resultado = await ACOES_POR_TIPO[tipo]({
        cursor: continuar ? cursor : null,
        limit: 20,
      });
      if (!resultado.success) {
        setErro(formatActionError(resultado.error));
        return;
      }
      if (!resultado.data) {
        setErro("Não foi possível carregar os destaques.");
        return;
      }

      const pagina = resultado.data;
      setItens((atuais) => {
        if (!continuar) return pagina.data;
        const idsAtuais = new Set(atuais.map((item) => item.id));
        return [
          ...atuais,
          ...pagina.data.filter((item) => !idsAtuais.has(item.id)),
        ];
      });
      setCursor(pagina.pagination.cursor);
      setTemMais(pagina.pagination.has_more);
    } catch {
      setErro("Não foi possível carregar os destaques. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section
      aria-label={
        modoFallback ? `Conteúdos populares de ${tipo}` : `Ranking de ${tipo}`
      }
      aria-busy={carregando}
    >
      {erro && itens.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-red-500" role="alert">
            {erro}
          </p>
          <Button
            type="button"
            className="mt-4"
            disabled={carregando}
            onClick={() => void carregar(false)}
          >
            {carregando ? "Carregando..." : "Tentar novamente"}
          </Button>
        </div>
      ) : itens.length === 0 ? (
        <p className="py-10 text-center text-foreground-muted" role="status">
          {carregando
            ? modoFallback
              ? "Carregando conteúdos populares..."
              : "Carregando destaques..."
            : modoFallback
              ? "Nenhum conteúdo popular encontrado."
              : "Ainda não há conteúdos com pelo menos 5 avaliações."}
        </p>
      ) : (
        <div className="grid grid-cols-2 justify-items-center gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {itens.map((item) => (
            <CardDestaque key={`${item.tipo}-${item.id}`} conteudo={item} />
          ))}
        </div>
      )}

      {erro && itens.length > 0 && (
        <p className="mt-4 text-center text-sm text-red-500" role="alert">
          {erro}
        </p>
      )}
      {temMais && (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            disabled={carregando}
            onClick={() => void carregar(true)}
          >
            {carregando ? "Carregando..." : erro ? "Tentar novamente" : "Carregar mais"}
          </Button>
        </div>
      )}
      <p className="sr-only" aria-live="polite" role="status">
        {carregando
          ? modoFallback
            ? "Carregando conteúdos populares..."
            : "Carregando destaques..."
          : ""}
      </p>
    </section>
  );
}
