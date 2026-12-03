import { API_URL } from "./api";
import { TipoConteudo } from "@/lib/types/conteudo";

const RECURSOS_FAVORITO: Record<TipoConteudo, string> = {
  [TipoConteudo.FILME]: "filmes",
  [TipoConteudo.SERIE]: "series",
  [TipoConteudo.ANIME]: "animes",
};

export const DELETE_FAVORITO_URL = (tipo: TipoConteudo, id: number) =>
  `${API_URL}/${RECURSOS_FAVORITO[tipo]}/${id}/favoritos`;
