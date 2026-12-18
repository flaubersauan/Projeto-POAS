"use server";

import axios, { isAxiosError } from "axios";
import { GET_DESTAQUES_URL } from "@/lib/routes/destaques";
import type { ActionResult } from "@/lib/types/action-result";
import type { BackendError } from "@/lib/types/error";
import type {
  DestaquePage,
  GetDestaquesParams,
} from "@/lib/types/destaque";
import type { TipoConteudo } from "@/lib/types/conteudo";

export async function getDestaques(
  tipo: TipoConteudo,
  params: GetDestaquesParams = {},
): Promise<ActionResult<DestaquePage>> {
  try {
    const response = await axios.get<DestaquePage>(
      GET_DESTAQUES_URL(tipo, params),
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar destaques",
      };
    }
    throw error;
  }
}
