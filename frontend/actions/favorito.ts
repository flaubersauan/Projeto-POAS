"use server";

import axios, { isAxiosError } from "axios";
import { getAuthHeader } from "@/lib/auth";
import { DELETE_FAVORITO_URL, POST_FAVORITO_URL } from "@/lib/routes/conteudo";
import type { ActionResult } from "@/lib/types/action-result";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { BackendError } from "@/lib/types/error";

export async function postFavorito(
  tipo: TipoConteudo,
  id: number,
): Promise<ActionResult> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.post(POST_FAVORITO_URL(tipo, id), undefined, {
      headers,
    });
    return { success: true, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao adicionar favorito",
      };
    }
    throw error;
  }
}

export async function deleteFavorito(
  tipo: TipoConteudo,
  id: number,
): Promise<ActionResult> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.delete(DELETE_FAVORITO_URL(tipo, id), { headers });

    return {
      success: true,
      status: response.status,
    };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao remover favorito",
      };
    }

    throw error;
  }
}
