"use server";

import axios, { isAxiosError } from "axios";
import {
  DELETE_AVALIACAO_URL,
  GET_AVALIACOES_CONTEUDO_URL,
  GET_RESUMO_AVALIACOES_URL,
  PATCH_AVALIACAO_URL,
  POST_AVALIACAO_URL,
} from "@/lib/routes/conteudo";
import type { ActionResult } from "@/lib/types/action-result";
import type {
  AvaliacaoConteudo,
  AvaliacaoConteudoBase,
  AvaliacaoPayload,
  ResumoAvaliacoes,
} from "@/lib/types/avaliacao";
import type { BackendError } from "@/lib/types/error";
import type { CursorPage } from "@/lib/types/pagination";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { getAuthHeader } from "@/lib/auth";

export async function getResumoAvaliacoes(
  tipo: TipoConteudo,
  id: number,
): Promise<ActionResult<ResumoAvaliacoes>> {
  try {
    const response = await axios.get<ResumoAvaliacoes>(
      GET_RESUMO_AVALIACOES_URL(tipo, id),
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar avaliação geral",
      };
    }
    throw error;
  }
}

export async function getAvaliacoesConteudo(
  tipo: TipoConteudo,
  id: number,
  { cursor = 0, ordenacao }: { cursor?: number; ordenacao: OrdenacaoPorData },
): Promise<ActionResult<CursorPage<AvaliacaoConteudo>>> {
  try {
    const response = await axios.get<CursorPage<AvaliacaoConteudo>>(
      GET_AVALIACOES_CONTEUDO_URL(tipo, id, cursor, ordenacao),
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar avaliações",
      };
    }
    throw error;
  }
}

export async function postAvaliacao(
  tipo: TipoConteudo,
  id: number,
  payload: AvaliacaoPayload,
): Promise<ActionResult<AvaliacaoConteudoBase>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.post<AvaliacaoConteudoBase>(
      POST_AVALIACAO_URL(tipo, id),
      {
        estrelas: payload.estrelas,
        comentario: payload.comentario?.trim() || null,
      },
      { headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao enviar avaliação",
      };
    }
    throw error;
  }
}

export async function patchAvaliacao(
  tipo: TipoConteudo,
  id: number,
  payload: AvaliacaoPayload,
): Promise<ActionResult<AvaliacaoConteudoBase>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.patch<AvaliacaoConteudoBase>(
      PATCH_AVALIACAO_URL(tipo, id),
      {
        estrelas: payload.estrelas,
        comentario: payload.comentario?.trim() || null,
      },
      { headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao atualizar avaliação",
      };
    }
    throw error;
  }
}

export async function deleteAvaliacao(
  tipo: TipoConteudo,
  id: number,
): Promise<ActionResult> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.delete(DELETE_AVALIACAO_URL(tipo, id), {
      headers,
    });
    return { success: true, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao remover avaliação",
      };
    }
    throw error;
  }
}
