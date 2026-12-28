import { clinicalToday } from "@/services/clinical-date";
import { demoDate } from "@/data/demo-students";
import type {
  Anamnesis,
  AnamnesisDraft,
  RecordDraft,
  RecordEntry,
  RecordService,
} from "@/types/record";

export const MIN_TEXT = 10;
/** Retorna mensagem de erro ou null. Queixa principal é obrigatória. */
export function validateAnamnesis(draft: AnamnesisDraft) {
  if (draft.mainComplaint.trim().length < MIN_TEXT)
    return `Descreva a queixa principal com pelo menos ${MIN_TEXT} caracteres.`;
  return null;
}
/** Registro de sessão exige data e objetivos; observações são opcionais. */
export function validateRecord(draft: RecordDraft) {
  if (!draft.date) return "Informe a data da sessão.";
  if (draft.date > clinicalToday()) return "Não é possível registrar uma sessão futura.";
  if (draft.objectives.trim().length < MIN_TEXT)
    return `Descreva os objetivos com pelo menos ${MIN_TEXT} caracteres.`;
  return null;
}
/** Só há o que aprovar quando a sessão tem observações escritas. */
export function canShareObservations(record: Pick<RecordEntry, "observations">) {
  return record.observations.trim().length > 0;
}
/** Mais recente primeiro. */
export function recordsFor(records: RecordEntry[], studentId: string) {
  return records
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => b.date.localeCompare(a.date));
}
export function evolutionSummary(records: RecordEntry[]) {
  return {
    total: records.length,
    advanced: records.filter((r) => r.evolution === "Avançou").length,
    attention: records.filter((r) => r.evolution === "Precisa de atenção").length,
  };
}
// Troque por um adaptador Supabase/REST que implemente RecordService quando o banco existir.
export class DemoRecordService implements RecordService {
  private anamneses: Anamnesis[];
  private records: RecordEntry[];
  private seq = 0;
  constructor(anamneses: Anamnesis[], records: RecordEntry[]) {
    this.anamneses = anamneses.map((a) => ({ ...a }));
    this.records = records.map((r) => ({ ...r }));
  }
  async listAnamneses() {
    return this.anamneses.map((a) => ({ ...a }));
  }
  async listRecords() {
    return this.records.map((r) => ({ ...r }));
  }
  async saveAnamnesis(draft: AnamnesisDraft) {
    const error = validateAnamnesis(draft);
    if (error) throw new Error(error);
    const saved: Anamnesis = { ...draft, updatedAt: demoDate };
    this.anamneses = [...this.anamneses.filter((a) => a.studentId !== draft.studentId), saved];
    return { ...saved };
  }
  async addRecord(draft: RecordDraft) {
    const error = validateRecord(draft);
    if (error) throw new Error(error);
    const entry: RecordEntry = { ...draft, id: `reg-${++this.seq}` };
    this.records = [...this.records, entry];
    return { ...entry };
  }
  async setFamilyObservations(id: string, approved: boolean) {
    const target = this.records.find((r) => r.id === id);
    if (!target) throw new Error("Registro não encontrado.");
    if (approved && !canShareObservations(target))
      throw new Error("Este registro não tem observações.");
    this.records = this.records.map((r) =>
      r.id === id ? { ...r, familyObservations: approved } : r,
    );
  }
}
