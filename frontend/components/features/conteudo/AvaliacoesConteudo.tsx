"use client";

import { getAvaliacoesConteudo } from "@/actions/avaliacao";
import { logout } from "@/actions/auth";
import { postAvaliacao } from "@/actions/avaliacao";
import FormAvaliacao from "@/components/features/conteudo/FormAvaliacao";
import MinhaAvaliacao from "@/components/features/conteudo/MinhaAvaliacao";
import Button from "@/components/ui/Button";
import EstrelasAvaliacao from "@/components/ui/EstrelasAvaliacao";
import FiltroOrdemRecentes from "@/components/ui/filtros/FiltroOrdemRecentes";
import { formatarDataConteudo } from "@/lib/conteudo-detalhe";
import type {
  AvaliacaoConteudo,
  AvaliacaoConteudoBase,
} from "@/lib/types/avaliacao";
import type { TipoConteudo } from "@/lib/types/conteudo";
import type { CursorPagination } from "@/lib/types/pagination";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { formatActionError } from "@/lib/utils";
import Image from "next/image";
import { useRef, useState } from "react";
import { HiUser } from "react-icons/hi2";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { alert } from "@/lib/alert";
import type { AvaliacaoFormData } from "@/lib/schemas/avaliacao";
import type { Usuario } from "@/lib/types/usuario";

interface AvaliacoesConteudoProps {
  tipo: TipoConteudo;
  id: number;
  avaliacoesIniciais: AvaliacaoConteudo[];
  paginacaoInicial: CursorPagination;
  erroInicial?: string;
  usuarioAtual?: Usuario | null;
  minhaAvaliacao?: AvaliacaoConteudoBase | null;
  autenticado: boolean;
}

export default function AvaliacoesConteudo({
  tipo,
  id,
  avaliacoesIniciais,
  paginacaoInicial,
  erroInicial,
  usuarioAtual,
  minhaAvaliacao,
  autenticado,
}: AvaliacoesConteudoProps) {
  const usuarioAtualId = usuarioAtual?.id;
  const [avaliacoes, setAvaliacoes] = useState(
    avaliacoesIniciais.filter(
      (avaliacao) => avaliacao.usuario.id !== usuarioAtualId,
    ),
  );
  const [paginacao, setPaginacao] = useState(paginacaoInicial);
  const [ordenacao, setOrdenacao] = useState(OrdenacaoPorData.RECENTES);
  const [erro, setErro] = useState(erroInicial);
  const [carregando, setCarregando] = useState(false);
  const carregamentoEmAndamento = useRef(false);
  const [enviandoInline, setEnviandoInline] = useState(false);
  const [anuncioInline, setAnuncioInline] = useState("");
  const [formularioInlineVersao, setFormularioInlineVersao] = useState(0);
  const router = useRouter();
  const [, iniciarTransicao] = useTransition();

  async function carregar(
    cursor: number,
    ordem: OrdenacaoPorData,
    anexar: boolean,
  ) {
    if (carregamentoEmAndamento.current) return;
    carregamentoEmAndamento.current = true;
    setCarregando(true);
    setErro(undefined);
    try {
      const resultado = await getAvaliacoesConteudo(tipo, id, {
        cursor,
        ordenacao: ordem,
      });
      if (!resultado.success || !resultado.data) {
        setErro(
          resultado.success
            ? "Não foi possível carregar as avaliações."
            : formatActionError(resultado.error),
        );
        return;
      }

      const novaPagina = resultado.data;
      setAvaliacoes((atuais) => {
        const dadosFiltrados = novaPagina.data.filter(
          (avaliacao) => avaliacao.usuario.id !== usuarioAtualId,
        );
        if (!anexar) return dadosFiltrados;
        const idsExistentes = new Set(atuais.map((avaliacao) => avaliacao.id));
        return [
          ...atuais,
          ...dadosFiltrados.filter(
            (avaliacao) => !idsExistentes.has(avaliacao.id),
          ),
        ];
      });
      setPaginacao(novaPagina.pagination);
    } catch {
      setErro("Não foi possível carregar as avaliações. Tente novamente.");
    } finally {
      carregamentoEmAndamento.current = false;
      setCarregando(false);
    }
  }

  function alterarOrdenacao(valor: string) {
    if (carregamentoEmAndamento.current) return;
    const novaOrdenacao = Object.values(OrdenacaoPorData).find(
      (candidata) => candidata === valor,
    );
    if (!novaOrdenacao) return;
    setOrdenacao(novaOrdenacao);
    setAvaliacoes([]);
    setPaginacao({ cursor: null, has_more: false });
    void carregar(0, novaOrdenacao, false);
  }

  async function enviarInline(dados: AvaliacaoFormData) {
    setEnviandoInline(true);
    try {
      const resultado = await postAvaliacao(tipo, id, {
        estrelas: dados.estrelas,
        comentario: dados.comentario?.trim() || null,
      });
      if (resultado.status === 401) {
        await logout();
        router.push("/login");
        return;
      }
      if (resultado.status === 409) {
        iniciarTransicao(() => router.refresh());
        await alert.fire({
          icon: "info",
          title: "Avaliação já existente",
          text: "Você já avaliou este conteúdo.",
        });
        return;
      }
      if (!resultado.success) {
        await alert.fire({
          icon: "error",
          title: "Erro ao enviar avaliação",
          text: formatActionError(resultado.error),
        });
        return;
      }
      setAnuncioInline("Avaliação enviada");
      setFormularioInlineVersao((versao) => versao + 1);
      iniciarTransicao(() => router.refresh());
    } catch {
      await alert.fire({
        icon: "error",
        title: "Erro ao enviar avaliação",
        text: "Não foi possível enviar a avaliação. Tente novamente.",
      });
    } finally {
      setEnviandoInline(false);
    }
  }

  return (
    <div aria-busy={carregando}>
      {autenticado && usuarioAtual && !minhaAvaliacao && (
        <div className="mb-5">
          <FormAvaliacao
            key={formularioInlineVersao}
            onSubmit={enviarInline}
            enviando={enviandoInline}
            variante="inline"
          />
        </div>
      )}
      {autenticado && usuarioAtual && minhaAvaliacao && (
        <div className="mb-5">
          <MinhaAvaliacao
            tipo={tipo}
            id={id}
            usuario={usuarioAtual}
            avaliacao={minhaAvaliacao}
          />
        </div>
      )}
      {!autenticado && (
        <div className="mb-5 text-center">
          <Link
            href="/login"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary-hover"
          >
            Entre para avaliar
          </Link>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {anuncioInline}
      </span>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <FiltroOrdemRecentes
          ariaLabel="Ordenar avaliações"
          value={ordenacao}
          onChange={(event) => alterarOrdenacao(event.target.value)}
        />
      </div>

      {erro && avaliacoes.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-red-400" role="alert">{erro}</p>
          <Button
            type="button"
            variant="primary"
            disabled={carregando}
            className="mt-4"
            onClick={() => void carregar(0, ordenacao, false)}
          >
            {carregando ? "Carregando..." : "Tentar novamente"}
          </Button>
        </div>
      ) : avaliacoes.length === 0 ? (
        <p className="py-8 text-center text-sm text-foreground-muted" role="status">
          {carregando ? "Carregando avaliações..." : "Ainda não há avaliações para este conteúdo."}
        </p>
      ) : (
        <div className="space-y-4">
          {avaliacoes.map((avaliacao) => (
            <article
              key={avaliacao.id}
              className="rounded-xl border border-surface-border bg-background p-4"
            >
              <div className="flex items-start gap-3">
                <Link
                  href={`/usuarios/${avaliacao.usuario.id}`}
                  aria-label={`Ver perfil de ${avaliacao.usuario.nome}`}
                  className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input-border bg-surface-hover text-foreground-muted focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {avaliacao.usuario.foto_perfil_url ? (
                    <Image
                      src={avaliacao.usuario.foto_perfil_url}
                      alt=""
                      fill
                      sizes="40px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <HiUser aria-hidden="true" className="size-6" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <Link
                      href={`/usuarios/${avaliacao.usuario.id}`}
                      className="truncate font-medium hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {avaliacao.usuario.nome}
                    </Link>
                    <time
                      className="text-xs text-foreground-muted"
                      dateTime={avaliacao.data_criacao}
                    >
                      {formatarDataConteudo(avaliacao.data_criacao)}
                      {avaliacao.data_atualizacao ? " (editada)" : ""}
                    </time>
                  </div>
                  <EstrelasAvaliacao
                    valor={avaliacao.estrelas}
                    className="mt-1"
                    tamanho="size-4"
                  />
                  {avaliacao.comentario?.trim() && (
                    <p className="mt-2 whitespace-pre-line text-sm text-foreground-muted">
                      {avaliacao.comentario}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {erro && avaliacoes.length > 0 && (
        <p className="mt-4 text-center text-sm text-red-400" role="alert">
          {erro}
        </p>
      )}

      {paginacao.has_more && paginacao.cursor !== null && (
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            variant="primary"
            disabled={carregando}
            onClick={() => {
              const cursor = paginacao.cursor;
              if (cursor !== null) void carregar(cursor, ordenacao, true);
            }}
          >
            {carregando ? "Carregando..." : erro ? "Tentar novamente" : "Carregar mais"}
          </Button>
        </div>
      )}
    </div>
  );
}
