import type { ChangeEventHandler } from "react";
import { OrdenacaoPorData } from "@/lib/types/ordenacao";
import { HiOutlineSquare2Stack } from "react-icons/hi2";
import Select from "../Select";

interface FiltroOrdemRecentesProps {
  ariaLabel: string;
  value: OrdenacaoPorData;
  onChange: ChangeEventHandler<HTMLSelectElement>;
}

export default function FiltroOrdemRecentes({ ariaLabel, value, onChange }: FiltroOrdemRecentesProps) {
  return (
    <Select
      icon={HiOutlineSquare2Stack}
      aria-label={ariaLabel}
      value={value}
      onChange={onChange}
    >
      <option value={OrdenacaoPorData.RECENTES}>Mais recentes</option>
      <option value={OrdenacaoPorData.ANTIGOS}>Mais antigos</option>
    </Select>
  );
}