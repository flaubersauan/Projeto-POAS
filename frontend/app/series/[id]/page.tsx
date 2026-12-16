import ConteudoDetalhe from "@/components/features/conteudo/ConteudoDetalhe";
import { gerarMetadataConteudo } from "@/lib/conteudo-metadata";
import { validarIdConteudo } from "@/lib/conteudo-detalhe-data";
import { TipoConteudo } from "@/lib/types/conteudo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface SeriePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: SeriePageProps): Promise<Metadata> {
  const { id } = await params;
  return gerarMetadataConteudo(TipoConteudo.SERIE, validarIdConteudo(id));
}

export default async function SeriePage({ params }: SeriePageProps) {
  const { id: idParam } = await params;
  const id = validarIdConteudo(idParam);
  if (id === null) notFound();

  return <ConteudoDetalhe tipo={TipoConteudo.SERIE} id={id} />;
}
