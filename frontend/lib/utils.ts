import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Conteudo, ConteudoTitulos, TipoConteudo } from "./types/conteudo";
import type { ItemError } from "./types/error";
import { OrdenacaoPorData } from "./types/ordenacao";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatActionError(error: string | ItemError[]): string {
  return typeof error === "string" ? error : error.map((item) => item.msg).join(" ");
}

export function parseTipo(value?: string | string[]): TipoConteudo | undefined {
  if (typeof value !== "string") return undefined;
  return Object.values(TipoConteudo).find((tipo) => tipo === value);
}

export function parseOrdenacao(value?: string | string[]): OrdenacaoPorData {
  if (typeof value !== "string") return OrdenacaoPorData.RECENTES;
  return Object.values(OrdenacaoPorData).find((ordenacao) => ordenacao === value)
    ?? OrdenacaoPorData.RECENTES;
}

export function getConteudoHref(tipo: TipoConteudo, id: number): string {
  if (tipo === TipoConteudo.FILME) return `/filmes/${id}`;
  if (tipo === TipoConteudo.SERIE) return `/series/${id}`;
  return `/animes/${id}`;
}

export function getConteudoTitulos(conteudo: Conteudo): ConteudoTitulos {
  // Anime
  if ("titulo_canonico" in conteudo) {
    return {
      titulo: conteudo.titulo_canonico,
      tituloAlternativo: conteudo.titulos.en_jp || undefined
    }
  }
  // Série ou Filme
  const titulo = conteudo.titulo || conteudo.titulo_original
  return {
    titulo: titulo,
    tituloAlternativo: 
      conteudo.titulo_original !== titulo
      ? conteudo.titulo_original
      : undefined
  }
}