"use client";

import { HiOutlineTrash } from "react-icons/hi2";

interface BotaoRemoverAssistidoProps {
  titulo: string;
  onRemover: () => void;
  disabled?: boolean;
}

export default function BotaoRemoverAssistido({
  titulo,
  onRemover,
  disabled = false,
}: BotaoRemoverAssistidoProps) {
  return (
    <button
      type="button"
      aria-label={`Remover ${titulo} dos assistidos`}
      title="Remover dos assistidos"
      disabled={disabled}
      onClick={onRemover}
      className="flex size-9 items-center justify-center rounded-full bg-black/70 text-white shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover enabled:active:scale-95 enabled:cursor-pointer enabled:hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      <HiOutlineTrash size={20} aria-hidden="true" />
    </button>
  );
}
