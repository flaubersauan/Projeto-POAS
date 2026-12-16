import type { Metadata } from "next";
import { getConteudoTitulos } from "@/lib/utils";
import { getConteudoDetalheCacheado } from "@/lib/conteudo-detalhe-data";
import type { TipoConteudo } from "@/lib/types/conteudo";

export async function gerarMetadataConteudo(
  tipo: TipoConteudo,
  id: number | null,
): Promise<Metadata> {
  if (id === null) return { title: "Conteúdo | MovieScore" };

  const resultado = await getConteudoDetalheCacheado(tipo, id);
  if (!resultado.success || !resultado.data) {
    return { title: "Conteúdo | MovieScore" };
  }

  const { titulo } = getConteudoTitulos(resultado.data);
  return { title: `${titulo} | MovieScore` };
}
