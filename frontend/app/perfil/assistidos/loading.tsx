import { Suspense } from "react";
import Header, { HeaderFallback } from "@/components/ui/Header";

export default function Loading() {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="max-w-375 mx-auto w-full py-8 px-5 2xl:px-0">
        <h1 className="text-2xl my-2 font-bold border-b border-surface-border pb-2">
          Assistidos
        </h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 justify-items-center gap-5 pt-6">
          {Array.from({ length: 10 }, (_, skeletonIndex) => (
            <div
              key={skeletonIndex}
              className="aspect-2/3 w-44 bg-surface-border animate-pulse"
            />
          ))}
        </div>
      </main>
    </>
  );
}
