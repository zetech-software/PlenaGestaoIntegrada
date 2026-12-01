export type SessionStatus = "Pendente" | "Confirmado" | "Realizado" | "Faltou" | "Cancelado";
export const sessionStatuses: SessionStatus[] = [
  "Pendente",
  "Confirmado",
  "Realizado",
  "Faltou",
  "Cancelado",
];
export interface Session {
  id: string;
  studentId: string;
  therapistId: string;
  secondTherapistId?: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  duration: number; // minutos
  type: string;
  status: SessionStatus;
}
export type SessionDraft = Omit<Session, "id" | "status">;
export interface SessionService {
  list(): Promise<Session[]>;
  create(draft: SessionDraft): Promise<Session>;
  createMany(drafts: SessionDraft[]): Promise<Session[]>;
  setStatus(id: string, status: SessionStatus): Promise<void>;
  listBlocks(): Promise<ScheduleBlock[]>;
  addBlock(draft: ScheduleBlockDraft): Promise<ScheduleBlock>;
  removeBlock(id: string): Promise<void>;
}
/** Período em que o profissional não atende (datas inclusivas). */
export interface ScheduleBlock {
  id: string;
  therapistId: string;
  startDate: string;
  endDate: string;
  reason: string;
}
export type ScheduleBlockDraft = Omit<ScheduleBlock, "id">;
