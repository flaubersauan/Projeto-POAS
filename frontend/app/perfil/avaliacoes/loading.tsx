import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

export default function Loading() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main
        aria-busy="true"
        aria-label="Carregando avaliações"
        className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0"
      >
        <div className="h-10 w-64 animate-pulse rounded bg-surface-hover" />
        <div className="mt-6 space-y-4">
          <div className="h-32 animate-pulse rounded-xl bg-surface-hover" />
          <div className="h-32 animate-pulse rounded-xl bg-surface-hover" />
        </div>
      </main>
    </>
  );
}
