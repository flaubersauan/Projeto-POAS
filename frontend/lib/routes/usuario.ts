import { API_URL } from "./api";

// crud de usuário
export const GET_USUARIOS_URL = () => `${API_URL}/usuarios`;
export const GET_USUARIO_URL = (id: number) => `${API_URL}/usuarios/${id}`;
export const GET_GENEROS_PERFIL_URL = () => `${API_URL}/usuarios/generos`;
export const POST_USUARIO_URL = () => `${API_URL}/usuarios`;
export const DELETE_USUARIO_URL = () => `${API_URL}/usuarios`;
export const PATCH_USUARIO_URL = () => `${API_URL}/usuarios`;
export const PATCH_FOTO_PERFIL_USUARIO_URL = () => `${API_URL}/usuarios/foto-perfil`;

export const GET_FAVORITOS_USUARIO_URL = (id: number) =>
    `${API_URL}/usuarios/${id}/favoritos`;
export const GET_ASSISTIDOS_USUARIO_URL = (id: number) =>
    `${API_URL}/usuarios/${id}/assistidos`;
export const GET_AVALIACOES_USUARIO_URL = (id: number) =>
    `${API_URL}/usuarios/${id}/avaliacoes`;

export const GET_FAVORITOS_USUARIO_AUTENTICADO = () => `${API_URL}/usuarios/favoritos`;
export const GET_ASSISTIDOS_USUARIO_AUTENTICADO = () => `${API_URL}/usuarios/assistidos`;
export const GET_AVALIACOES_USUARIO_AUTENTICADO = () => `${API_URL}/usuarios/avaliacoes`;