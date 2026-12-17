import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import proxy from "./proxy";
import {
  REFRESH_TOKEN_COOKIE_KEY,
  TOKEN_COOKIE_KEY,
} from "./lib/auth-cookie";

vi.mock("./lib/routes/auth", () => ({
  POST_REFRESH_URL: () => "http://backend.test/auth/refresh",
}));

const refreshToken = "refresh-token-current";
const newAccessToken = "access-token-renewed";
const newRefreshToken = "refresh-token-renewed";

function makeRequest(
  pathname: string,
  cookies: Record<string, string> = {}
) {
  const cookieHeader = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
  return new NextRequest(`http://localhost${pathname}`, {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });
}

function successfulRefreshResponse() {
  return new Response(
    JSON.stringify({
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

describe("proxy de autenticação", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(successfulRefreshResponse()));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("deduplica refreshes simultâneos e encaminha os cookies renovados", async () => {
    let finishRefresh!: (response: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finishRefresh = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    const requests = Array.from({ length: 6 }, () =>
      makeRequest("/pesquisa", { [REFRESH_TOKEN_COOKIE_KEY]: refreshToken })
    );
    const responsesPending = requests.map((request) => proxy(request));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    finishRefresh(successfulRefreshResponse());
    const responses = await Promise.all(responsesPending);

    expect(responses).toHaveLength(6);
    for (const response of responses) {
      expect(response.cookies.get(TOKEN_COOKIE_KEY)?.value).toBe(newAccessToken);
      expect(response.cookies.get(REFRESH_TOKEN_COOKIE_KEY)?.value).toBe(
        newRefreshToken
      );
      expect(response.headers.get("x-middleware-request-cookie")).toContain(
        `${TOKEN_COOKIE_KEY}=${newAccessToken}`
      );
    }
  });

  it("/pesquisa sem tokens segue como visitante, sem redirecionamento", async () => {
    const response = await proxy(makeRequest("/pesquisa"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get(TOKEN_COOKIE_KEY)).toBeUndefined();
  });

  it("renova silenciosamente a sessão em /pesquisa", async () => {
    const response = await proxy(
      makeRequest("/pesquisa", {
        [REFRESH_TOKEN_COOKIE_KEY]: refreshToken,
      })
    );

    expect(response.status).toBe(200);
    expect(response.cookies.get(TOKEN_COOKIE_KEY)?.value).toBe(newAccessToken);
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      `${TOKEN_COOKIE_KEY}=${newAccessToken}`
    );
  });

  it("redireciona rotas protegidas para login sem refresh válido", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401 }))
    );

    const response = await proxy(
      makeRequest("/perfil", {
        [REFRESH_TOKEN_COOKIE_KEY]: refreshToken,
      })
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.cookies.get(TOKEN_COOKIE_KEY)?.value).toBe("");
  });

  it("não limpa cookies se o refresh da requisição mudar durante a espera", async () => {
    let finishRefresh!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            finishRefresh = resolve;
          })
      )
    );

    const request = makeRequest("/pesquisa", {
      [REFRESH_TOKEN_COOKIE_KEY]: refreshToken,
    });
    const responsePending = proxy(request);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    request.cookies.set(REFRESH_TOKEN_COOKIE_KEY, "newer-refresh-token");
    finishRefresh(new Response(null, { status: 401 }));

    const response = await responsePending;
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE_KEY)).toBeUndefined();
    expect(response.cookies.get(TOKEN_COOKIE_KEY)).toBeUndefined();
  });
});
