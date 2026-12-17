"use client";

import ListaAvaliacoesPerfil from "@/components/features/perfil/ListaAvaliacoesPerfil";
import ListaConteudosPerfil from "@/components/features/perfil/ListaConteudosPerfil";
import type { UsuarioPublico } from "@/lib/types/usuario";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { HiUser } from "react-icons/hi2";

type AbaPerfil = "favoritos" | "assistidos" | "avaliacoes";

interface PerfilUsuarioProps {
  usuario: UsuarioPublico;
  proprio?: boolean;
}

const abas: { id: AbaPerfil; label: string }[] = [
  { id: "favoritos", label: "Favoritos" },
  { id: "assistidos", label: "Assistidos" },
  { id: "avaliacoes", label: "Avaliações" },
];

export default function PerfilUsuario({
  usuario,
  proprio = false,
}: PerfilUsuarioProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaPerfil>("favoritos");
  const painelId = `painel-perfil-${usuario.id}`;

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-surface-border bg-surface p-6 sm:flex-row sm:items-start">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground-muted">
          {usuario.foto_perfil_url ? (
            <Image
              src={usuario.foto_perfil_url}
              alt={`Foto de ${usuario.nome}`}
              fill
              sizes="112px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <HiUser aria-hidden="true" className="m-auto size-14 translate-y-7" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">{usuario.nome}</h1>
              <p className="mt-1 text-sm text-foreground-muted">
                No MovieScore desde{" "}
                {new Date(usuario.data_criacao).toLocaleDateString("pt-BR")}
              </p>
            </div>
            {proprio && (
              <Link
                href="/perfil/editar"
                className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Editar perfil
              </Link>
            )}
          </div>
          <section className="mt-5">
            <h2 className="font-semibold">Sobre mim</h2>
            <p className="mt-1 whitespace-pre-line text-sm text-foreground-muted">
              {usuario.sobre_mim || "Este usuário ainda não adicionou uma apresentação."}
            </p>
          </section>
          <section className="mt-5">
            <h2 className="font-semibold">Gêneros favoritos</h2>
            {usuario.generos_favoritos.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {usuario.generos_favoritos.map((genero) => (
                  <li
                    key={genero.id}
                    className="rounded-full bg-surface-hover px-3 py-1 text-sm"
                  >
                    {genero.nome}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-foreground-muted">
                Nenhum gênero favorito informado.
              </p>
            )}
          </section>
        </div>
      </section>

      <section>
        <div
          role="tablist"
          aria-label={`Listas públicas de ${usuario.nome}`}
          className="flex flex-wrap gap-2 border-b border-surface-border"
        >
          {abas.map((aba) => (
            <button
              key={aba.id}
              type="button"
              role="tab"
              id={`${painelId}-aba-${aba.id}`}
              aria-selected={abaAtiva === aba.id}
              aria-controls={`${painelId}-conteudo`}
              onClick={() => setAbaAtiva(aba.id)}
              className={`rounded-t-lg px-4 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                abaAtiva === aba.id
                  ? "border-b-2 border-primary text-primary"
                  : "text-foreground-muted hover:bg-surface-hover hover:text-foreground"
              }`}
            >
              {aba.label}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id={`${painelId}-conteudo`}
          aria-labelledby={`${painelId}-aba-${abaAtiva}`}
          className="pt-6"
        >
          {abaAtiva === "favoritos" && (
            <ListaConteudosPerfil
              key={`${usuario.id}-favoritos`}
              usuarioId={usuario.id}
              lista="favoritos"
            />
          )}
          {abaAtiva === "assistidos" && (
            <ListaConteudosPerfil
              key={`${usuario.id}-assistidos`}
              usuarioId={usuario.id}
              lista="assistidos"
            />
          )}
          {abaAtiva === "avaliacoes" && (
            <ListaAvaliacoesPerfil
              key={`${usuario.id}-avaliacoes`}
              usuarioId={usuario.id}
            />
          )}
        </div>
      </section>
    </div>
  );
}
