import { getCurrentUser } from "@/actions/auth";
import { getGenerosPerfil } from "@/actions/usuario";
import FormularioPerfil from "@/components/features/perfil/FormularioPerfil";
import ErroPerfil from "@/components/features/perfil/ErroPerfil";
import Header, { HeaderFallback } from "@/components/ui/Header";
import { Suspense } from "react";
import { redirect } from "next/navigation";

export default async function EditarPerfilPage() {
  const [resultadoUsuario, resultadoGeneros] = await Promise.all([
    getCurrentUser(),
    getGenerosPerfil(),
  ]);
  if (resultadoUsuario.status === 401) redirect("/login");

  const erro =
    !resultadoUsuario.success || !resultadoUsuario.data
      ? "Não foi possível carregar seu perfil."
      : !resultadoGeneros.success || !resultadoGeneros.data
        ? "Não foi possível carregar o catálogo de gêneros."
        : undefined;
  const usuario =
    resultadoUsuario.success && resultadoUsuario.data
      ? resultadoUsuario.data
      : undefined;
  const generos =
    resultadoGeneros.success && resultadoGeneros.data
      ? resultadoGeneros.data
      : undefined;

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-375 px-5 py-8 2xl:px-0">
        <h1 className="mb-6 text-3xl font-bold">Editar perfil</h1>
        {erro || !usuario || !generos ? (
          <ErroPerfil
            mensagem={erro ?? "Não foi possível carregar os dados do perfil."}
          />
        ) : (
          <FormularioPerfil usuario={usuario} generos={generos} />
        )}
      </main>
    </>
  );
}
