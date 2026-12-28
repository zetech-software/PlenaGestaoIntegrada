import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
import {
  filterAccess,
  lastSeenText,
  summarizeAccess,
  type AccessRow,
} from "@/services/access-report";

const row = (p: Partial<AccessRow>): AccessRow => ({
  userId: "u",
  name: "Pessoa",
  email: "p@x.com",
  tenantId: "t1",
  tenantName: "Clínica A",
  roles: [],
  loginsTotal: 0,
  logins30d: 0,
  loginsToday: 0,
  lastLoginAt: null,
  lastSeenOn: null,
  seenToday: false,
  ...p,
});
const rows = [
  row({
    userId: "a",
    name: "Ana",
    loginsTotal: 5,
    logins30d: 3,
    loginsToday: 2,
    seenToday: true,
    lastSeenOn: "2026-12-07",
  }),
  row({ userId: "b", name: "Bia", loginsTotal: 1, logins30d: 1, lastSeenOn: "2026-12-01" }),
  row({ userId: "c", name: "Caio", tenantId: "t2", tenantName: "Clínica B" }),
];

describe("acompanhamento de acessos", () => {
  it("soma logins e conta quem entrou no dia", () => {
    expect(summarizeAccess(rows)).toEqual({
      people: 3,
      seenToday: 1,
      loginsToday: 2,
      logins30d: 4,
      never: 1,
    });
  });
  it("separa quem entrou hoje, quem não entrou e quem nunca entrou", () => {
    const f = (show: "hoje" | "ausentes" | "nunca") =>
      filterAccess(rows, { query: "", tenantId: "todos", show }).map((r) => r.name);
    expect(f("hoje")).toEqual(["Ana"]);
    expect(f("ausentes")).toEqual(["Bia", "Caio"]);
    expect(f("nunca")).toEqual(["Caio"]);
  });
  it("filtra por cliente e busca", () => {
    expect(filterAccess(rows, { query: "", tenantId: "t2", show: "todos" })).toHaveLength(1);
    expect(filterAccess(rows, { query: "bia", tenantId: "todos", show: "todos" })[0]?.name).toBe(
      "Bia",
    );
  });
  it("descreve a presença do dia", () => {
    const fmt = (d: string) => d;
    expect(lastSeenText(rows[0]!, fmt)).toBe("Entrou hoje");
    expect(lastSeenText(rows[1]!, fmt)).toBe("Último acesso em 2026-12-01");
    expect(lastSeenText(rows[2]!, fmt)).toBe("Nunca entrou");
  });
});
