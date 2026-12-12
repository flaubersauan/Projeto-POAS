"use server";

import axios, { isAxiosError } from "axios";
import { getAuthHeader } from "@/lib/auth";
import { GET_ESTADO_USUARIO_URL } from "@/lib/routes/conteudo";
import type { ActionResult } from "@/lib/types/action-result";
import type { EstadoUsuarioConteudo } from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { BackendError } from "@/lib/types/error";

const ESTADO_VAZIO: EstadoUsuarioConteudo = {
  favorito: false,
  assistido: false,
  avaliacao: null,
};

export async function getEstadoUsuario(
  tipo: TipoConteudo,
  id: number,
): Promise<ActionResult<EstadoUsuarioConteudo>> {
  try {
    const headers = await getAuthHeader();
    if (!headers) {
      return { success: true, data: ESTADO_VAZIO, status: 401 };
    }
    const response = await axios.get<EstadoUsuarioConteudo>(
      GET_ESTADO_USUARIO_URL(tipo, id),
      { headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      if (error.response?.status === 401) {
        return { success: true, data: ESTADO_VAZIO, status: 401 };
      }
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar estado do conteúdo",
      };
    }
    throw error;
  }
}
