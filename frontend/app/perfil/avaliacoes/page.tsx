import { getCurrentUser } from "@/actions/auth";
import ErroPerfil from "@/components/features/perfil/ErroPerfil";
import ListaAvaliacoesPerfil from "@/components/features/perfil/ListaAvaliacoesPerfil";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";
import { redirect } from "next/navigation";

export default async function MinhasAvaliacoesPage() {
  const resultado = await getCurrentUser();
  if (resultado.status === 401) redirect("/login");

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <h1 className="my-2 border-b border-surface-border pb-2 text-2xl font-bold">
          Minhas Avaliações
        </h1>
        {resultado.success && resultado.data ? (
          <ListaAvaliacoesPerfil usuarioId={resultado.data.id} />
        ) : (
          <ErroPerfil mensagem="Não foi possível carregar suas avaliações." />
        )}
      </main>
    </>
  );
}
