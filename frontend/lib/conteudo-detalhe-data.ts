import { getAnime } from "@/actions/anime";
import { getFilme } from "@/actions/filme";
import { getSerie } from "@/actions/serie";
import type { ActionResult } from "@/lib/types/action-result";
import type { Anime } from "@/lib/types/anime";
import type { Filme } from "@/lib/types/filme";
import type { Serie } from "@/lib/types/serie";
import { TipoConteudo } from "@/lib/types/conteudo";
import { cache } from "react";

export type ConteudoDetalheRaw = Filme | Serie | Anime;

export const getConteudoDetalheCacheado = cache(
  async (
    tipo: TipoConteudo,
    id: number,
  ): Promise<ActionResult<ConteudoDetalheRaw>> => {
    switch (tipo) {
      case TipoConteudo.FILME:
        return getFilme(id);
      case TipoConteudo.SERIE:
        return getSerie(id);
      case TipoConteudo.ANIME:
        return getAnime(id);
    }
  },
);

export function validarIdConteudo(valor: string): number | null {
  if (!/^[1-9]\d*$/.test(valor)) return null;
  const id = Number(valor);
  return Number.isSafeInteger(id) ? id : null;
}
