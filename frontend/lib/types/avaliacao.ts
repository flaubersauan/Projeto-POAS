import type { CursorPage } from "@/lib/types/pagination";

export interface ResumoAvaliacoesDistribuicao {
  estrelas: number;
  quantidade: number;
}

export interface ResumoAvaliacoes {
  media: number | null;
  total: number;
  distribuicao: ResumoAvaliacoesDistribuicao[];
}

export interface EstadoUsuarioConteudo {
  favorito: boolean;
  assistido: boolean;
  avaliacao: AvaliacaoConteudoBase | null;
}

export interface AvaliacaoConteudoBase {
  id: number;
  estrelas: number;
  comentario: string | null;
  data_criacao: string;
  data_atualizacao: string | null;
}

export interface AvaliacaoPayload {
  estrelas: number;
  comentario: string | null;
}

export interface AvaliacaoConteudo extends AvaliacaoConteudoBase {
  usuario: {
    id: number;
    nome: string;
    foto_perfil_url: string | null;
  };
}

export type PaginaAvaliacoesConteudo = CursorPage<AvaliacaoConteudo>;
