"use client";

import useCarousel from "@/hooks/useCarousel";
import CarouselSection from "@/components/ui/CarouselSection";
import type { ConteudoCarrossel } from "@/lib/types/destaque";
import Link from "next/link";
import CardDestaque from "@/components/features/destaques/CardDestaque";


interface ConteudosCarouselProps {
  title: string;
  hrefVerMais: string;
  conteudos: ConteudoCarrossel[];
  erro?: string;
  emptyMessage?: string;
  textoVerMais?: string;
}


export default function ConteudosCarousel({
  title,
  hrefVerMais,
  conteudos,
  erro,
  emptyMessage,
  textoVerMais = "Ver mais",
}: ConteudosCarouselProps) {
  const {
    carouselRef,
    items,
    isLoading,
    canScrollPrevious,
    canScrollNext,
    scrollPrevious,
    scrollNext,
    handleAfterChange,
  } = useCarousel({
    initialItems: conteudos,
    getItemId: (conteudo) => conteudo.id,
  });

  return (
    <CarouselSection
      title={title}
      headerAction={
        <Link
          href={hrefVerMais}
          className="text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {textoVerMais}
        </Link>
      }
      items={items}
      getItemKey={(conteudo) => conteudo.id}
      carouselRef={carouselRef}
      isLoading={isLoading}
      canScrollPrevious={canScrollPrevious}
      canScrollNext={canScrollNext}
      onScrollPrevious={scrollPrevious}
      onScrollNext={scrollNext}
      onAfterChange={handleAfterChange}
      renderItem={(conteudo) => (
        <CardDestaque conteudo={conteudo} />
      )}
      error={erro}
      emptyMessage={emptyMessage ?? "Ainda não há conteúdos com pelo menos 5 avaliações."}
    />
  );
}
