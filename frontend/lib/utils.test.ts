import { describe, expect, it } from "vitest";
import {
  cn,
  formatActionError,
  getConteudoHref,
  getConteudoTitulos,
  parseOrdenacao,
  parseTipo,
} from "@/lib/utils";
import { TipoConteudo, type Conteudo } from "@/lib/types/conteudo";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { StatusAnime } from "@/lib/types/anime";

describe("utilitários compartilhados", () => {
  it("combina classes e resolve erros do backend", () => {
    expect(cn("px-2 text-sm", "px-4")).toBe("text-sm px-4");
    expect(formatActionError("Falha")).toBe("Falha");
    expect(
      formatActionError([
        { type: "value_error", loc: ["nome"], msg: "Nome inválido" },
        { type: "value_error", loc: ["email"], msg: "Email inválido" },
      ]),
    ).toBe("Nome inválido Email inválido");
  });

  it("interpreta filtros de tipo e ordenação com defaults seguros", () => {
    expect(parseTipo(TipoConteudo.SERIE)).toBe(TipoConteudo.SERIE);
    expect(parseTipo(["filme"])).toBeUndefined();
    expect(parseTipo("inválido")).toBeUndefined();
    expect(parseOrdenacao("antigos")).toBe(OrdenacaoPorData.ANTIGOS);
    expect(parseOrdenacao("inválido")).toBe(OrdenacaoPorData.RECENTES);
  });

  it("monta links de detalhe e títulos para TMDB e Kitsu", () => {
    expect(getConteudoHref(TipoConteudo.FILME, 12)).toBe("/filmes/12");
    expect(getConteudoHref(TipoConteudo.SERIE, 13)).toBe("/series/13");
    expect(getConteudoHref(TipoConteudo.ANIME, 14)).toBe("/animes/14");

    const filme: Conteudo = {
      id: 12,
      titulo: "Filme",
      titulo_original: "Original",
      idioma_original: "en",
      descricao: null,
      data_lancamento: null,
      imagens: { capa: null, banner: null },
      generos_ids: [],
    };
    const anime: Conteudo = {
      id: 14,
      titulos: { en_jp: "Alternative" },
      titulo_canonico: "Anime",
      descricao: null,
      status: StatusAnime.DESCONHECIDO,
      data_inicio: null,
      data_fim: null,
      quantidade_episodios: null,
      duracao_episodios: null,
      imagens: { capa: null, banner: null },
      generos: [],
      categorias: [],
    };

    expect(getConteudoTitulos(filme)).toEqual({
      titulo: "Filme",
      tituloAlternativo: "Original",
    });
    expect(getConteudoTitulos(anime)).toEqual({
      titulo: "Anime",
      tituloAlternativo: "Alternative",
    });
  });
});
