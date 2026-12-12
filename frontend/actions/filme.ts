"use server";

import axios, { isAxiosError } from "axios";
import { GET_FILME_URL, GET_FILMES_EM_ALTA_URL, GET_FILMES_URL } from "@/lib/routes/filme";
import type { ResultadosPesquisa } from "@/lib/types/pesquisa";
import type { ActionResult } from "@/lib/types/action-result";
import type { FilmeListagem } from "@/lib/types/filme";
import type { TmdbPage } from "@/lib/types/pagination";
import type { BackendError } from "@/lib/types/error";
import type { Filme } from "@/lib/types/filme";

export async function getFilme(id: number): Promise<ActionResult<Filme>> {
  try {
    const response = await axios.get<Filme>(GET_FILME_URL(id));
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar filme",
      };
    }
    throw error;
  }
}

export async function getFilmesEmAlta(
  page: number,
): Promise<ActionResult<TmdbPage<FilmeListagem>>> {
  try {
    const response = await axios.get<TmdbPage<FilmeListagem>>(
      GET_FILMES_EM_ALTA_URL(page),
    );

    return {
      success: true,
      data: response.data,
      status: response.status,
    };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar filmes em alta",
      };
    }

    throw error;
  }
}

export async function getFilmes({
  busca,
  page,
}: {
  busca: string;
  page: number;
}): Promise<ActionResult<ResultadosPesquisa<FilmeListagem>>> {
  try {
    const response = await axios.get<TmdbPage<FilmeListagem>>(GET_FILMES_URL(busca, page));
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
        error: error.response?.data?.detail ?? "Erro ao pesquisar filmes",
      };
    }
    throw error;
  }
}