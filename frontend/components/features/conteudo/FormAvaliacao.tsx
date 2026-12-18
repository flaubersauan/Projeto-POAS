"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import Button from "@/components/ui/Button";
import SeletorEstrelas from "@/components/ui/SeletorEstrelas";
import {
  avaliacaoSchema,
  type AvaliacaoFormData,
} from "@/lib/schemas/avaliacao";
import { HiOutlinePaperAirplane } from "react-icons/hi2";

interface FormAvaliacaoProps {
  valoresIniciais?: AvaliacaoFormData;
  onSubmit: (dados: AvaliacaoFormData) => Promise<void>;
  onCancelar?: () => void;
  enviando: boolean;
  variante: "inline" | "modal";
}

export default function FormAvaliacao({
  valoresIniciais,
  onSubmit,
  onCancelar,
  enviando,
  variante,
}: FormAvaliacaoProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AvaliacaoFormData>({
    resolver: zodResolver(avaliacaoSchema),
    defaultValues: {
      ...(valoresIniciais
        ? { estrelas: valoresIniciais.estrelas }
        : {}),
      comentario: valoresIniciais?.comentario ?? "",
    },
  });

  const comentario = useWatch({ control, name: "comentario" }) ?? "";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={variante === "modal" ? "space-y-5" : "space-y-3"}
    >
      <Controller
        control={control}
        name="estrelas"
        render={({ field }) => (
          <div>
            <SeletorEstrelas
              value={field.value ?? null}
              onChange={field.onChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.estrelas)}
            />
            {errors.estrelas && (
              <p className="mt-1 text-sm text-red-400" role="alert">
                {errors.estrelas.message}
              </p>
            )}
          </div>
        )}
      />

      <div>
        <label htmlFor={`comentario-${variante}`} className="sr-only">
          Comentário
        </label>
        <div className="relative">
          <textarea
            id={`comentario-${variante}`}
            rows={variante === "modal" ? 5 : 3}
            maxLength={1000}
            disabled={enviando}
            placeholder="Adicionar review"
            {...register("comentario")}
            className="w-full resize-none rounded-lg border border-input-border bg-input px-3 py-2 pr-14 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
          />
          {variante === "inline" && (
            <button
              type="submit"
              disabled={enviando}
              aria-label={enviando ? "Enviando avaliação" : "Enviar avaliação"}
              className="cursor-pointer absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
            >
              <HiOutlinePaperAirplane aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-3">
          {errors.comentario ? (
            <p className="text-sm text-red-400" role="alert">
              {errors.comentario.message}
            </p>
          ) : (
            <span />
          )}
          <span className="text-xs text-foreground-muted">
            {comentario.length}/1000
          </span>
        </div>
      </div>

      {variante === "modal" && (
        <div className="flex justify-end gap-3">
          {onCancelar && (
            <Button
              type="button"
              variant="secondary"
              disabled={enviando}
              onClick={onCancelar}
            >
              Cancelar
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={enviando}>
            {enviando ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      )}
    </form>
  );
}
