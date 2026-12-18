import { getAnimesDestaque, getAnimesPopulares } from "@/actions/anime";
import PaginaDestaquesServer from "@/components/features/destaques/PaginaDestaquesServer";
import { TipoConteudo } from "@/lib/types/conteudo";

export default function AnimesPage() {
  return (
    <PaginaDestaquesServer
      title="Animes mais bem avaliados"
      tituloFallback="Animes populares"
      tipo={TipoConteudo.ANIME}
      carregar={getAnimesDestaque}
      carregarFallback={getAnimesPopulares}
    />
  );
}
