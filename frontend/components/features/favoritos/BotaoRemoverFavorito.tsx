"use client";

import { HiOutlineTrash } from "react-icons/hi2";

interface BotaoRemoverFavoritoProps {
  titulo: string;
  onRemover: () => void;
  disabled?: boolean;
}

export default function BotaoRemoverFavorito({
  titulo,
  onRemover,
  disabled = false,
}: BotaoRemoverFavoritoProps) {
  return (
    <button
      type="button"
      aria-label={`Remover ${titulo} dos favoritos`}
      title="Remover dos favoritos"
      disabled={disabled}
      onClick={onRemover}
      className="flex size-9 items-center justify-center rounded-full bg-black/70 text-white shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover enabled:active:scale-95 enabled:cursor-pointer enabled:hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      <HiOutlineTrash size={20} aria-hidden="true" />
    </button>
  );
}
