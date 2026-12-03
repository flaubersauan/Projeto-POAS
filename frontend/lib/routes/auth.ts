import { API_URL } from "./api";

export const GET_CURRENT_USER_URL = () => `${API_URL}/auth/me`;
export const POST_LOGIN_URL = () => `${API_URL}/auth/login`;
export const POST_REFRESH_URL = () => `${API_URL}/auth/refresh`;
export const POST_LOGOUT_URL = () => `${API_URL}/auth/logout`;