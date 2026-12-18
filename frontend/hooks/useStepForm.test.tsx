// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import type { FieldPath, UseFormSetFocus, UseFormTrigger } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import z from "zod";
import useStepForm from "./useStepForm";

const schema = z.object({
  nome: z.string().min(1),
  email: z.email(),
});
type FormValues = z.infer<typeof schema>;

describe("useStepForm", () => {
  it("avança após validar o campo atual e mantém a etapa quando inválido", async () => {
    const camposFocados: FieldPath<FormValues>[] = [];
    let valido = true;
    const trigger: UseFormTrigger<FormValues> = async () => valido;
    const setFocus: UseFormSetFocus<FormValues> = (name) => {
      camposFocados.push(name);
    };
    const triggerSpy = vi.fn(trigger);
    const { result } = renderHook(() =>
      useStepForm(schema, triggerSpy, setFocus),
    );

    expect(result.current.step).toBe(0);
    expect(result.current.fields).toEqual(["nome", "email"]);

    await act(async () => {
      await result.current.handleNextStep();
    });

    expect(triggerSpy).toHaveBeenLastCalledWith("nome");
    expect(result.current.step).toBe(1);
    expect(camposFocados).toContain("email");

    valido = false;
    await act(async () => {
      await result.current.handleNextStep();
    });

    expect(triggerSpy).toHaveBeenLastCalledWith("email");
    expect(result.current.step).toBe(1);
  });
});
