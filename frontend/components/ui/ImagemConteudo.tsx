"use client";

import { isHostImagemPermitido } from "@/lib/imagens";
import Image from "next/image";
import { useState } from "react";
import { HiFilm } from "react-icons/hi2";

interface ImagemConteudoProps {
  src: string | null;
  alt: string;
  fill?: boolean;
  sizes?: string;
  loading?: "eager" | "lazy";
  priority?: boolean;
  className?: string;
  width?: number;
  height?: number;
}

// As URLs externas do Kitsu ficam no cache e podem expirar ou ficar indisponíveis;
// o onError mostra o fallback até a referência ser sincronizada novamente.
export default function ImagemConteudo({
  src,
  alt,
  fill,
  sizes,
  loading,
  priority,
  className,
  width,
  height,
}: ImagemConteudoProps) {
  const [erroSrc, setErroSrc] = useState<string | null>(null);
  const erro = Boolean(src && erroSrc === src);

  if (!src || erro || !isHostImagemPermitido(src)) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-hover text-foreground-muted">
        <HiFilm aria-hidden="true" className="size-10" />
        <span className="px-2 text-center text-xs">Capa indisponível</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      sizes={sizes}
      loading={loading}
      priority={priority}
      className={className}
      onError={() => setErroSrc(src)}
    />
  );
}