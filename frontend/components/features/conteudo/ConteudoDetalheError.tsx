"use client";

import Button from "@/components/ui/Button";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

interface ConteudoDetalheErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ConteudoDetalheError({
  reset,
}: ConteudoDetalheErrorProps) {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="max-w-375 mx-auto w-full px-5 py-12 text-center 2xl:px-0">
        <p className="mb-5 text-red-400" role="alert">
          Não foi possível carregar os detalhes deste conteúdo. Tente novamente.
        </p>
        <Button type="button" onClick={reset}>
          Tentar novamente
        </Button>
      </main>
    </>
  );
}
