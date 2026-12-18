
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
        <FilmesDestaque />
        <SeriesDestaque />
        <AnimesDestaque />
      </main>
    </>
  );
}

export const dynamic = "force-dynamic";