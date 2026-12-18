import { API_URL } from "./api";

export const GET_ANIME_URL = (id: number) => `${API_URL}/animes/${id}`;

export const GET_ANIMES_URL = (busca: string, page: number) =>
  `${API_URL}/animes?busca=${encodeURIComponent(busca)}&page=${page}`;

export const GET_ANIMES_POPULARES_URL = (page: number) =>
  `${API_URL}/animes/populares?page=${page}`;
