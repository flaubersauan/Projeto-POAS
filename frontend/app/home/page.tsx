
import FilmesEmAlta from "@/components/features/home/FilmesEmAlta";
import SeriesEmAlta from "@/components/features/home/SeriesEmAlta";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";

export default async function HomePage() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="py-8 max-w-375 mx-auto w-full px-5 2xl:px-0">
        <FilmesEmAlta />
        <SeriesEmAlta />
      </main>
    </>
  );
}

export const dynamic = "force-dynamic";