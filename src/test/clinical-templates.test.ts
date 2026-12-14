import { describe, expect, it } from "vitest";
import {
  cleanFields,
  collectAnswers,
  parseAnswers,
  resolveTemplate,
  validateTemplate,
} from "@/services/template-service";
import { specialties } from "@/types/record";
import type { ClinicTemplate, TemplateField } from "@/types/template";

const choice: TemplateField = {
  id: "f1",
  label: "Engajamento",
  type: "escolha",
  options: ["Alto", "Baixo"],
};
const multi: TemplateField = {
  id: "f2",
  label: "Áreas",
  type: "multipla",
  options: ["Fala", "Voz", "Audição"],
};
const text: TemplateField = { id: "f3", label: "Recursos", type: "texto", options: [] };

describe("modelos por especialidade", () => {
  it("cada especialidade tem modelo padrão válido de anamnese e de evolução", () => {
    for (const s of specialties)
      for (const kind of ["anamnese", "evolucao"] as const) {
        const { fields, custom } = resolveTemplate([], s, kind);
        expect(custom).toBe(false);
        expect(fields.length).toBeGreaterThan(0);
        expect(validateTemplate(fields)).toBeNull();
      }
  });
  it("o modelo da clínica substitui o padrão só na especialidade e no tipo configurados", () => {
    const saved: ClinicTemplate[] = [
      { specialty: "Fonoaudiologia", kind: "evolucao", fields: [text], updatedAt: "2026-12-13" },
    ];
    expect(resolveTemplate(saved, "Fonoaudiologia", "evolucao")).toEqual({
      fields: [text],
      custom: true,
    });
    expect(resolveTemplate(saved, "Fonoaudiologia", "anamnese").custom).toBe(false);
    expect(resolveTemplate(saved, "Psicologia", "evolucao").custom).toBe(false);
  });
  it("recusa pergunta de escolha com menos de duas opções e opções repetidas", () => {
    const one = cleanFields([{ ...choice, options: ["Alto", "  "] }]);
    expect(validateTemplate(one)).toBe('Informe pelo menos 2 opções em "Engajamento".');
    expect(validateTemplate([{ ...choice, options: ["Alto", "alto"] }])).toBe(
      'Há opções repetidas em "Engajamento".',
    );
    expect(validateTemplate([text, { ...text, id: "f9" }])).toBe(
      'A pergunta "Recursos" está repetida.',
    );
  });
  it("recusa mais de 20 perguntas", () => {
    const many = Array.from({ length: 21 }, (_, i) => ({ ...text, id: `t${i}`, label: `P ${i}` }));
    expect(validateTemplate(many)).toBe("Use no máximo 20 perguntas por modelo.");
  });
  it("grava só respostas preenchidas e opções que existem no modelo", () => {
    const answers = collectAnswers([choice, multi, text], {
      f1: ["Alto", "Baixo"],
      f2: ["Voz", "Inventada", "Fala"],
      f3: ["   "],
    });
    expect(answers).toEqual([
      { fieldId: "f1", label: "Engajamento", values: ["Alto"] },
      { fieldId: "f2", label: "Áreas", values: ["Fala", "Voz"] },
    ]);
  });
  it("mantém respostas antigas de perguntas que saíram do modelo", () => {
    const previous = [
      { fieldId: "antiga", label: "Pergunta removida", values: ["Sim"] },
      { fieldId: "f3", label: "Recursos", values: ["Jogo"] },
    ];
    expect(collectAnswers([text], { f3: ["Quebra-cabeça"] }, previous)).toEqual([
      { fieldId: "f3", label: "Recursos", values: ["Quebra-cabeça"] },
      { fieldId: "antiga", label: "Pergunta removida", values: ["Sim"] },
    ]);
  });
  it("ignora respostas gravadas em formato inesperado", () => {
    expect(parseAnswers([{ fieldId: "a", label: "L", values: ["x", 3] }, "lixo", null])).toEqual([
      { fieldId: "a", label: "L", values: ["x"] },
    ]);
    expect(parseAnswers({})).toEqual([]);
  });
});
