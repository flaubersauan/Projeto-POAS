import { getSeriesDestaque, getSeriesEmAlta } from "@/actions/serie";
import PaginaDestaquesServer from "@/components/features/destaques/PaginaDestaquesServer";
import { TipoConteudo } from "@/lib/types/conteudo";

export default function SeriesPage() {
  return (
    <PaginaDestaquesServer
      title="Séries mais bem avaliadas"
      tituloFallback="Séries em alta"
      tipo={TipoConteudo.SERIE}
      carregar={getSeriesDestaque}
      carregarFallback={getSeriesEmAlta}
    />
  );
}
