import Link from "next/link";

interface PaginacaoPesquisaProps {
  busca: string;
  tipo: string;
  page: number;
  totalPages: number;
}

function obterPaginas(page: number, totalPages: number): Array<number | "elipse-esquerda" | "elipse-direita"> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, indice) => indice + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "elipse-direita", totalPages];
  if (page >= totalPages - 3) return [1, "elipse-esquerda", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, "elipse-esquerda", page - 1, page, page + 1, "elipse-direita", totalPages];
}

export default function PaginacaoPesquisa({ busca, tipo, page, totalPages }: PaginacaoPesquisaProps) {
  if (totalPages <= 1) return null;
  const paginas = obterPaginas(page, totalPages);
  const criarHref = (pagina: number) => `/pesquisa?${new URLSearchParams({ busca, tipo, page: String(pagina) }).toString()}`;

  return (
    <nav aria-label="Paginação dos resultados" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={criarHref(page - 1)} aria-label="Página anterior" className="rounded-lg bg-neutral px-3 py-2 text-sm text-neutral-foreground hover:bg-neutral-hover">
          Anterior
        </Link>
      )}
      {paginas.map((item) => item === "elipse-esquerda" || item === "elipse-direita" ? (
        <span key={item} aria-hidden="true" className="px-1">…</span>
      ) : (
        <Link
          key={item}
          href={criarHref(item)}
          aria-label={`Página ${item}`}
          aria-current={item === page ? "page" : undefined}
          className={`flex size-10 items-center justify-center rounded-lg text-sm font-semibold ${item === page ? "bg-primary text-primary-foreground" : "bg-neutral text-neutral-foreground hover:bg-neutral-hover"}`}
        >
          {item}
        </Link>
      ))}
      {page < totalPages && (
        <Link href={criarHref(page + 1)} aria-label="Próxima página" className="rounded-lg bg-neutral px-3 py-2 text-sm text-neutral-foreground hover:bg-neutral-hover">
          Próxima
        </Link>
      )}
    </nav>
  );
}
