export const TOKEN_COOKIE_KEY = "token";
export const REFRESH_TOKEN_COOKIE_KEY = "refresh_token";

export const JWT_EXPIRE_MINUTES = Number(process.env.JWT_EXPIRE_MINUTES) || 30;
export const JWT_REFRESH_EXPIRE_DAYS =
  Number(process.env.JWT_REFRESH_EXPIRE_DAYS) || 7;

const configuredCookieSecure = process.env.COOKIE_SECURE?.trim().toLowerCase();
export const COOKIE_SECURE =
  configuredCookieSecure === "true"
    ? true
    : configuredCookieSecure === "false"
      ? false
      : process.env.NODE_ENV === "production";

export function getAuthCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}