import ConteudoDetalhe from "@/components/features/conteudo/ConteudoDetalhe";
import { gerarMetadataConteudo } from "@/lib/conteudo-metadata";
import { validarIdConteudo } from "@/lib/conteudo-detalhe-data";
import { TipoConteudo } from "@/lib/types/conteudo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface AnimePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: AnimePageProps): Promise<Metadata> {
  const { id } = await params;
  return gerarMetadataConteudo(TipoConteudo.ANIME, validarIdConteudo(id));
}

export default async function AnimePage({ params }: AnimePageProps) {
  const { id: idParam } = await params;
  const id = validarIdConteudo(idParam);
  if (id === null) notFound();

  return <ConteudoDetalhe tipo={TipoConteudo.ANIME} id={id} />;
}
