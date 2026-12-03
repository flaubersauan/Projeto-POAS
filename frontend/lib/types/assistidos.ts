import type { ImagensConteudo, TipoConteudo } from "./conteudo";
import type { OrdenacaoPorData } from "./ordenacao";
import type { CursorPagination } from "./pagination";

export interface GetAssistidosUsuarioBody {
    limit?: number;
    cursor?: number;
    tipo?: TipoConteudo;
    ordenacao?: OrdenacaoPorData;
}

export interface ConteudoAssistido {
    id: number;
    tipo: TipoConteudo;
    titulo: string;
    titulo_original: string;
    status: string;
    imagens: ImagensConteudo;
    data_lancamento: string | null;
}

export interface AssistidoUsuario {
    id: number;
    data_adicao: string;
    conteudo: ConteudoAssistido;
}

export interface GetAssistidosUsuarioResponse {
    data: AssistidoUsuario[];
    pagination: CursorPagination;
}
