import { TipoConteudo } from "@/lib/types/conteudo";
import { API_URL } from "./api";

const RECURSOS_ASSISTIDO: Record<TipoConteudo, string> = {
  [TipoConteudo.FILME]: "filmes",
  [TipoConteudo.SERIE]: "series",
  [TipoConteudo.ANIME]: "animes",
};

export const DELETE_ASSISTIDO_URL = (tipo: TipoConteudo, id: number) =>
  `${API_URL}/${RECURSOS_ASSISTIDO[tipo]}/${id}/assistidos`;
