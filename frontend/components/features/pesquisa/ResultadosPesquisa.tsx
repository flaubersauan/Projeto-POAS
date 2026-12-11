import CardConteudo from "@/components/ui/CardConteudo";
import type { Conteudo, TipoConteudo } from "@/lib/types/conteudo";

interface ResultadosPesquisaProps {
  resultados: Conteudo[];
  tipo: TipoConteudo;
}

export default function ResultadosPesquisa({ resultados, tipo }: ResultadosPesquisaProps) {
  return (
    <div className="grid grid-cols-2 justify-items-center gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {resultados.map((conteudo) => (
        <CardConteudo key={conteudo.id} conteudo={conteudo} tipo={tipo} />
      ))}
    </div>
  );
}
