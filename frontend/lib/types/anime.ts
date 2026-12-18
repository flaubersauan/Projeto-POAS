import { Categoria, Genero, ImagensConteudo } from "./conteudo";

export enum StatusAnime {
    ANDAMENTO = "Em andamento",
    FINALIZADO = "Finalizado",
    A_SER_ANUNCIADO = "A ser anunciado",
    NAO_LANCADO = "Não lançado",
    POR_VIR = "Por vir",
    DESCONHECIDO = "Desconhecido",
}

export interface Anime {
    id: number;
    titulos: Record<string, string>;
    titulo_canonico: string;
    descricao: string | null;
    status: StatusAnime;
    data_inicio: string | null;
    data_fim: string | null;
    quantidade_episodios: number | null;
    duracao_episodios: number | null;
    imagens: ImagensConteudo;
    generos: Genero[];
    categorias: Categoria[];
}