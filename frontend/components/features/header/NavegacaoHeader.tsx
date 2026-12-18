"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GiSharpShuriken } from "react-icons/gi";
import { HiFilm, HiHome, HiTv, HiUser } from "react-icons/hi2";

const navItems = [
  { href: "/home", label: "Início", icon: HiHome, disponivel: true },
  { href: "/filmes", label: "Filmes", icon: HiFilm, disponivel: true },
  { href: "/series", label: "Séries", icon: HiTv, disponivel: true },
  { href: "/animes", label: "Animes", icon: GiSharpShuriken, disponivel: true },
  {
    href: "/perfil",
    label: "Perfil",
    icon: HiUser,
    disponivel: true,
    requerAutenticacao: true,
  },
];

export default function NavegacaoHeader({
  autenticado,
}: {
  autenticado: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav className="mx-auto mt-4 flex max-w-375 items-center justify-between gap-1 rounded-b-md border-t border-surface-border pt-3 sm:gap-3">
      {navItems
        .filter((item) => !item.requerAutenticacao || autenticado)
        .map(({ href, label, icon: Icon, disponivel }) => {
          const ativo = pathname === href || pathname.startsWith(`${href}/`);
          const className = clsx(
            "group flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs transition-color sm:gap-2 sm:px-3 sm:text-base",
            disponivel && "hover:bg-surface-hover hover:text-foreground",
            disponivel &&
              ativo &&
              "bg-surface-hover text-primary underline hover:text-primary",
            !disponivel && "cursor-not-allowed text-foreground-muted",
          );

          const conteudo = (
            <>
              <Icon className="size-4 shrink-0" />
              <span className="flex min-w-0 flex-col items-center">
                <span>{label}</span>
                {!disponivel && (
                  <span className="text-[9px] leading-none sm:text-xs">
                    Em breve
                  </span>
                )}
              </span>
            </>
          );

          return disponivel ? (
            <Link
              key={label}
              href={href}
              aria-current={ativo ? "page" : undefined}
              className={className}
            >
              {conteudo}
            </Link>
          ) : (
            <span
              key={label}
              role="link"
              aria-disabled="true"
              className={className}
            >
              {conteudo}
            </span>
          );
        })}
    </nav>
  );
}
