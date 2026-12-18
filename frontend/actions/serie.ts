"use server";

import axios, { isAxiosError } from "axios";
import type { ActionResult } from "@/lib/types/action-result";
import type { TmdbPage } from "@/lib/types/pagination";
import type { BackendError } from "@/lib/types/error";
import {
  GET_SERIE_URL,
  GET_SERIES_EM_ALTA_URL,
  GET_SERIES_URL,
} from "@/lib/routes/serie";
import type { ResultadosPesquisa } from "@/lib/types/pesquisa";
import type { SerieListagem } from "@/lib/types/serie";
import type { Serie } from "@/lib/types/serie";
import { getDestaques } from "@/actions/destaques";
import type {
  ConteudoCarrossel,
  GetDestaquesParams,
} from "@/lib/types/destaque";
import { TipoConteudo } from "@/lib/types/conteudo";

export async function getSerie(id: number): Promise<ActionResult<Serie>> {
  try {
    const response = await axios.get<Serie>(GET_SERIE_URL(id));
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar série",
      };
    }
    throw error;
  }
}

export async function getSeriesDestaque(params: GetDestaquesParams = {}) {
  return getDestaques(TipoConteudo.SERIE, params);
}

export async function getSeriesEmAlta({
  page,
}: {
  page: number;
}): Promise<ActionResult<ResultadosPesquisa<ConteudoCarrossel>>> {
  try {
    const response = await axios.get<TmdbPage<SerieListagem>>(
      GET_SERIES_EM_ALTA_URL(page),
    );
    return {
      success: true,
      status: response.status,
      data: {
        data: response.data.data.map((serie) => ({
          id: serie.id,
          tipo: TipoConteudo.SERIE,
          titulo: serie.titulo,
          imagens: serie.imagens,
        })),
        page: response.data.pagination.page,
        totalPages: Math.min(response.data.pagination.total_pages, 500),
      },
    };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar séries em alta",
      };
    }
    throw error;
  }
}

export async function getSeries({
  busca,
  page,
}: {
  busca: string;
  page: number;
}): Promise<ActionResult<ResultadosPesquisa<SerieListagem>>> {
  try {
    const response = await axios.get<TmdbPage<SerieListagem>>(GET_SERIES_URL(busca, page));
    return {
      success: true,
      status: response.status,
      data: {
        data: response.data.data,
        page: response.data.pagination.page,
        totalPages: Math.min(response.data.pagination.total_pages, 500),
      },
    };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao pesquisar séries",
      };
    }
    throw error;
  }
}