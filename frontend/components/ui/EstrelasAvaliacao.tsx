import { cn } from "@/lib/utils";
import { HiOutlineStar, HiStar } from "react-icons/hi2";

interface EstrelasAvaliacaoProps {
  valor: number;
  className?: string;
  tamanho?: string;
}

export default function EstrelasAvaliacao({
  valor,
  className,
  tamanho = "size-5",
}: EstrelasAvaliacaoProps) {
  const valorLimitado = Math.min(5, Math.max(0, valor));
  const acessivel = `${valorLimitado.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} de 5 estrelas`;

  return (
    <span
      role="img"
      aria-label={acessivel}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: 5 }, (_, indice) => {
        const preenchimento = Math.min(1, Math.max(0, valorLimitado - indice));
        return (
          <span key={indice} aria-hidden="true" className={cn("relative", tamanho)}>
            <HiOutlineStar className="absolute inset-0 size-full text-foreground-muted" />
            {preenchimento > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden text-star"
                style={{ width: `${preenchimento * 100}%` }}
              >
                <HiStar className={cn("size-full max-w-none", tamanho)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
