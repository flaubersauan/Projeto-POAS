import { getSeriesDestaque, getSeriesEmAlta } from "@/actions/serie";
import ConteudosCarousel from "@/components/ui/ConteudosCarousel";
import { formatActionError } from "@/lib/utils";

export default async function SeriesDestaque() {
  const ranking = await getSeriesDestaque({ limit: 10 });
  if (!ranking.success) {
    return (
      <ConteudosCarousel
        title="Séries mais bem avaliadas"
        hrefVerMais="/series"
        conteudos={[]}
        erro={formatActionError(ranking.error)}
      />
    );
  }
  if (!ranking.data) {
    return (
      <ConteudosCarousel
        title="Séries mais bem avaliadas"
        hrefVerMais="/series"
        conteudos={[]}
        erro="Não foi possível carregar os destaques de séries."
      />
    );
  }
  if (ranking.data.data.length > 0) {
    return (
      <ConteudosCarousel
        title="Séries mais bem avaliadas"
        hrefVerMais="/series"
        conteudos={ranking.data.data}
      />
    );
  }

  const fallback = await getSeriesEmAlta({ page: 1 });
  if (!fallback.success) {
    return (
      <ConteudosCarousel
        title="Séries em alta"
        hrefVerMais="/series"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro={formatActionError(fallback.error)}
      />
    );
  }
  if (!fallback.data) {
    return (
      <ConteudosCarousel
        title="Séries em alta"
        hrefVerMais="/series"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro="Não foi possível carregar séries em alta."
      />
    );
  }

  return (
    <ConteudosCarousel
      title="Séries em alta"
      hrefVerMais="/series"
      textoVerMais="Ver ranking"
      conteudos={fallback.data.data.slice(0, 10)}
      emptyMessage="Nenhuma série em alta foi encontrada."
    />
  );
}