
import AnimesDestaque from "@/components/features/home/AnimesDestaque";
import FilmesDestaque from "@/components/features/home/FilmesDestaque";
import SeriesDestaque from "@/components/features/home/SeriesDestaque";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

export default async function HomePage() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="py-8 max-w-375 mx-auto w-full px-5 2xl:px-0">
        <h1 className="sr-only">Destaques de filmes, séries e animes</h1>
        <Suspense fallback={<DestaqueFallback title="Filmes em destaque" />}>
          <FilmesDestaque />
        </Suspense>
        <Suspense fallback={<DestaqueFallback title="Séries em destaque" />}>
          <SeriesDestaque />
        </Suspense>
        <Suspense fallback={<DestaqueFallback title="Animes em destaque" />}>
          <AnimesDestaque />
        </Suspense>
      </main>
    </>
  );
}

function DestaqueFallback({ title }: { title: string }) {
  return (
    <section aria-busy="true" aria-label={title} className="mx-auto max-w-375">
      <p className="py-8 text-center text-sm text-foreground-muted" role="status">
        Carregando {title.toLowerCase()}...
      </p>
    </section>
  );
}

export const dynamic = "force-dynamic";