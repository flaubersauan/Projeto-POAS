"use client";

import FormAvaliacao from "@/components/features/conteudo/FormAvaliacao";
import type { AvaliacaoConteudoBase } from "@/lib/types/avaliacao";
import type { AvaliacaoFormData } from "@/lib/schemas/avaliacao";
import { useEffect, useRef } from "react";
import type { MouseEvent, RefObject } from "react";

interface ModalAvaliacaoProps {
  aberto: boolean;
  titulo: string;
  avaliacao?: AvaliacaoConteudoBase | null;
  onFechar: () => void;
  onSubmit: (dados: AvaliacaoFormData) => Promise<void>;
  enviando: boolean;
  botaoOrigemRef?: RefObject<HTMLButtonElement | null>;
}

export default function ModalAvaliacao({
  aberto,
  titulo,
  avaliacao,
  onFechar,
  onSubmit,
  enviando,
  botaoOrigemRef,
}: ModalAvaliacaoProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (aberto && !dialog.open) {
      const overflowOriginal = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialog.showModal();
      return () => {
        document.body.style.overflow = overflowOriginal;
      };
    }
    if (!aberto && dialog.open) {
      dialog.close();
    }
  }, [aberto]);

  function fechar() {
    if (enviando) return;
    dialogRef.current?.close();
    onFechar();
    window.setTimeout(() => botaoOrigemRef?.current?.focus(), 0);
  }

  function handleBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== dialogRef.current) return;
    fechar();
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        fechar();
      }}
      onClose={onFechar}
      onClick={handleBackdrop}
      className="m-auto max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-lg rounded-xl border border-surface-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-6">
        <h2 className="text-xl font-semibold">
          {avaliacao ? "Editar avaliação" : `Avaliar ${titulo}`}
        </h2>
        <div className="mt-5">
          <FormAvaliacao
            valoresIniciais={
              avaliacao
                ? {
                    estrelas: avaliacao.estrelas,
                    comentario: avaliacao.comentario ?? "",
                  }
                : undefined
            }
            onSubmit={onSubmit}
            onCancelar={fechar}
            enviando={enviando}
            variante="modal"
          />
        </div>
      </div>
    </dialog>
  );
}
