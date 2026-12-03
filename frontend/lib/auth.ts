import { cookies } from "next/headers";
import {
    getAuthCookieOptions,
    JWT_EXPIRE_MINUTES,
    JWT_REFRESH_EXPIRE_DAYS,
    REFRESH_TOKEN_COOKIE_KEY,
    TOKEN_COOKIE_KEY,
} from "./auth-cookie";

if (!process.env.JWT_EXPIRE_MINUTES) {
    console.warn("Duração do JWT não configurada, será utilizado o valor padrão de 30 minutos");
}

export async function setAuthTokens(accessToken: string, refreshToken: string) {
    const cookieStorage = await cookies();

    cookieStorage.set(
        TOKEN_COOKIE_KEY,
        accessToken,
        getAuthCookieOptions(JWT_EXPIRE_MINUTES * 60)
    );
    cookieStorage.set(
        REFRESH_TOKEN_COOKIE_KEY,
        refreshToken,
        getAuthCookieOptions(JWT_REFRESH_EXPIRE_DAYS * 24 * 60 * 60)
    );
}

export async function clearAuthCookies() {
    const cookieStorage = await cookies();
    cookieStorage.delete(TOKEN_COOKIE_KEY);
    cookieStorage.delete(REFRESH_TOKEN_COOKIE_KEY);
}

export async function getAuthHeader() {
    const cookieStorage = await cookies();
    const token = cookieStorage.get(TOKEN_COOKIE_KEY);

    return token ? { Authorization: `Bearer ${token.value}` } : undefined;
}

export async function getRefreshToken() {
    const cookieStorage = await cookies();
    return cookieStorage.get(REFRESH_TOKEN_COOKIE_KEY)?.value;
}