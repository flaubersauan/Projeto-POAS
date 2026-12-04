import { redirect } from "next/navigation";
import { getAssistidosUsuario } from "@/actions/usuario";
import AssistidosLista from "@/components/features/assistidos/AssistidosLista";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { formatActionError, parseOrdenacao, parseTipo } from "@/lib/utils";
import { Suspense } from "react";

interface AssistidosPageProps {
  searchParams: Promise<{ tipo?: string | string[]; ordenacao?: string | string[] }>;
}

export default async function AssistidosPage({ searchParams }: AssistidosPageProps) {
  const query = await searchParams;
  const tipo = parseTipo(query.tipo);
  const ordenacao = parseOrdenacao(query.ordenacao);
  const result = await getAssistidosUsuario({ tipo, ordenacao });

  if (result.status === 401) {
    redirect("/login");
  }

  const assistidos = result.success ? result.data?.data ?? [] : [];
  const erroInicial = result.success
    ? result.data
      ? undefined
      : "Não foi possível carregar seus conteúdos assistidos."
    : formatActionError(result.error);

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="max-w-375 mx-auto w-full py-8 px-5 2xl:px-0">
        <h1 className="text-2xl my-2 font-bold border-b border-surface-border pb-2">
          Assistidos
        </h1>
        <AssistidosLista
          key={`${tipo ?? "todos"}:${ordenacao}`}
          assistidos={assistidos}
          paginacao={result.success ? result.data?.pagination ?? null : null}
          tipo={tipo}
          ordenacao={ordenacao}
          erroInicial={erroInicial}
        />
      </main>
    </>
  );
}
