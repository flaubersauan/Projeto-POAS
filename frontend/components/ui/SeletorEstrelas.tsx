"use client";

import { cn } from "@/lib/utils";
import { HiOutlineStar, HiStar } from "react-icons/hi2";
import { useState, type KeyboardEvent, type PointerEvent } from "react";

interface SeletorEstrelasProps {
  value: number | null;
  onChange: (valor: number) => void;
  disabled?: boolean;
  "aria-invalid"?: boolean;
}

export default function SeletorEstrelas({
  value,
  onChange,
  disabled,
  "aria-invalid": ariaInvalid,
}: SeletorEstrelasProps) {
  const [preview, setPreview] = useState<number | null>(null);
  const exibido = preview ?? value ?? 0;

  function calcularNota(
    indice: number,
    event: PointerEvent<HTMLSpanElement>,
  ): number {
    const rect = event.currentTarget.getBoundingClientRect();
    const metadeEsquerda = event.clientX - rect.left < rect.width / 2;
    return indice + (metadeEsquerda ? 0.5 : 1);
  }

  function handleTeclado(event: KeyboardEvent<HTMLSpanElement>) {
    if (disabled) return;
    let proxima = value ?? 0;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") proxima += 0.5;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") proxima -= 0.5;
    else if (event.key === "Home") proxima = 0.5;
    else if (event.key === "End") proxima = 5;
    else return;
    event.preventDefault();
    onChange(Math.min(5, Math.max(0.5, proxima)));
  }

  const valorTexto =
    value === null
      ? "Nenhuma nota selecionada"
      : `${value.toLocaleString("pt-BR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })} de 5 estrelas`;

  return (
    <span
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Nota"
      aria-valuemin={0.5}
      aria-valuemax={5}
      aria-valuenow={value ?? undefined}
      aria-valuetext={valorTexto}
      aria-invalid={ariaInvalid}
      aria-disabled={disabled}
      onKeyDown={handleTeclado}
      onPointerLeave={() => setPreview(null)}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-primary",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      {Array.from({ length: 5 }, (_, indice) => {
        const preenchimento = Math.min(1, Math.max(0, exibido - indice));
        return (
          <span
            key={indice}
            aria-hidden="true"
            className="relative size-7"
            onPointerMove={(event) => {
              if (!disabled) setPreview(calcularNota(indice, event));
            }}
            onPointerDown={(event) => {
              if (!disabled) {
                event.preventDefault();
                onChange(calcularNota(indice, event));
              }
            }}
          >
            <HiOutlineStar className="absolute inset-0 size-full text-foreground-muted" />
            {preenchimento > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden text-star"
                style={{ width: `${preenchimento * 100}%` }}
              >
                <HiStar className="size-7 max-w-none" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
