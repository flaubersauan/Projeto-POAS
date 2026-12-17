import { getCurrentUser } from "@/actions/auth";
import ErroPerfil from "@/components/features/perfil/ErroPerfil";
import PerfilUsuario from "@/components/features/perfil/PerfilUsuario";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";
import { redirect } from "next/navigation";

export default async function PerfilPage() {
  const resultado = await getCurrentUser();
  if (resultado.status === 401) redirect("/login");

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        {resultado.success && resultado.data ? (
          <PerfilUsuario usuario={resultado.data} proprio />
        ) : (
          <ErroPerfil mensagem="Não foi possível carregar seu perfil." />
        )}
      </main>
    </>
  );
}
