import { getCurrentUserCacheado } from "@/lib/current-user";
import AcoesVisitante from "@/components/features/header/AcoesVisitante";
import MenuUsuario from "@/components/features/header/MenuUsuario";
import NavegacaoHeader from "@/components/features/header/NavegacaoHeader";
import Logo from "@/components/ui/Logo";
import SearchBar from "@/components/ui/SearchBar";
import type { Usuario } from "@/lib/types/usuario";
import Link from "next/link";
import { HiChevronDown } from "react-icons/hi2";

export default async function Header() {
  let usuario: Usuario | null = null;

  try {
    const resultado = await getCurrentUserCacheado();
    if (resultado.success) {
      usuario = resultado.data ?? null;
    }
  } catch {
    usuario = null;
  }

  const autenticado = usuario !== null;

  return (
    <header className="bg-surface px-5 py-3 font-sansation shadow-lg">
      <div className="mx-auto flex max-w-375 items-center gap-4 md:gap-8">
        <Link href="/home" className="shrink-0 [&_img]:w-14 sm:[&_img]:w-3xs">
          <Logo />
        </Link>
        <div className="ml-auto flex min-w-0 items-center justify-end gap-3 md:gap-4">
          <div className="w-32 min-w-0 sm:w-56 md:w-72 lg:w-90">
            <SearchBar />
          </div>
          <span
            aria-hidden="true"
            className="h-8 shrink-0 border-l border-surface-border"
          />
          {usuario ? (
            <MenuUsuario
              nome={usuario.nome}
              email={usuario.email}
              fotoPerfilUrl={usuario.foto_perfil_url}
            />
          ) : (
            <AcoesVisitante />
          )}
        </div>
      </div>

      <NavegacaoHeader autenticado={autenticado} />
    </header>
  );
}

export function HeaderFallback() {
  return (
    <header
      aria-busy="true"
      className="bg-surface px-5 py-3 font-sansation shadow-lg"
    >
      <div className="mx-auto flex max-w-375 items-center gap-4 md:gap-8">
        <Link href="/home" className="shrink-0 [&_img]:w-14 sm:[&_img]:w-3xs">
          <Logo />
        </Link>
        <div className="ml-auto flex min-w-0 items-center justify-end gap-3 md:gap-4">
          <div className="w-32 min-w-0 sm:w-56 md:w-72 lg:w-90">
            <SearchBar />
          </div>
          <span className="h-8 shrink-0 border-l border-surface-border" />
          <span className="size-10 shrink-0 rounded-full bg-surface-hover" />
          <HiChevronDown aria-hidden="true" className="size-4 text-foreground" />
          
        </div>
      </div>
      <div className="mx-auto mt-4 flex max-w-375 items-center justify-between gap-3 rounded-b-md border-t border-surface-border pt-3">
        {["Início", "Filmes", "Séries", "Animes", "Perfil"].map((item) => (
          <span
            key={item}
            className="h-10 flex-1 rounded-lg bg-surface-hover"
          />
        ))}
      </div>
    </header>
  );
}
