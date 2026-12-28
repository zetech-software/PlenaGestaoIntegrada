import type { Specialty } from "@/types/record";
import type { TemplateField, TemplateKind } from "@/types/template";

const t = (id: string, label: string): TemplateField => ({ id, label, type: "texto", options: [] });
const c = (id: string, label: string, options: string[]): TemplateField => ({
  id,
  label,
  type: "escolha",
  options,
});
const m = (id: string, label: string, options: string[]): TemplateField => ({
  id,
  label,
  type: "multipla",
  options,
});
const engagement = ["Participou com autonomia", "Participou com apoio", "Pouca participação"];

// Modelos de partida: descrevem o que foi relatado ou observado, nunca um diagnóstico.
export const defaultTemplates: Record<Specialty, Record<TemplateKind, TemplateField[]>> = {
  Neuropsicopedagogia: {
    anamnese: [
      m("npp-an-1", "Dificuldades relatadas na aprendizagem", [
        "Leitura",
        "Escrita",
        "Matemática",
        "Atenção",
        "Memória",
        "Organização",
      ]),
      c("npp-an-2", "Rotina de estudos em casa", ["Organizada", "Irregular", "Não há rotina"]),
      t("npp-an-3", "Como a criança reage às tarefas escolares"),
    ],
    evolucao: [
      m("npp-ev-1", "Funções trabalhadas", [
        "Atenção",
        "Memória",
        "Funções executivas",
        "Linguagem",
        "Raciocínio lógico",
      ]),
      c("npp-ev-2", "Engajamento na sessão", engagement),
      t("npp-ev-3", "Recursos utilizados"),
    ],
  },
  Psicologia: {
    anamnese: [
      m("psi-an-1", "Queixas relatadas pela família", [
        "Comportamento",
        "Emoções",
        "Sono",
        "Alimentação",
        "Convívio social",
        "Escola",
      ]),
      c("psi-an-2", "Acompanhamento psicológico anterior", ["Sim", "Não", "Não informado"]),
      t("psi-an-3", "Mudanças recentes na rotina ou na família"),
    ],
    evolucao: [
      m("psi-ev-1", "Temas trabalhados", [
        "Regulação emocional",
        "Habilidades sociais",
        "Rotina",
        "Autoestima",
        "Orientação à família",
      ]),
      c("psi-ev-2", "Humor observado na sessão", ["Tranquilo", "Agitado", "Retraído", "Oscilante"]),
      c("psi-ev-3", "Engajamento na sessão", engagement),
    ],
  },
  Fonoaudiologia: {
    anamnese: [
      m("fon-an-1", "Áreas de queixa", [
        "Fala",
        "Linguagem",
        "Leitura e escrita",
        "Voz",
        "Mastigação e deglutição",
        "Audição",
      ]),
      c("fon-an-2", "Hábitos orais relatados", [
        "Nenhum",
        "Chupeta",
        "Mamadeira",
        "Sucção de dedo",
      ]),
      t("fon-an-3", "Primeiras palavras e frases (idade aproximada)"),
    ],
    evolucao: [
      m("fon-ev-1", "Aspectos trabalhados", [
        "Articulação",
        "Vocabulário",
        "Compreensão",
        "Consciência fonológica",
        "Motricidade orofacial",
      ]),
      c("fon-ev-2", "Desempenho nas atividades", [
        "Realizou sem apoio",
        "Realizou com modelo",
        "Realizou com apoio físico",
        "Não realizou",
      ]),
      t("fon-ev-3", "Orientações para casa"),
    ],
  },
  "Terapia ocupacional": {
    anamnese: [
      m("to-an-1", "Atividades do dia a dia com dificuldade", [
        "Alimentação",
        "Vestuário",
        "Higiene",
        "Brincar",
        "Escrita",
        "Sono",
      ]),
      m("to-an-2", "Sensibilidades relatadas", [
        "Sons",
        "Texturas",
        "Luzes",
        "Movimento",
        "Nenhuma",
      ]),
      t("to-an-3", "Brincadeiras e interesses preferidos"),
    ],
    evolucao: [
      m("to-ev-1", "Áreas trabalhadas", [
        "Coordenação motora fina",
        "Coordenação motora global",
        "Integração sensorial",
        "Autonomia nas atividades diárias",
        "Brincar",
      ]),
      c("to-ev-2", "Nível de apoio necessário", ["Independente", "Apoio verbal", "Apoio físico"]),
      t("to-ev-3", "Adaptações e recursos utilizados"),
    ],
  },
  Psicopedagogia: {
    anamnese: [
      m("pp-an-1", "Dificuldades relatadas pela escola ou família", [
        "Leitura",
        "Escrita",
        "Matemática",
        "Interpretação de texto",
        "Organização do material",
      ]),
      c("pp-an-2", "Reforço escolar atual", ["Sim", "Não", "Não informado"]),
      t("pp-an-3", "Relação da criança com a escola e os estudos"),
    ],
    evolucao: [
      m("pp-ev-1", "Conteúdos trabalhados", [
        "Leitura",
        "Escrita",
        "Matemática",
        "Jogos e raciocínio",
        "Organização dos estudos",
      ]),
      c("pp-ev-2", "Engajamento na sessão", engagement),
      t("pp-ev-3", "Material utilizado"),
    ],
  },
  Fisioterapia: {
    anamnese: [
      m("fis-an-1", "Queixas motoras relatadas", [
        "Equilíbrio",
        "Marcha",
        "Postura",
        "Força",
        "Coordenação",
        "Dor",
      ]),
      c("fis-an-2", "Uso de órtese ou dispositivo de apoio", ["Sim", "Não", "Não informado"]),
      t("fis-an-3", "Marcos motores relatados (sentar, engatinhar, andar)"),
    ],
    evolucao: [
      m("fis-ev-1", "Condutas realizadas", [
        "Alongamento",
        "Fortalecimento",
        "Treino de equilíbrio",
        "Treino de marcha",
        "Orientação postural",
      ]),
      c("fis-ev-2", "Tolerância à atividade", ["Boa", "Moderada", "Baixa"]),
      t("fis-ev-3", "Orientações para casa"),
    ],
  },
};
