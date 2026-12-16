"use server";

import axios, { isAxiosError } from "axios";
import { GET_ANIME_URL, GET_ANIMES_URL } from "@/lib/routes/anime";
import type { ActionResult } from "@/lib/types/action-result";
import type { Anime } from "@/lib/types/anime";
import type { BackendError } from "@/lib/types/error";
import type { KitsuPage } from "@/lib/types/pagination";
import type { ResultadosPesquisa } from "@/lib/types/pesquisa";

export async function getAnime(id: number): Promise<ActionResult<Anime>> {
  try {
    const response = await axios.get<Anime>(GET_ANIME_URL(id));
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar anime",
      };
    }
    throw error;
  }
}

export async function getAnimes({
  busca,
  page,
}: {
  busca: string;
  page: number;
}): Promise<ActionResult<ResultadosPesquisa<Anime>>> {
  try {
    const response = await axios.get<KitsuPage>(GET_ANIMES_URL(busca, page));
    return {
      success: true,
      status: response.status,
      data: {
        data: response.data.data,
        page: response.data.pagination.page,
        totalPages: response.data.pagination.total_pages,
      },
    };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao pesquisar animes",
      };
    }
    throw error;
  }
}
