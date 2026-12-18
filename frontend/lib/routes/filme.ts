import { API_URL } from "./api";

export const GET_FILME_URL = (id: number) => `${API_URL}/filmes/${id}`;

export const GET_FILMES_URL = (busca: string, page: number) =>
  `${API_URL}/filmes?busca=${encodeURIComponent(busca)}&page=${page}`;

export const GET_FILMES_EM_ALTA_URL = (page: number) =>
  `${API_URL}/filmes/em-alta?page=${page}`;