import { getConteudoTitulos } from "@/lib/utils";
import type { Anime } from "@/lib/types/anime";
import type { Filme } from "@/lib/types/filme";
import type { Serie } from "@/lib/types/serie";
import { TipoConteudo } from "@/lib/types/conteudo";
import {
  HiCalendarDays,
  HiClock,
  HiFilm,
  HiTag,
  HiTv,
} from "react-icons/hi2";
import type { IconType } from "react-icons";

type ConteudoDetalheRaw = Filme | Serie | Anime;

export interface InformacaoConteudo {
  rotulo: string;
  valor: string;
  icone: IconType;
}

export interface TemporadaDetalhe {
  id: number;
  nome: string;
  episodios: number;
  data: string | null;
  capa: string | null;
}

export interface ConteudoDetalheExibicao {
  tipo: TipoConteudo;
  titulo: string;
  tituloAlternativo?: string;
  capa: string | null;
  descricao: string | null;
  generos: string[];
  selos: string[];
  categorias: string[];
  informacoes: InformacaoConteudo[];
  temporadas: TemporadaDetalhe[];
}

export function formatarDataConteudo(valor: string | null | undefined): string | null {
  if (!valor?.trim()) return null;

  const data = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(valor)
      ? `${valor}T00:00:00Z`
      : valor,
  );
  if (Number.isNaN(data.getTime())) return null;

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(data);
}

function ano(valor: string | null | undefined): string | null {
  const resultado = valor?.match(/^\d{4}/)?.[0];
  return resultado || null;
}

function informacao(
  rotulo: string,
  valor: string | number | null | undefined,
  icone: IconType,
): InformacaoConteudo | null {
  if (valor === null || valor === undefined || String(valor).trim() === "") {
    return null;
  }
  return { rotulo, valor: String(valor), icone };
}

export function normalizarConteudoDetalhe(
  conteudo: ConteudoDetalheRaw,
): ConteudoDetalheExibicao {
  const titulos = getConteudoTitulos(conteudo);
  const generos = conteudo.generos
    .map((genero) => genero.nome.trim())
    .filter(Boolean);

  if ("titulo_canonico" in conteudo) {
    const inicio = ano(conteudo.data_inicio);
    const fim = ano(conteudo.data_fim);
    const periodo = inicio ? `${inicio}${fim && fim !== inicio ? ` – ${fim}` : ""}` : null;
    const informacoes = [
      informacao("Início", formatarDataConteudo(conteudo.data_inicio), HiCalendarDays),
      informacao("Fim", formatarDataConteudo(conteudo.data_fim), HiCalendarDays),
      conteudo.duracao_episodios && conteudo.duracao_episodios > 0
        ? informacao("Duração por episódio", `${conteudo.duracao_episodios} min`, HiClock)
        : null,
      conteudo.quantidade_episodios !== null
        ? informacao("Episódios", conteudo.quantidade_episodios, HiTv)
        : null,
      informacao("Situação", conteudo.status, HiTag),
    ].filter((item): item is InformacaoConteudo => item !== null);

    return {
      tipo: TipoConteudo.ANIME,
      ...titulos,
      capa: conteudo.imagens.capa,
      descricao: conteudo.descricao,
      generos,
      selos: [
        "Anime",
        ...(periodo ? [periodo] : []),
        ...generos,
      ],
      categorias: conteudo.categorias
        .map((categoria) => categoria.nome.trim())
        .filter(Boolean),
      informacoes,
      temporadas: [],
    };
  }

  if ("temporadas" in conteudo) {
    const inicio = ano(conteudo.data_lancamento);
    const duracoes = conteudo.duracao_episodios
      .filter((duracao) => duracao > 0)
      .map((duracao) => `${duracao} min`);
    const informacoes = [
      informacao("Lançamento", formatarDataConteudo(conteudo.data_lancamento), HiCalendarDays),
      duracoes.length
        ? informacao("Duração por episódio", duracoes.join(", "), HiClock)
        : null,
      informacao("Episódios", conteudo.quantidade_episodios, HiTv),
      informacao("Temporadas", conteudo.quantidade_temporadas, HiFilm),
      informacao("Situação", conteudo.status, HiTag),
    ].filter((item): item is InformacaoConteudo => item !== null);

    return {
      tipo: TipoConteudo.SERIE,
      ...titulos,
      capa: conteudo.imagens.capa,
      descricao: conteudo.descricao,
      generos,
      selos: ["Série", ...(inicio ? [inicio] : []), ...generos],
      categorias: [],
      informacoes,
      temporadas: conteudo.temporadas.map((temporada) => ({
        id: temporada.id,
        nome: temporada.nome,
        episodios: temporada.quantidade_episodios,
        data: formatarDataConteudo(temporada.data_lancamento),
        capa: temporada.capa,
      })),
    };
  }

  const informacoes = [
    informacao("Lançamento", formatarDataConteudo(conteudo.data_lancamento), HiCalendarDays),
    conteudo.duracao_minutos > 0
      ? informacao("Duração", `${conteudo.duracao_minutos} min`, HiClock)
      : null,
    informacao("Situação", conteudo.status, HiTag),
  ].filter((item): item is InformacaoConteudo => item !== null);

  return {
    tipo: TipoConteudo.FILME,
    ...titulos,
    capa: conteudo.imagens.capa,
    descricao: conteudo.descricao,
    generos,
    selos: [
      "Filme",
      ...(ano(conteudo.data_lancamento) ? [ano(conteudo.data_lancamento)!] : []),
      ...generos,
    ],
    categorias: [],
    informacoes,
    temporadas: [],
  };
}
