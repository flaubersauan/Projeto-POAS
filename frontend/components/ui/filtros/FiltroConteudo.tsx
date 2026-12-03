import type { ChangeEventHandler } from "react";
import { TipoConteudo } from "@/lib/types/conteudo";
import { HiOutlineAdjustmentsHorizontal } from "react-icons/hi2";
import Select from "../Select";

interface FiltroConteudoProps {
  ariaLabel: string;
  value: TipoConteudo | "";
  onChange: ChangeEventHandler<HTMLSelectElement>;
}

export default function FiltroConteudo({ ariaLabel, value, onChange }: FiltroConteudoProps) {
  return (
    <Select
      icon={HiOutlineAdjustmentsHorizontal}
      aria-label={ariaLabel}
      value={value}
      onChange={onChange}
    >
      <option value="">Todos</option>
      <option value={TipoConteudo.FILME}>Filmes</option>
      <option value={TipoConteudo.SERIE}>Séries</option>
      <option value={TipoConteudo.ANIME}>Animes</option>
    </Select>
  );
}