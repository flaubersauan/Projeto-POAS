import { API_URL } from "./api";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { GetDestaquesParams } from "@/lib/types/destaque";

const ROTAS_POR_TIPO: Record<TipoConteudo, string> = {
  anime: "animes",
  filme: "filmes",
  serie: "series",
};

export function GET_DESTAQUES_URL(
  tipo: TipoConteudo,
  { cursor, limit = 20 }: GetDestaquesParams = {},
) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return `${API_URL}/${ROTAS_POR_TIPO[tipo]}/destaques?${params}`;
}
