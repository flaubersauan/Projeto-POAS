import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
    getAuthCookieOptions,
    JWT_EXPIRE_MINUTES,
    JWT_REFRESH_EXPIRE_DAYS,
    REFRESH_TOKEN_COOKIE_KEY,
    TOKEN_COOKIE_KEY,
} from './lib/auth-cookie';
import { POST_REFRESH_URL } from './lib/routes/auth';
import type { LoginResponse } from './lib/types/auth';

function redirectToLogin(request: NextRequest) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.set(TOKEN_COOKIE_KEY, "", getAuthCookieOptions(0));
    response.cookies.set(REFRESH_TOKEN_COOKIE_KEY, "", getAuthCookieOptions(0));
    return response;
}

export default async function proxy(request: NextRequest) {
    if (request.cookies.has(TOKEN_COOKIE_KEY)) {
        return NextResponse.next();
    }

    const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE_KEY)?.value;
    if (!refreshToken) {
        return redirectToLogin(request);
    }

    try {
        const refreshResponse = await fetch(POST_REFRESH_URL(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
            cache: "no-store",
        });

        if (!refreshResponse.ok) {
            return redirectToLogin(request);
        }

        const tokens = (await refreshResponse.json()) as Partial<LoginResponse>;
        if (!tokens.access_token || !tokens.refresh_token) {
            return redirectToLogin(request);
        }

        request.cookies.set(TOKEN_COOKIE_KEY, tokens.access_token);
        request.cookies.set(REFRESH_TOKEN_COOKIE_KEY, tokens.refresh_token);

        const response = NextResponse.next({
            request: { headers: request.headers },
        });
        response.cookies.set(
            TOKEN_COOKIE_KEY,
            tokens.access_token,
            getAuthCookieOptions(JWT_EXPIRE_MINUTES * 60)
        );
        response.cookies.set(
            REFRESH_TOKEN_COOKIE_KEY,
            tokens.refresh_token,
            getAuthCookieOptions(JWT_REFRESH_EXPIRE_DAYS * 24 * 60 * 60)
        );
        return response;
    } catch {
        return redirectToLogin(request);
    }
}

export const config = {
    matcher: [
        "/perfil/favoritos",
        "/perfil"
    ]
}