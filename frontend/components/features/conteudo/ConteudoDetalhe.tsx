import { getAvaliacoesConteudo, getResumoAvaliacoes } from "@/actions/avaliacao";
import { getEstadoUsuario } from "@/actions/conteudo";
import Button from "@/components/ui/Button";
import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { ConteudoAcoes } from "@/components/features/conteudo/ConteudoAcoes";
import AvaliacoesConteudo from "@/components/features/conteudo/AvaliacoesConteudo";
import {
  normalizarConteudoDetalhe,
} from "@/lib/conteudo-detalhe";
import { getConteudoDetalheCacheado } from "@/lib/conteudo-detalhe-data";
import type { ActionResult } from "@/lib/types/action-result";
import type {
  AvaliacaoConteudo,
  EstadoUsuarioConteudo,
} from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { CursorPage } from "@/lib/types/pagination";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { formatActionError } from "@/lib/utils";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HiFilm } from "react-icons/hi2";

async function protegerFalha<T>(
  requisicao: Promise<ActionResult<T>>,
  mensagem: string,
): Promise<ActionResult<T>> {
  try {
    return await requisicao;
  } catch (erro) {
    console.error(mensagem, erro);
    return { success: false, error: mensagem };
  }
}

function Cartaz({ capa, titulo }: { capa: string | null; titulo: string }) {
  return (
    <div className="relative aspect-2/3 w-full overflow-hidden rounded-lg bg-surface-hover">
      {capa ? (
        <Image
          src={capa}
          alt={`Capa de ${titulo}`}
          fill
          sizes="(max-width: 640px) 45vw, 220px"
          className="object-cover"
          priority
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-foreground-muted">
          <HiFilm aria-hidden="true" className="size-12" />
          <span className="px-3 text-center text-sm">Capa indisponível</span>
        </div>
      )}
    </div>
  );
}

function CardTemporadas({
  temporadas,
}: {
  temporadas: ReturnType<typeof normalizarConteudoDetalhe>["temporadas"];
}) {
  if (!temporadas.length) return null;

  return (
    <section className="rounded-xl bg-surface p-5 sm:p-6">
      <h2 className="mb-4 text-xl font-semibold">Temporadas</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {temporadas.map((temporada) => (
          <article
            key={temporada.id}
            className="flex gap-4 rounded-lg border border-surface-border bg-background p-3"
          >
            <div className="relative aspect-2/3 w-20 shrink-0 overflow-hidden rounded-md bg-surface-hover">
              {temporada.capa ? (
                <Image
                  src={temporada.capa}
                  alt={`Capa de ${temporada.nome}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-foreground-muted">
                  <HiFilm aria-hidden="true" className="size-8" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold">{temporada.nome}</h3>
              <p className="mt-1 text-sm text-foreground-muted">
                {temporada.episodios} {temporada.episodios === 1 ? "episódio" : "episódios"}
              </p>
              {temporada.data && (
                <p className="mt-1 text-sm text-foreground-muted">{temporada.data}</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default async function ConteudoDetalhe({
  tipo,
  id,
}: {
  tipo: TipoConteudo;
  id: number;
}) {
  const detalheResultado = await getConteudoDetalheCacheado(tipo, id);
  if (!detalheResultado.success || !detalheResultado.data) {
    if (detalheResultado.status === 404) notFound();
    throw new Error(
      detalheResultado.success
        ? "A resposta do conteúdo está vazia."
        : formatActionError(detalheResultado.error),
    );
  }

  const conteudo = detalheResultado.data;
  const model = normalizarConteudoDetalhe(conteudo);

  const [resumoResultado, estadoResultado, avaliacoesResultado] =
    await Promise.all([
      protegerFalha(
        getResumoAvaliacoes(tipo, id),
        "Não foi possível carregar a avaliação geral.",
      ),
      protegerFalha(
        getEstadoUsuario(tipo, id),
        "Não foi possível carregar seu estado neste conteúdo.",
      ),
      protegerFalha(
        getAvaliacoesConteudo(tipo, id, {
          cursor: 0,
          ordenacao: OrdenacaoPorData.RECENTES,
        }),
        "Não foi possível carregar as avaliações.",
      ),
    ]);

  const resumo = resumoResultado.success ? resumoResultado.data : undefined;
  const estado = estadoResultado.success
    ? estadoResultado.data
    : undefined;
  const avaliacoes = avaliacoesResultado.success
    ? avaliacoesResultado.data
    : undefined;
  const erroResumo = resumoResultado.success
    ? resumo
      ? undefined
      : "Não foi possível carregar a avaliação geral."
    : formatActionError(resumoResultado.error);
  const erroEstado = estadoResultado.success
    ? estado
      ? undefined
      : "Não foi possível carregar seu estado neste conteúdo."
    : formatActionError(estadoResultado.error);
  const erroAvaliacoes = avaliacoesResultado.success
    ? avaliacoes
      ? undefined
      : "Não foi possível carregar as avaliações."
    : formatActionError(avaliacoesResultado.error);
  const estadoInicial: EstadoUsuarioConteudo = estado ?? {
    favorito: false,
    assistido: false,
    avaliacao: null,
  };
  const listaAvaliacoes: CursorPage<AvaliacaoConteudo> = avaliacoes ?? {
    data: [],
    pagination: { cursor: null, has_more: false },
  };
  const valorMedia = resumo?.media ?? 0;
  const formatarMedia = (valor: number) =>
    valor.toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="max-w-375 mx-auto w-full space-y-6 px-5 py-8 2xl:px-0">
        <section className="grid gap-6 rounded-xl bg-surface p-5 sm:grid-cols-[minmax(130px,190px)_minmax(0,1fr)] sm:p-6 xl:grid-cols-[190px_minmax(0,1fr)_minmax(210px,250px)]">
          <div className="mx-auto w-full max-w-48 sm:mx-0">
            <Cartaz capa={model.capa} titulo={model.titulo} />
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-foreground">{model.titulo}</h1>
            {model.tituloAlternativo && (
              <p className="mt-1 text-sm text-foreground-muted">
                {model.tituloAlternativo}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {model.selos.map((selo, indice) => (
                <span
                  key={`${selo}-${indice}`}
                  className="rounded-full bg-background px-3 py-1 text-xs text-foreground-muted"
                >
                  {selo}
                </span>
              ))}
              {model.categorias.map((categoria) => (
                <span
                  key={`categoria-${categoria}`}
                  className="rounded-full bg-background px-3 py-1 text-xs text-foreground-muted"
                >
                  {categoria}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <EstrelasAvaliacao valor={valorMedia} className="gap-1" tamanho="size-6" />
              {resumo ? (
                resumo.total > 0 ? (
                  <span className="font-semibold text-foreground">
                    {formatarMedia(resumo.media ?? 0)}/5,0
                  </span>
                ) : (
                  <span className="text-sm text-foreground-muted">Sem avaliações</span>
                )
              ) : (
                <span className="text-sm text-foreground-muted" role="status">
                  Média indisponível
                </span>
              )}
            </div>

            {model.descricao?.trim() && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground-muted">
                {model.descricao}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="primary"
                disabled
                title="Em breve"
                className="cursor-not-allowed opacity-60"
              >
                Avaliar <span className="ml-1 text-xs">Em breve</span>
              </Button>
              <ConteudoAcoes
                tipo={tipo}
                id={id}
                favoritoInicial={estadoInicial.favorito}
                assistidoInicial={estadoInicial.assistido}
                autenticado={estadoResultado.status !== 401}
              />
            </div>
            {erroEstado && (
              <p className="mt-3 text-sm text-foreground-muted" role="status">
                {erroEstado}
              </p>
            )}
          </div>

          <dl className="space-y-4 border-t border-surface-border pt-5 sm:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-1">
            {model.informacoes.map(({ rotulo, valor, icone: Icone }) => (
              <div key={rotulo} className="flex items-start gap-3">
                <Icone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <dt className="text-sm text-foreground-muted">{rotulo}</dt>
                  <dd className="text-sm text-foreground">{valor}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <CardTemporadas temporadas={model.temporadas} />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)]">
          <section className="min-h-80 rounded-xl bg-surface p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-semibold">Avaliações</h2>
            <AvaliacoesConteudo
              tipo={tipo}
              id={id}
              avaliacoesIniciais={listaAvaliacoes.data}
              paginacaoInicial={listaAvaliacoes.pagination}
              erroInicial={erroAvaliacoes}
            />
          </section>

          <section className="rounded-xl bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Avaliação geral</h2>
            {erroResumo ? (
              <p className="mt-4 text-sm text-foreground-muted" role="alert">
                {erroResumo}
              </p>
            ) : resumo ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <EstrelasAvaliacao valor={valorMedia} />
                  {resumo.total > 0 ? (
                    <span className="text-sm font-semibold">
                      {formatarMedia(resumo.media ?? 0)}/5,0
                    </span>
                  ) : (
                    <span className="text-sm text-foreground-muted">Sem avaliações</span>
                  )}
                </div>
                <div className="mt-5 space-y-2">
                  {[5, 4, 3, 2, 1].map((estrela) => {
                    const quantidade = resumo.distribuicao
                      .filter((item) => Math.ceil(item.estrelas) === estrela)
                      .reduce((soma, item) => soma + item.quantidade, 0);
                    const proporcao =
                      resumo.total > 0 ? (quantidade / resumo.total) * 100 : 0;
                    return (
                      <div
                        key={estrela}
                        className="grid grid-cols-[5.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-sm"
                      >
                        <span className="text-foreground-muted">
                          {estrela} {estrela === 1 ? "estrela" : "estrelas"}
                        </span>
                        <span className="h-2 overflow-hidden rounded-full bg-background">
                          <span
                            className="block h-full bg-primary"
                            style={{ width: `${proporcao}%` }}
                          />
                        </span>
                        <span className="text-right text-foreground-muted">{quantidade}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </section>
        </div>
      </main>
    </>
  );
}
