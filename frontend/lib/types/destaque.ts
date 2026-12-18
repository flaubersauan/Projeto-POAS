import type { ImagensConteudo, TipoConteudo } from "./conteudo";

export interface DestaqueConteudo {
  id: number;
  tipo: TipoConteudo;
  titulo: string;
  titulo_original: string;
  imagens: ImagensConteudo;
  media_avaliacoes: number;
  total_avaliacoes: number;
}

export type ConteudoCarrossel = Pick<
  DestaqueConteudo,
  "id" | "tipo" | "titulo" | "imagens"
> &
  Partial<Pick<DestaqueConteudo, "media_avaliacoes" | "total_avaliacoes">>;

export interface ConteudosPopularesInicial {
  data: ConteudoCarrossel[];
  page: number;
  totalPages: number;
  erro?: string;
}

export interface DestaquePagination {
  cursor: string | null;
  has_more: boolean;
}

export interface DestaquePage {
  data: DestaqueConteudo[];
  pagination: DestaquePagination;
}

export interface GetDestaquesParams {
  cursor?: string | null;
  limit?: number;
}
