"use client";

import { logout } from "@/actions/auth";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { KeyboardEvent } from "react";
import { HiChevronDown, HiChevronUp, HiUser } from "react-icons/hi2";

const menuSections = [
  [
    { label: "Meus Favoritos", href: "/perfil/favoritos", disponivel: true },
    { label: "Meus Assistidos", href: "/perfil/assistidos", disponivel: true },
    { label: "Minhas Avaliações", href: "/perfil/avaliacoes", disponivel: false },
  ],
  [{ label: "Editar perfil", href: "/perfil/editar", disponivel: false }],
];

interface MenuUsuarioProps {
  nome: string;
  email: string;
  fotoPerfilUrl: string | null;
}

export default function MenuUsuario({
  nome,
  email,
  fotoPerfilUrl,
}: MenuUsuarioProps) {
  const pathname = usePathname();

  return (
    <MenuUsuarioNaRota
      key={pathname}
      nome={nome}
      email={email}
      fotoPerfilUrl={fotoPerfilUrl}
    />
  );
}

function MenuUsuarioNaRota({ nome, email, fotoPerfilUrl }: MenuUsuarioProps) {
  const [aberto, setAberto] = useState(false);
  const [saindo, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!aberto) {
      return;
    }

    const primeiroItem = menuRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])',
    );
    primeiroItem?.focus();
  }, [aberto]);

  useEffect(() => {
    function fecharAoClicarFora(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setAberto(false);
      }
    }

    document.addEventListener("pointerdown", fecharAoClicarFora);
    return () =>
      document.removeEventListener("pointerdown", fecharAoClicarFora);
  }, []);

  function navegarItensMenu(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setAberto(false);
      gatilhoRef.current?.focus();
      return;
    }

    if (event.key === "Tab") {
      setAberto(false);
      return;
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }

    event.preventDefault();
    const itens = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])',
    );
    if (!itens?.length) {
      return;
    }

    const indiceAtual = Array.from(itens).findIndex(
      (item) => item === document.activeElement,
    );
    const direcao = event.key === "ArrowDown" ? 1 : -1;
    const proximoIndice =
      indiceAtual === -1
        ? direcao === 1
          ? 0
          : itens.length - 1
        : (indiceAtual + direcao + itens.length) % itens.length;
    itens[proximoIndice].focus();
  }

  function sair() {
    setAberto(false);
    startTransition(async () => {
      try {
        await logout();
      } finally {
        router.replace("/home");
        router.refresh();
      }
    });
  }

  return (
    <div ref={containerRef} className="relative flex shrink-0 items-center gap-1">
      <button
        ref={gatilhoRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label="Menu do usuário"
        onClick={() => setAberto((estadoAtual) => !estadoAtual)}
        className="cursor-pointer relative inline-flex h-10 shrink-0 items-center gap-2"
      >
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground transition-colors hover:bg-surface-hover">          {fotoPerfilUrl ? (
            <Image
              src={fotoPerfilUrl}
              alt=""
              fill
              sizes="40px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <HiUser aria-hidden="true" className="size-6" />
          )}
        </span>
        {aberto ? (
          <HiChevronUp aria-hidden="true" className="size-4 text-foreground" />
        ) : (
          <HiChevronDown aria-hidden="true" className="size-4 text-foreground" />
        )}
      </button>
      
      {aberto && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Opções do usuário"
          onKeyDown={navegarItensMenu}
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-lg border border-surface-border bg-surface py-2 text-foreground shadow-lg"
        >
          <div className="px-4 py-3">
            <p className="truncate font-semibold">{nome}</p>
            <p className="truncate text-sm text-foreground-muted">{email}</p>
          </div>

          {menuSections.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              {sectionIndex > 0 && (
                <div
                  role="separator"
                  className="my-2 border-t border-surface-border"
                />
              )}
              {section.map(({ label, href, disponivel }) =>
                disponivel ? (
                  <Link
                    key={href}
                    href={href}
                    role="menuitem"
                    onClick={() => setAberto(false)}
                    className="block px-4 py-2 transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    {label}
                  </Link>
                ) : (
                  <div
                    key={href}
                    role="menuitem"
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-center justify-between px-4 py-2 text-foreground-muted"
                  >
                    <span>{label}</span>
                    <span className="text-xs">Em breve</span>
                  </div>
                ),
              )}
            </div>
          ))}

          <div role="separator" className="my-2 border-t border-surface-border" />
          <button
            type="button"
            role="menuitem"
            disabled={saindo}
            onClick={sair}
            className="cursor-pointer block w-full px-4 py-2 text-left text-primary transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-wait disabled:opacity-70"
          >
            {saindo ? "Saindo..." : "Sair"}
          </button>
        </div>
      )}
    </div>
  );
}
