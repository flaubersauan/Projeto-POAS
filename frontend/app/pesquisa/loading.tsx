import { Suspense } from "react";
import Header, { HeaderFallback } from "@/components/ui/Header";

export default function Loading() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <h1 className="my-2 border-b border-surface-border pb-2 text-2xl font-bold">Pesquisar</h1>
        <div className="grid grid-cols-2 justify-items-center gap-5 pt-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, indice) => (
            <div key={indice} className="aspect-2/3 w-44 animate-pulse rounded-xl bg-surface-border" />
          ))}
        </div>
      </main>
    </>
  );
}
