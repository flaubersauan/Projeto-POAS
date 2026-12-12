import Header, { HeaderFallback } from "@/components/ui/Header";
import Link from "next/link";
import { Suspense } from "react";

export default function NotFound() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="max-w-375 mx-auto w-full px-5 py-16 text-center 2xl:px-0">
        <h1 className="text-3xl font-semibold">Conteúdo não encontrado</h1>
        <p className="mt-3 text-foreground-muted">
          Não encontramos a página que você está procurando.
        </p>
        <Link
          href="/home"
          className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          Voltar para o início
        </Link>
      </main>
    </>
  );
}
