"use client";

import Button from "@/components/ui/Button";

interface AssistidosErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ reset }: AssistidosErrorProps) {
  return (
    <div className="py-10 text-center" role="alert">
      <p className="mb-5 text-red-500">
        Não foi possível carregar seus conteúdos assistidos. Tente novamente.
      </p>
      <Button type="button" onClick={reset}>
        Tentar novamente
      </Button>
    </div>
  );
}
