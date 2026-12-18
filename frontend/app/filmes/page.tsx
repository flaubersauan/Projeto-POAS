import { getFilmesDestaque, getFilmesEmAlta } from "@/actions/filme";
import PaginaDestaquesServer from "@/components/features/destaques/PaginaDestaquesServer";
import { TipoConteudo } from "@/lib/types/conteudo";

export default function FilmesPage() {
  return (
    <PaginaDestaquesServer
      title="Filmes mais bem avaliados"
      tituloFallback="Filmes em alta"
      tipo={TipoConteudo.FILME}
      carregar={getFilmesDestaque}
      carregarFallback={getFilmesEmAlta}
    />
  );
}
