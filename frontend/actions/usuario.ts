"use server";

import { clearAuthCookies, getAuthHeader } from "@/lib/auth";
import {
  DELETE_USUARIO_URL,
  GET_ASSISTIDOS_USUARIO_AUTENTICADO,
  GET_ASSISTIDOS_USUARIO_URL,
  GET_AVALIACOES_USUARIO_URL,
  GET_FAVORITOS_USUARIO_AUTENTICADO,
  GET_FAVORITOS_USUARIO_URL,
  GET_GENEROS_PERFIL_URL,
  GET_USUARIO_URL,
  GET_USUARIOS_URL,
  PATCH_FOTO_PERFIL_USUARIO_URL,
  PATCH_USUARIO_URL,
  POST_USUARIO_URL,
} from "@/lib/routes/usuario";
import type { ActionResult } from "@/lib/types/action-result";
import type { GetAssistidosUsuarioBody, GetAssistidosUsuarioResponse } from "@/lib/types/assistidos";
import type { GetAvaliacoesUsuarioParams, PaginaAvaliacoesUsuario } from "@/lib/types/avaliacao";
import type { GetFavoritosUsuarioBody, GetFavoritosUsuarioResponse } from "@/lib/types/favoritos";
import type { BackendError, BackendValidationError } from "@/lib/types/error";
import type {
  CreateUsuarioBody,
  CreateUsuarioResponse,
  GeneroPerfil,
  GetUsuariosBody,
  GetUsuariosResponse,
  Usuario,
  UsuarioPublico,
  UsuarioUpdateBody,
} from "@/lib/types/usuario";
import axios, { isAxiosError } from "axios";

export async function getUsuarios(
  params?: GetUsuariosBody,
): Promise<ActionResult<GetUsuariosResponse>> {
  try {
    const response = await axios.get<GetUsuariosResponse>(GET_USUARIOS_URL(), {
      params,
    });
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar usuários",
      };
    }
    throw error;
  }
}

export async function getUsuario(id: number): Promise<ActionResult<UsuarioPublico>> {
  try {
    const response = await axios.get<UsuarioPublico>(GET_USUARIO_URL(id));
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar perfil",
      };
    }
    throw error;
  }
}

export async function getGenerosPerfil(): Promise<ActionResult<GeneroPerfil[]>> {
  try {
    const response = await axios.get<GeneroPerfil[]>(GET_GENEROS_PERFIL_URL());
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar gêneros",
      };
    }
    throw error;
  }
}

export async function postCreateUsuario(
  data: CreateUsuarioBody,
): Promise<ActionResult<CreateUsuarioResponse>> {
  try {
    const response = await axios.post<CreateUsuarioResponse>(
      POST_USUARIO_URL(),
      data,
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError | BackendValidationError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao cadastrar usuário",
      };
    }
    throw error;
  }
}

export async function getFavoritosUsuario(
  params?: GetFavoritosUsuarioBody,
): Promise<ActionResult<GetFavoritosUsuarioResponse>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.get<GetFavoritosUsuarioResponse>(
      GET_FAVORITOS_USUARIO_AUTENTICADO(),
      { params, headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error:
          error.response?.data?.detail ??
          "Erro ao buscar favoritos do usuário",
      };
    }
    throw error;
  }
}

export async function getAssistidosUsuario(
  params?: GetAssistidosUsuarioBody,
): Promise<ActionResult<GetAssistidosUsuarioResponse>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.get<GetAssistidosUsuarioResponse>(
      GET_ASSISTIDOS_USUARIO_AUTENTICADO(),
      { params, headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error:
          error.response?.data?.detail ??
          "Erro ao buscar conteúdos assistidos do usuário",
      };
    }
    throw error;
  }
}

export async function getFavoritosUsuarioPublico(
  id: number,
  params?: GetFavoritosUsuarioBody,
): Promise<ActionResult<GetFavoritosUsuarioResponse>> {
  try {
    const response = await axios.get<GetFavoritosUsuarioResponse>(
      GET_FAVORITOS_USUARIO_URL(id),
      { params },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar favoritos",
      };
    }
    throw error;
  }
}

export async function getAssistidosUsuarioPublico(
  id: number,
  params?: GetAssistidosUsuarioBody,
): Promise<ActionResult<GetAssistidosUsuarioResponse>> {
  try {
    const response = await axios.get<GetAssistidosUsuarioResponse>(
      GET_ASSISTIDOS_USUARIO_URL(id),
      { params },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao buscar assistidos",
      };
    }
    throw error;
  }
}

export async function getAvaliacoesUsuario(
  id: number,
  params?: GetAvaliacoesUsuarioParams,
): Promise<ActionResult<PaginaAvaliacoesUsuario>> {
  try {
    const response = await axios.get<PaginaAvaliacoesUsuario>(
      GET_AVALIACOES_USUARIO_URL(id),
      { params },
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

export async function patchUsuario(
  data: UsuarioUpdateBody,
): Promise<ActionResult<Usuario>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.patch<Usuario>(PATCH_USUARIO_URL(), data, {
      headers,
    });
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError | BackendValidationError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao atualizar perfil",
      };
    }
    throw error;
  }
}

export async function patchFotoPerfil(
  data: FormData,
): Promise<ActionResult<Usuario>> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.patch<Usuario>(
      PATCH_FOTO_PERFIL_USUARIO_URL(),
      data,
      { headers },
    );
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError | BackendValidationError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error:
          error.response?.data?.detail ??
          "Erro ao atualizar foto de perfil",
      };
    }
    throw error;
  }
}

export async function deleteUsuario(): Promise<ActionResult> {
  try {
    const headers = await getAuthHeader();
    const response = await axios.delete(DELETE_USUARIO_URL(), { headers });
    await clearAuthCookies();
    return { success: true, status: response.status };
  } catch (error) {
    if (isAxiosError<BackendError>(error)) {
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.detail ?? "Erro ao excluir conta",
      };
    }
    throw error;
  }
}
