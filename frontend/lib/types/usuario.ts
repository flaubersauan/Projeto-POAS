import { CursorPagination } from "./pagination"

export interface GeneroPerfil {
    id: string;
    nome: string;
}

export interface UsuarioPublico {
    id: number;
    nome: string;
    foto_perfil_url: string | null;
    data_criacao: string;
    sobre_mim: string | null;
    generos_favoritos: GeneroPerfil[];
}

export interface Usuario extends UsuarioPublico {
    email: string;
}

export interface GetUsuariosBody {
    limit?: number;
    cursor?: number;
    busca?: string;
}

export interface GetUsuariosResponse {
    data: UsuarioPublico[];
    pagination: CursorPagination;
}

export interface CreateUsuarioBody {
    nome: string;
    email: string;
    senha: string;
}

export type CreateUsuarioResponse = Usuario;

export interface UsuarioUpdateBody {
    nome?: string;
    email?: string;
    senha?: string;
    senha_atual?: string;
    sobre_mim?: string | null;
    generos_favoritos?: string[];
}