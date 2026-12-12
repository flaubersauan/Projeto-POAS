import { getAnimes } from "@/actions/anime";
import { getFilmes } from "@/actions/filme";
import { getSeries } from "@/actions/serie";
import AbasTipoPesquisa from "@/components/features/pesquisa/AbasTipoPesquisa";
import PaginacaoPesquisa from "@/components/features/pesquisa/PaginacaoPesquisa";
import ResultadosPesquisa from "@/components/features/pesquisa/ResultadosPesquisa";
import Header, { HeaderFallback } from "@/components/ui/Header";
import SearchBar from "@/components/ui/SearchBar";
import Button from "@/components/ui/Button";
import { TipoConteudo } from "@/lib/types/conteudo";
import type { Conteudo } from "@/lib/types/conteudo";
import type { ActionResult } from "@/lib/types/action-result";
import type { ResultadosPesquisa as ResultadosNormalizados } from "@/lib/types/pesquisa";
import { formatActionError, parseTipo } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

interface PesquisaPageProps {
  searchParams: Promise<{
    busca?: string | string[];
    tipo?: string | string[];
    page?: string | string[];
  }>;
}

function obterStringBusca(valor?: string | string[]): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function obterPagina(tipo: TipoConteudo, valor?: string | string[]): number {
  if (typeof valor !== "string") return 1;
  const numero = Number.parseInt(valor, 10);
  if (!Number.isFinite(numero) || numero < 1) return 1;
  if (tipo === TipoConteudo.ANIME) return numero;
  return Math.min(numero, 500);
}

export default async function PesquisaPage({ searchParams }: PesquisaPageProps) {
  const query = await searchParams;
  const busca = obterStringBusca(query.busca);
  const tipo = parseTipo(query.tipo) ?? TipoConteudo.FILME;
  const page = obterPagina(tipo, query.page);

  let resultado: ActionResult<ResultadosNormalizados<Conteudo>> | undefined;

  if (busca) {
    if (tipo === TipoConteudo.FILME) {
      resultado = await getFilmes({ busca, page }) as ActionResult<ResultadosNormalizados<Conteudo>>;
    } else if (tipo === TipoConteudo.SERIE) {
      resultado = await getSeries({ busca, page }) as ActionResult<ResultadosNormalizados<Conteudo>>;
    } else {
      resultado = await getAnimes({ busca, page }) as ActionResult<ResultadosNormalizados<Conteudo>>;
    }
  }

  const dados = resultado?.success ? resultado.data : undefined;
  const resultados = dados?.data ?? [];
  const totalPages = dados?.totalPages ?? 0;

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <h1 className="my-2 border-b border-surface-border pb-2 text-2xl font-bold">Pesquisar</h1>
        <p className="mt-5 text-foreground-muted">Encontre seus filmes, séries ou animes favoritos</p>

        <div className="mt-6">
          <SearchBar valorInicial={busca} tipo={tipo} grande />
        </div>

        <div className="mt-6">
          <AbasTipoPesquisa busca={busca} tipo={tipo} />
        </div>

        {!busca ? (
          <p className="py-12 text-center text-foreground-muted" role="status">
            Digite algo para pesquisar
          </p>
        ) : resultado && !resultado.success ? (
          <div className="py-12 text-center" role="alert">
            <p className="mb-5 text-red-500">{formatActionError(resultado.error)}</p>
            <Link href={`/pesquisa?${new URLSearchParams({ busca, tipo, page: String(page) }).toString()}`}>
              <Button type="button">Tentar novamente</Button>
            </Link>
          </div>
        ) : resultados.length === 0 ? (
          <p className="py-12 text-center text-foreground-muted" role="status">
            Nenhum resultado para “{busca}”.
          </p>
        ) : (
          <>
            <h2 className="mt-6 text-xl font-semibold">Resultados para “{busca}”</h2>
            <div className="mt-4">
              <ResultadosPesquisa resultados={resultados} tipo={tipo} />
            </div>
            <PaginacaoPesquisa busca={busca} tipo={tipo} page={page} totalPages={totalPages} />
          </>
        )}
      </main>
    </>
  );
}
