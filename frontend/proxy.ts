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

type RefreshedTokens = Pick<LoginResponse, "access_token" | "refresh_token">;

const refreshesEmAndamento = new Map<
    string,
    Promise<RefreshedTokens | null>
>();

function clearAuthCookies(response: NextResponse) {
    response.cookies.set(TOKEN_COOKIE_KEY, "", getAuthCookieOptions(0));
    response.cookies.set(REFRESH_TOKEN_COOKIE_KEY, "", getAuthCookieOptions(0));
    return response;
}

function redirectToLogin(request: NextRequest) {
    return clearAuthCookies(
        NextResponse.redirect(new URL("/login", request.url))
    );
}

function limparCookiesSeRefreshNaoMudou(
    request: NextRequest,
    refreshToken: string,
    response: NextResponse
) {
    if (request.cookies.get(REFRESH_TOKEN_COOKIE_KEY)?.value !== refreshToken) {
        // Avoid overwriting a newer cookie visible on this request with a deletion.
        return response;
    }

    return clearAuthCookies(response);
}

function redirectToHome(request: NextRequest) {
    return NextResponse.redirect(new URL("/home", request.url));
}

async function refreshTokens(
    refreshToken: string
): Promise<RefreshedTokens | null> {
    try {
        const refreshResponse = await fetch(POST_REFRESH_URL(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
            cache: "no-store",
        });

        if (!refreshResponse.ok) {
            return null;
        }

        const tokens = (await refreshResponse.json()) as Partial<LoginResponse>;
        if (!tokens.access_token || !tokens.refresh_token) {
            return null;
        }

        return {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
        };
    } catch {
        return null;
    }
}

async function refreshTokensDeduplicated(
    refreshToken: string
): Promise<RefreshedTokens | null> {
    const refreshExistente = refreshesEmAndamento.get(refreshToken);
    if (refreshExistente) {
        return refreshExistente;
    }

    const refresh = refreshTokens(refreshToken);
    refreshesEmAndamento.set(refreshToken, refresh);
    try {
        return await refresh;
    } finally {
        if (refreshesEmAndamento.get(refreshToken) === refresh) {
            refreshesEmAndamento.delete(refreshToken);
        }
    }
}

function continueWithRefreshedTokens(
    request: NextRequest,
    tokens: RefreshedTokens,
    redirectAuthenticatedUser: boolean
) {
    request.cookies.set(TOKEN_COOKIE_KEY, tokens.access_token);
    request.cookies.set(REFRESH_TOKEN_COOKIE_KEY, tokens.refresh_token);

    const response = redirectAuthenticatedUser
        ? redirectToHome(request)
        : NextResponse.next({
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
}

export default async function proxy(request: NextRequest) {
    const rotaAutenticacao =
        request.nextUrl.pathname === "/" ||
        request.nextUrl.pathname === "/cadastro" ||
        request.nextUrl.pathname === "/login";
    const rotaProtegida =
        request.nextUrl.pathname === "/perfil" ||
        request.nextUrl.pathname.startsWith("/perfil/");

    if (request.cookies.has(TOKEN_COOKIE_KEY)) {
        return rotaAutenticacao
            ? redirectToHome(request)
            : NextResponse.next();
    }

    const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE_KEY)?.value;
    if (!refreshToken) {
        return rotaProtegida
            ? redirectToLogin(request)
            : NextResponse.next();
    }

    const tokens = await refreshTokensDeduplicated(refreshToken);
    if (!tokens) {
        const response = rotaProtegida
            ? NextResponse.redirect(new URL("/login", request.url))
            : NextResponse.next();
        return limparCookiesSeRefreshNaoMudou(request, refreshToken, response);
    }

    return continueWithRefreshedTokens(request, tokens, rotaAutenticacao);
}

export const config = {
    matcher: [
        "/((?!api(?:/|$)|_next/static|_next/image|favicon\\.ico$|sitemap\\.xml$|robots\\.txt$|.*\\.(?:ico|png|jpg|jpeg|gif|webp|svg|css|js|map|txt|xml|json|woff2?|ttf|eot)$).*)",
    ],
}