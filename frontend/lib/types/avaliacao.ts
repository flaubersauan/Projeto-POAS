import type { CursorPage } from "@/lib/types/pagination";
import type { ImagensConteudo, TipoConteudo } from "@/lib/types/conteudo";
import type { OrdenacaoPorData } from "@/lib/types/ordenacao";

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

export interface AvaliacaoUsuario extends AvaliacaoConteudoBase {
  conteudo: {
    id: number;
    tipo: TipoConteudo;
    titulo: string;
    imagens: ImagensConteudo;
  };
}

export interface GetAvaliacoesUsuarioParams {
  cursor?: number;
  limit?: number;
  tipo?: TipoConteudo;
  ordenacao?: OrdenacaoPorData;
}

export type PaginaAvaliacoesUsuario = CursorPage<AvaliacaoUsuario>;
