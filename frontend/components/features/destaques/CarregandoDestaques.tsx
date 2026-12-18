import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

export default function CarregandoDestaques() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main
        aria-busy="true"
        aria-label="Carregando ranking"
        className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0"
      >
        <div className="h-10 w-72 animate-pulse rounded bg-surface-hover" />
        <div className="mt-6 grid grid-cols-2 justify-items-center gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => (
            <div
              key={index}
              className="aspect-2/3 w-44 animate-pulse rounded-xl bg-surface-hover"
            />
          ))}
        </div>
      </main>
    </>
  );
}
