import { API_URL } from "@/lib/routes/api";
import { TipoConteudo } from "@/lib/types/conteudo";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";

export const RECURSO_POR_TIPO: Record<TipoConteudo, string> = {
  [TipoConteudo.FILME]: "filmes",
  [TipoConteudo.SERIE]: "series",
  [TipoConteudo.ANIME]: "animes",
};

const getConteudoUrl = (tipo: TipoConteudo, id: number) =>
  `${API_URL}/${RECURSO_POR_TIPO[tipo]}/${id}`;

export const GET_CONTEUDO_URL = getConteudoUrl;

export const GET_RESUMO_AVALIACOES_URL = (tipo: TipoConteudo, id: number) =>
  `${getConteudoUrl(tipo, id)}/avaliacoes/resumo`;

export const GET_AVALIACOES_CONTEUDO_URL = (
  tipo: TipoConteudo,
  id: number,
  cursor: number,
  ordenacao: OrdenacaoPorData,
) =>
  `${getConteudoUrl(tipo, id)}/avaliacoes?cursor=${cursor}&ordenacao=${ordenacao}`;

export const GET_ESTADO_USUARIO_URL = (tipo: TipoConteudo, id: number) =>
  `${getConteudoUrl(tipo, id)}/meu-estado`;

export const POST_FAVORITO_URL = (tipo: TipoConteudo, id: number) =>
  `${getConteudoUrl(tipo, id)}/favoritos`;

export const POST_ASSISTIDO_URL = (tipo: TipoConteudo, id: number) =>
  `${getConteudoUrl(tipo, id)}/assistidos`;

export const POST_AVALIACAO_URL = (tipo: TipoConteudo, id: number) =>
  `${getConteudoUrl(tipo, id)}/avaliacoes`;

export const DELETE_FAVORITO_URL = POST_FAVORITO_URL;
export const DELETE_ASSISTIDO_URL = POST_ASSISTIDO_URL;
export const PATCH_AVALIACAO_URL = POST_AVALIACAO_URL;
export const DELETE_AVALIACAO_URL = POST_AVALIACAO_URL;
