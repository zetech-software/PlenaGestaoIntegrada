export type StudentStatus = "Ativo" | "Em avaliação" | "Inativo";
export interface Student {
  id: string;
  name: string;
  birthDate: string;
  school: string;
  grade: string;
  guardian: string;
  relationship: string;
  /** CPF do responsável, só números; vazio quando não informado. */
  guardianCpf?: string | undefined;
  phone: string;
  email: string;
  status: StudentStatus;
  startDate: string;
  notes: string;
  tone: "green" | "warm" | "info";
  /** Foto para identificação rápida (URL assinada; uploads usam data URL transitória). */
  photo?: string | undefined;
  emergencyName?: string | undefined;
  emergencyPhone?: string | undefined;
  allergies?: string | undefined;
  foodIntolerances?: string | undefined;
  seizureHistory?: string | undefined;
  healthNotes?: string | undefined;
  /** Horas contratadas no pacote (ex.: 12 ou 24); vazio quando não há pacote. */
  packageHours?: number | undefined;
}
export type StudentPatch = Partial<Omit<Student, "id" | "tone" | "startDate">>;
export type StudentDraft = Omit<Student, "id" | "tone" | "startDate">;
export interface StudentService {
  list(): Promise<Student[]>;
  get(id: string): Promise<Student | undefined>;
  create(draft: StudentDraft): Promise<Student>;
  update(id: string, patch: StudentPatch): Promise<Student>;
}
