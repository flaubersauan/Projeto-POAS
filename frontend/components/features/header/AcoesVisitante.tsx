import Link from "next/link";

export default function AcoesVisitante() {
  return (
    <div className="flex shrink-0 items-center gap-1 text-xs sm:gap-4 sm:text-base">
      <Link
        href="/login"
        className="whitespace-nowrap rounded-md px-0 py-2 text-foreground transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-3"
      >
        Entrar
      </Link>
      <Link
        href="/cadastro"
        className="whitespace-nowrap rounded-md px-0 py-2 text-foreground transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-3"
      >
        Cadastrar-se
      </Link>
    </div>
  );
}
