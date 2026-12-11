"use client";

import type { TipoConteudo } from "@/lib/types/conteudo";
import { FiSearch } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

interface SearchBarProps {
  valorInicial?: string;
  tipo?: TipoConteudo;
  grande?: boolean;
}

export default function SearchBar({
  valorInicial = "",
  tipo,
  grande = false,
}: SearchBarProps) {
  const router = useRouter();
  const [termo, setTermo] = useState(valorInicial);

  function pesquisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const busca = termo.trim();
    if (!busca) return;

    const params = new URLSearchParams({
      busca,
      tipo: tipo ?? "filme",
      page: "1",
    });
    router.push(`/pesquisa?${params.toString()}`);
  }

  return (
    <form
      role="search"
      aria-label="Pesquisar conteúdo"
      onSubmit={pesquisar}
      className={`flex min-w-0 w-full items-center gap-1 rounded-full border border-input-border bg-input py-1 pl-2 pr-1 shadow-inner shadow-input-shadow sm:gap-3 sm:pl-4 sm:pr-2 ${grande ? "max-w-3xl sm:py-2 sm:pl-5 sm:pr-2" : "max-w-140"}`}
    >
      <input
        type="search"
        name="busca"
        value={termo}
        onChange={(event) => setTermo(event.target.value)}
        placeholder="Pesquisar"
        aria-label="Termo de pesquisa"
        className="w-full min-w-0 bg-transparent text-foreground placeholder:text-foreground-muted outline-none"
      />
      <button
        type="submit"
        aria-label="Pesquisar"
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl text-foreground transition-colors hover:bg-input-hover sm:size-9"
      >
        <FiSearch />
      </button>
    </form>
  );
}