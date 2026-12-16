import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

export default function ConteudoDetalheLoading() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main
        aria-busy="true"
        className="max-w-375 mx-auto w-full space-y-6 px-5 py-8 2xl:px-0"
      >
        <div className="grid gap-6 rounded-xl bg-surface p-5 sm:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[190px_minmax(0,1fr)_250px]">
          <div className="mx-auto aspect-2/3 w-full max-w-48 animate-pulse rounded-lg bg-surface-hover sm:mx-0" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-surface-hover" />
            <div className="h-6 w-1/2 animate-pulse rounded bg-surface-hover" />
            <div className="h-24 animate-pulse rounded bg-surface-hover" />
            <div className="h-10 w-64 animate-pulse rounded bg-surface-hover" />
          </div>
          <div className="hidden space-y-4 xl:block">
            {Array.from({ length: 3 }, (_, indice) => (
              <div
                key={indice}
                className="h-10 animate-pulse rounded bg-surface-hover"
              />
            ))}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-80 animate-pulse rounded-xl bg-surface" />
          <div className="h-64 animate-pulse rounded-xl bg-surface" />
        </div>
      </main>
    </>
  );
}
