import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import ImagemConteudo from "@/components/ui/ImagemConteudo";
import type { ConteudoCarrossel } from "@/lib/types/destaque";
import { getConteudoHref } from "@/lib/utils";
import Link from "next/link";

export default function CardDestaque({
  conteudo,
}: {
  conteudo: ConteudoCarrossel;
}) {
  return (
    <article className="group relative aspect-2/3 w-44 overflow-hidden rounded-xl bg-surface-border shadow-lg shadow-black/20">
      <ImagemConteudo
        src={conteudo.imagens.capa}
        alt={`Capa de ${conteudo.titulo}`}
        fill
        sizes="176px"
        className="object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/10 to-transparent" />
      <Link
        href={getConteudoHref(conteudo.tipo, conteudo.id)}
        aria-label={`Ver detalhes de ${conteudo.titulo}`}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-primary"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-white">
        <h3 className="line-clamp-2 text-center text-sm font-bold leading-tight">
          {conteudo.titulo}
        </h3>
        {conteudo.media_avaliacoes !== undefined &&
          conteudo.total_avaliacoes !== undefined && (
            <>
              <div className="mt-2 flex items-center justify-center gap-1">
                <EstrelasAvaliacao
                  valor={conteudo.media_avaliacoes}
                  tamanho="size-3"
                />
                <span className="text-xs font-semibold">
                  {conteudo.media_avaliacoes.toFixed(1)}
                </span>
              </div>
              <p className="mt-1 text-center text-[11px] text-white/75">
                {conteudo.total_avaliacoes} avaliações
              </p>
            </>
          )}
      </div>
    </article>
  );
}
