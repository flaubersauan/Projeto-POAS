"use client";

import { Conteudo } from "@/lib/types/conteudo";
import { getConteudoHref, getConteudoTitulos } from "@/lib/utils";
import type { TipoConteudo } from "@/lib/types/conteudo";
import ImagemConteudo from "@/components/ui/ImagemConteudo";
import Link from "next/link";
import { useRef, type MouseEvent, type ReactNode } from "react";


interface CardConteudoProps<T extends Conteudo>{
  conteudo: T;
  exibirTituloAlternativo?: boolean;
  loading?: "eager" | "lazy";
  acao?: ReactNode;
  tipo?: TipoConteudo;
  href?: string;
}

export default function CardConteudo<T extends Conteudo>({ 
  conteudo,
  exibirTituloAlternativo = true,
  loading,
  acao,
  tipo,
  href,
}: CardConteudoProps<T>) {
  const { titulo, tituloAlternativo } = getConteudoTitulos(conteudo);
  const destino = href ?? (tipo ? getConteudoHref(tipo, conteudo.id) : undefined);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const movedAfterPointerDown = useRef(false);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (movedAfterPointerDown.current) {
      event.preventDefault();
      movedAfterPointerDown.current = false;
    }
  }

  return (
    <article
      className="select-none cursor-pointer group relative aspect-2/3 w-44 overflow-hidden rounded-xl bg-surface-border shadow-lg shadow-black/20"
      onPointerDown={(event) => {
        pointerStart.current = { x: event.clientX, y: event.clientY };
        movedAfterPointerDown.current = false;
      }}
      onPointerMove={(event) => {
        if (!pointerStart.current) return;
        if (
          Math.hypot(
            event.clientX - pointerStart.current.x,
            event.clientY - pointerStart.current.y,
          ) > 5
        ) {
          movedAfterPointerDown.current = true;
        }
      }}
      onPointerUp={() => {
        pointerStart.current = null;
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <ImagemConteudo
          src={conteudo.imagens.capa}
          alt={`Capa de ${titulo}`}
          loading={loading}
          fill
          sizes="176px"
          className="object-cover object-center transition-transform duration-300 group-hover:scale-105 group-focus-within:scale-105"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/65 group-focus-within:bg-black/65" />
      {destino && (
        <Link
          href={destino}
          aria-label={`Ver detalhes de ${titulo}`}
          onClick={handleClick}
          className="absolute inset-0 z-10"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 translate-y-3 p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
        <h3 className="font-sansation text-center text-sm font-bold leading-tight text-white sm:text-base lg:text-lg">
          {titulo}
        </h3>
        {exibirTituloAlternativo && (
          <p className="mt-1 text-center text-xs leading-tight text-white/70 sm:text-sm">
            {tituloAlternativo}
          </p>
        )}
      </div>
      {acao && (
        <div className="absolute right-2 top-2 z-20 opacity-0 pointer-coarse:opacity-100 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
          {acao}
        </div>
      )}
    </article>
  );
}