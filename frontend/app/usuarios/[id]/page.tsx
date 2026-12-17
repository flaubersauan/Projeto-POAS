import { getUsuario } from "@/actions/usuario";
import ErroPerfil from "@/components/features/perfil/ErroPerfil";
import PerfilUsuario from "@/components/features/perfil/PerfilUsuario";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";
import { notFound } from "next/navigation";

interface PerfilPublicoPageProps {
  params: Promise<{ id: string }>;
}

export default async function PerfilPublicoPage({
  params,
}: PerfilPublicoPageProps) {
  const { id: idParam } = await params;
  if (!/^[1-9]\d*$/.test(idParam)) notFound();

  const resultado = await getUsuario(Number(idParam));
  if (!resultado.success) {
    if (resultado.status === 404) notFound();
    return (
      <>
        <Suspense fallback={<HeaderFallback />}>
          <Header />
        </Suspense>
        <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
          <ErroPerfil mensagem="Não foi possível carregar este perfil." />
        </main>
      </>
    );
  }
  if (!resultado.data) notFound();

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <PerfilUsuario usuario={resultado.data} />
      </main>
    </>
  );
}
