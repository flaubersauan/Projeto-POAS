import { getFilmesDestaque, getFilmesEmAlta } from "@/actions/filme";
import ConteudosCarousel from "@/components/ui/ConteudosCarousel";
import { formatActionError } from "@/lib/utils";

export default async function FilmesDestaque() {
  const ranking = await getFilmesDestaque({ limit: 10 });
  if (!ranking.success) {
    return (
      <ConteudosCarousel
        title="Filmes mais bem avaliados"
        hrefVerMais="/filmes"
        conteudos={[]}
        erro={formatActionError(ranking.error)}
      />
    );
  }
  if (!ranking.data) {
    return (
      <ConteudosCarousel
        title="Filmes mais bem avaliados"
        hrefVerMais="/filmes"
        conteudos={[]}
        erro="Não foi possível carregar os destaques de filmes."
      />
    );
  }
  if (ranking.data.data.length > 0) {
    return (
      <ConteudosCarousel
        title="Filmes mais bem avaliados"
        hrefVerMais="/filmes"
        conteudos={ranking.data.data}
      />
    );
  }

  const fallback = await getFilmesEmAlta({ page: 1 });
  if (!fallback.success) {
    return (
      <ConteudosCarousel
        title="Filmes em alta"
        hrefVerMais="/filmes"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro={formatActionError(fallback.error)}
      />
    );
  }
  if (!fallback.data) {
    return (
      <ConteudosCarousel
        title="Filmes em alta"
        hrefVerMais="/filmes"
        textoVerMais="Ver ranking"
        conteudos={[]}
        erro="Não foi possível carregar filmes em alta."
      />
    );
  }

  return (
    <ConteudosCarousel
      title="Filmes em alta"
      hrefVerMais="/filmes"
      textoVerMais="Ver ranking"
      conteudos={fallback.data.data.slice(0, 10)}
      emptyMessage="Nenhum filme em alta foi encontrado."
    />
  );
}