import { API_URL } from "./api";

export const GET_ANIMES_URL = (busca: string, page: number) =>
  `${API_URL}/animes?busca=${encodeURIComponent(busca)}&page=${page}`;
