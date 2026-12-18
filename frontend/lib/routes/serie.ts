import { API_URL } from "./api";

export const GET_SERIE_URL = (id: number) => `${API_URL}/series/${id}`;

export const GET_SERIES_URL = (busca: string, page: number) =>
  `${API_URL}/series?busca=${encodeURIComponent(busca)}&page=${page}`;

export const GET_SERIES_EM_ALTA_URL = (page: number) =>
  `${API_URL}/series/em-alta?page=${page}`;