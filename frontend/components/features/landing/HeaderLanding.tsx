"use client";

import { buttonVariants } from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function HeaderLanding() {
  const pathname = usePathname();

  return (
    <header
      className="
        flex justify-between 
        absolute 
        w-screen
        px-12
        py-6
      "
    >
      <div>
        <Link href="/home">
          <Logo />
        </Link>
      </div>
      <div className="flex items-center gap-4">
        {["/", "/cadastro"].includes(pathname) && (
          <Link href="/login" className={buttonVariants()}>
            Entrar
          </Link>
        )}
        {["/", "/login"].includes(pathname) && (
          <Link href="/cadastro" className={buttonVariants()}>
            Cadastrar-se
          </Link>
        )}
      </div>
    </header>
  );
}