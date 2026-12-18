import type { ActionResult } from "@/lib/types/action-result";
import type {
  ConteudoCarrossel,
  ConteudosPopularesInicial,
  DestaquePage,
  GetDestaquesParams,
} from "@/lib/types/destaque";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { ResultadosPesquisa } from "@/lib/types/pesquisa";
import Header, { HeaderFallback } from "@/components/ui/Header";
import ListaDestaques from "./ListaDestaques";
import { Suspense } from "react";
import { formatActionError } from "@/lib/utils";

interface PaginaDestaquesServerProps {
  title: string;
  tituloFallback: string;
  tipo: TipoConteudo;
  carregar: (
    params?: GetDestaquesParams,
  ) => Promise<ActionResult<DestaquePage>>;
  carregarFallback: (params: {
    page: number;
  }) => Promise<ActionResult<ResultadosPesquisa<ConteudoCarrossel>>>;
}

export default async function PaginaDestaquesServer({
  title,
  tituloFallback,
  tipo,
  carregar,
  carregarFallback,
}: PaginaDestaquesServerProps) {
  const resultado = await carregar({ limit: 20 });
  let titulo = title;
  let fallbackInicial: ConteudosPopularesInicial | undefined;

  if (resultado.success && resultado.data?.data.length === 0) {
    titulo = tituloFallback;
    const populares = await carregarFallback({ page: 1 });
    if (!populares.success) {
      fallbackInicial = {
        data: [],
        page: 1,
        totalPages: 0,
        erro: formatActionError(populares.error),
      };
    } else if (!populares.data) {
      fallbackInicial = {
        data: [],
        page: 1,
        totalPages: 0,
        erro: "Não foi possível carregar conteúdos populares.",
      };
    } else {
      fallbackInicial = {
        data: populares.data.data,
        page: populares.data.page,
        totalPages: populares.data.totalPages,
      };
    }
  }

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <h1 className="mb-6 border-b border-surface-border pb-2 text-3xl font-bold">
          {titulo}
        </h1>
        <ListaDestaques
          tipo={tipo}
          resultadoInicial={resultado}
          fallbackInicial={fallbackInicial}
        />
      </main>
    </>
  );
}
