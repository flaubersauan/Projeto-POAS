"use server";

import axios, { isAxiosError } from "axios";
import { GET_AVALIACOES_CONTEUDO_URL, GET_RESUMO_AVALIACOES_URL } from "@/lib/routes/conteudo";
import type { ActionResult } from "@/lib/types/action-result";
import type { AvaliacaoConteudo, ResumoAvaliacoes } from "@/lib/types/avaliacao";
import type { BackendError } from "@/lib/types/error";
import type { CursorPage } from "@/lib/types/pagination";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { OrdenacaoPorData } from "@/lib/types/ordenacao";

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
