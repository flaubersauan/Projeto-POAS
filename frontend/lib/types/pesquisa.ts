import type { TipoConteudo } from "./conteudo";

export interface ParametrosPesquisa {
  busca: string;
  tipo: TipoConteudo;
  page: number;
}

export interface ResultadosPesquisa<T> {
  data: T[];
  page: number;
  totalPages: number;
}
