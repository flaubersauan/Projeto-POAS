"use client";

import Button from "@/components/ui/Button";

interface PesquisaErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ reset }: PesquisaErrorProps) {
  return (
    <div className="py-10 text-center" role="alert">
      <p className="mb-5 text-red-500">
        Não foi possível carregar os resultados da pesquisa. Tente novamente.
      </p>
      <Button type="button" onClick={reset}>
        Tentar novamente
      </Button>
    </div>
  );
}
