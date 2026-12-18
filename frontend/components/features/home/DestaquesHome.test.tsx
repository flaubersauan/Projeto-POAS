import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import {
  getAnimesDestaque,
  getAnimesPopulares,
} from "../../../actions/anime";
import { getFilmesDestaque, getFilmesEmAlta } from "../../../actions/filme";
import { getSeriesDestaque, getSeriesEmAlta } from "../../../actions/serie";
import { TipoConteudo } from "../../../lib/types/conteudo";
import PaginaDestaquesServer from "../destaques/PaginaDestaquesServer";
import AnimesDestaque from "./AnimesDestaque";
import FilmesDestaque from "./FilmesDestaque";
import SeriesDestaque from "./SeriesDestaque";

vi.mock("../../../actions/anime", () => ({
  getAnimesDestaque: vi.fn(),
  getAnimesPopulares: vi.fn(),
}));
vi.mock("../../../actions/filme", () => ({
  getFilmesDestaque: vi.fn(),
  getFilmesEmAlta: vi.fn(),
}));
vi.mock("../../../actions/serie", () => ({
  getSeriesDestaque: vi.fn(),
  getSeriesEmAlta: vi.fn(),
}));
vi.mock("../../ui/Header", () => ({
  default: vi.fn(() => null),
  HeaderFallback: vi.fn(() => null),
}));

describe("fallback dos carrosséis da home", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("usa filmes em alta apenas quando o ranking não tem avaliações", async () => {
    vi.mocked(getFilmesDestaque).mockResolvedValue({
      success: true,
      status: 200,
      data: { data: [], pagination: { cursor: null, has_more: false } },
    });
    vi.mocked(getFilmesEmAlta).mockResolvedValue({
      success: true,
      status: 200,
      data: {
        data: [
          {
            id: 11,
            tipo: TipoConteudo.FILME,
            titulo: "Filme popular",
            imagens: { capa: "/filme.jpg", banner: null },
          },
        ],
        page: 1,
        totalPages: 1,
      },
    });

    const carousel = await FilmesDestaque();

    expect(getFilmesEmAlta).toHaveBeenCalledWith({ page: 1 });
    expect(carousel.props.title).toBe("Filmes em alta");
    expect(carousel.props.conteudos).toHaveLength(1);
    expect(carousel.props.conteudos[0]).not.toHaveProperty("media_avaliacoes");
  });

  it("não usa fallback popular quando há ranking de séries", async () => {
    vi.mocked(getSeriesDestaque).mockResolvedValue({
      success: true,
      status: 200,
      data: {
        data: [
          {
            id: 22,
            tipo: TipoConteudo.SERIE,
            titulo: "Série avaliada",
            titulo_original: "Rated series",
            imagens: { capa: "/serie.jpg", banner: null },
            media_avaliacoes: 4.5,
            total_avaliacoes: 5,
          },
        ],
        pagination: { cursor: null, has_more: false },
      },
    });

    const carousel = await SeriesDestaque();

    expect(getSeriesEmAlta).not.toHaveBeenCalled();
    expect(carousel.props.title).toBe("Séries mais bem avaliadas");
    expect(carousel.props.conteudos[0].media_avaliacoes).toBe(4.5);
  });

  it("usa animes populares quando o ranking não tem avaliações", async () => {
    vi.mocked(getAnimesDestaque).mockResolvedValue({
      success: true,
      status: 200,
      data: { data: [], pagination: { cursor: null, has_more: false } },
    });
    vi.mocked(getAnimesPopulares).mockResolvedValue({
      success: true,
      status: 200,
      data: {
        data: [
          {
            id: 33,
            tipo: TipoConteudo.ANIME,
            titulo: "Anime popular",
            imagens: { capa: "https://example.test/anime.jpg", banner: null },
          },
        ],
        page: 1,
        totalPages: 1,
      },
    });

    const carousel = await AnimesDestaque();

    expect(getAnimesPopulares).toHaveBeenCalledWith({ page: 1 });
    expect(carousel.props.title).toBe("Animes populares");
    expect(carousel.props.conteudos[0].titulo).toBe("Anime popular");
  });

  it("usa a lista popular nas páginas completas quando o ranking está vazio", async () => {
    const carregarFallback = vi.fn().mockResolvedValue({
      success: true,
      status: 200,
      data: {
        data: [
          {
            id: 44,
            tipo: TipoConteudo.FILME,
            titulo: "Filme em alta",
            imagens: { capa: "/filme.jpg", banner: null },
          },
        ],
        page: 1,
        totalPages: 2,
      },
    });

    const pagina = await PaginaDestaquesServer({
      title: "Filmes mais bem avaliados",
      tituloFallback: "Filmes em alta",
      tipo: TipoConteudo.FILME,
      carregar: vi.fn().mockResolvedValue({
        success: true,
        status: 200,
        data: {
          data: [],
          pagination: { cursor: null, has_more: false },
        },
      }),
      carregarFallback,
    });

    const elementos = pagina.props.children as ReactElement[];
    const main = elementos[1] as ReactElement<{ children: ReactElement[] }>;
    const conteudo = main.props.children;
    const titulo = conteudo[0] as ReactElement<{ children: string }>;
    const lista = conteudo[1] as ReactElement<{
      fallbackInicial: { data: { titulo: string }[] };
    }>;

    expect(carregarFallback).toHaveBeenCalledWith({ page: 1 });
    expect(titulo.props.children).toBe("Filmes em alta");
    expect(lista.props.fallbackInicial.data[0].titulo).toBe("Filme em alta");
  });
});
