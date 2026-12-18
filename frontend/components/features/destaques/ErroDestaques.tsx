"use client";

import Button from "@/components/ui/Button";

export default function ErroDestaques({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-16 text-center" role="alert">
      <p className="mb-5 text-red-500">
        Não foi possível carregar esta página. Tente novamente.
      </p>
      <Button type="button" onClick={reset}>
        Tentar novamente
      </Button>
    </div>
  );
}
