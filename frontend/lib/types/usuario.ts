import { CursorPagination } from "./pagination"

export interface UsuarioPublico {
    id: number;
    nome: string;
    foto_perfil_url: string | null;
    data_criacao: string;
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