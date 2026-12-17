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
        aria-label="Carregando perfil"
        className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0"
      >
        <div className="h-52 animate-pulse rounded-2xl bg-surface-hover" />
        <div className="mt-8 h-12 animate-pulse rounded-lg bg-surface-hover" />
      </main>
    </>
  );
}
