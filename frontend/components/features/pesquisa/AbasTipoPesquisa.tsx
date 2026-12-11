import { TipoConteudo } from "@/lib/types/conteudo";
import Link from "next/link";

interface AbasTipoPesquisaProps {
  busca: string;
  tipo: TipoConteudo;
}

const abas = [
  { tipo: TipoConteudo.FILME, rotulo: "Filmes" },
  { tipo: TipoConteudo.SERIE, rotulo: "Séries" },
  { tipo: TipoConteudo.ANIME, rotulo: "Animes" },
];

export default function AbasTipoPesquisa({ busca, tipo }: AbasTipoPesquisaProps) {
  return (
    <nav aria-label="Tipo de conteúdo" className="flex border-b border-surface-border">
      {abas.map((aba) => {
        const ativa = aba.tipo === tipo;
        const params = new URLSearchParams({ busca, tipo: aba.tipo, page: "1" });
        return (
          <Link
            key={aba.tipo}
            href={`/pesquisa?${params.toString()}`}
            aria-current={ativa ? "page" : undefined}
            className={`px-5 py-3 text-sm font-semibold transition-colors sm:px-7 sm:text-base ${ativa ? "border-b-2 border-primary text-primary" : "text-foreground-muted hover:text-foreground"}`}
          >
            {aba.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
