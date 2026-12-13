export const HOSTS_IMAGEM_PERMITIDOS = [
  "image.tmdb.org",
  "media.kitsu.app",
  "**.backblazeb2.com",
] as const;

export function isHostImagemPermitido(url: string | null): boolean {
  if (!url) return false;

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return HOSTS_IMAGEM_PERMITIDOS.some((padrao) => {
      if (padrao.startsWith("**.")) {
        const sufixo = padrao.slice(3);
        return hostname === sufixo || hostname.endsWith(`.${sufixo}`);
      }
      return hostname === padrao;
    });
  } catch {
    return false;
  }
}