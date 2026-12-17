import Link from "next/link";

interface ErroPerfilProps {
  mensagem: string;
}

export default function ErroPerfil({ mensagem }: ErroPerfilProps) {
  return (
    <div className="py-16 text-center">
      <p className="text-red-500" role="alert">
        {mensagem}
      </p>
      <Link
        href="/home"
        className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary-hover"
      >
        Voltar ao início
      </Link>
    </div>
  );
}
