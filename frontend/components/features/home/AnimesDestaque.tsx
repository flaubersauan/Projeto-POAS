import { getAnimesDestaque, getAnimesPopulares } from "@/actions/anime";
import ConteudosCarousel from "@/components/ui/ConteudosCarousel";
import { formatActionError } from "@/lib/utils";

export default async function AnimesDestaque() {
  const ranking = await getAnimesDestaque({ limit: 10 });
  if (!ranking.success) {
    return (
      <ConteudosCarousel
        title="Animes mais bem avaliados"
        hrefVerMais="/animes"
        conteudos={[]}
        erro={formatActionError(ranking.error)}
      />
    );
  }
  if (!ranking.data) {
    return (
      <ConteudosCarousel
        title="Animes mais bem avaliados"
        hrefVerMais="/animes"
        conteudos={[]}
        erro="Não foi possível carregar os destaques de animes."
      />
    );
  }
  if (ranking.data.data.length > 0) {
    return (
      <ConteudosCarousel
        title="Animes mais bem avaliados"
        hrefVerMais="/animes"
        conteudos={ranking.data.data}
      />
    );
  }

  const fallback = await getAnimesPopulares({ page: 1 });
  if (!fallback.success) {
    return (
      <ConteudosCarousel
        title="Animes populares"
        hrefVerMais="/animes"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro={formatActionError(fallback.error)}
      />
    );
  }
  if (!fallback.data) {
    return (
      <ConteudosCarousel
        title="Animes populares"
        hrefVerMais="/animes"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro="Não foi possível carregar animes populares."
      />
    );
  }

  return (
    <ConteudosCarousel
      title="Animes populares"
      hrefVerMais="/animes"
      textoVerMais="Ver ranking"
      conteudos={fallback.data.data.slice(0, 10)}
      emptyMessage="Nenhum anime popular foi encontrado."
    />
  );
}
