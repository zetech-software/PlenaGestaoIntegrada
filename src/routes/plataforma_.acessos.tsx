import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, CircleDashed, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DemoFooter } from "@/components/neuro/student-ui";
import { useAuth } from "@/hooks/use-auth";
import { canAccess } from "@/services/permissions";
import { formatDate } from "@/services/student-service";
import {
  filterAccess,
  lastSeenText,
  loadAccessReport,
  summarizeAccess,
  type AccessFilter,
} from "@/services/access-report";

export const Route = createFileRoute("/plataforma_/acessos")({
  head: () => ({
    meta: [
      { title: "Acessos ao sistema | Plena Gestão Integrada" },
      {
        name: "description",
        content: "Acompanhe quantos logins cada pessoa fez e quem entrou no sistema hoje.",
      },
      { property: "og:title", content: "Acessos ao sistema | Plena Gestão Integrada" },
      {
        property: "og:description",
        content: "Logins por pessoa e presença diária no sistema, por cliente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccessPage,
});

const two = (n: number) => String(n).padStart(2, "0");
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

function AccessPage() {
  const { role } = useAuth();
  const allowed = canAccess(role, "plataforma");
  const report = useQuery({
    queryKey: ["access-report"],
    queryFn: loadAccessReport,
    enabled: allowed,
  });
  const [query, setQuery] = useState("");
  const [tenantId, setTenantId] = useState("todos");
  const [show, setShow] = useState<AccessFilter>("todos");
  const all = report.data ?? [];
  const summary = summarizeAccess(all);
  const rows = filterAccess(all, { query, tenantId, show });
  const tenants = Array.from(
    new Map(all.map((r) => [r.tenantId ?? "plataforma", r.tenantName])).entries(),
  );
  const loading = report.isPending && allowed;

  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Activity size={15} /> PLATAFORMA
          </div>
          <h1>Acessos ao sistema</h1>
          <p>Quantos logins cada pessoa fez e quem entrou no sistema hoje.</p>
        </div>
        <div className="heading-actions">
          <Button
            variant="outline"
            disabled={report.isFetching}
            onClick={() => void report.refetch()}
          >
            <RefreshCw size={15} /> Atualizar
          </Button>
        </div>
      </div>
      <div className="demo-note">
        A contagem começou em 07/12/2026: entradas anteriores a essa data não aparecem. "Entrou
        hoje" considera quem abriu o sistema no dia, mesmo sem digitar a senha de novo.
      </div>
      <div className="stats-grid" aria-busy={loading}>
        <article className="stat-card">
          <div className="stat-top">
            <span>Entraram hoje</span>
          </div>
          <div className="stat-value" data-testid="seen-today">
            {loading ? "—" : two(summary.seenToday)}
          </div>
          <div className="stat-foot">de {summary.people} pessoa(s)</div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Logins hoje</span>
          </div>
          <div className="stat-value">{loading ? "—" : two(summary.loginsToday)}</div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Logins em 30 dias</span>
          </div>
          <div className="stat-value">{loading ? "—" : two(summary.logins30d)}</div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Nunca entraram</span>
          </div>
          <div className="stat-value">{loading ? "—" : two(summary.never)}</div>
          <div className="stat-foot">Desde o início da contagem</div>
        </article>
      </div>
      <div className="filter-bar">
        <div className="search-field">
          <Search />
          <Input
            aria-label="Buscar pessoa"
            placeholder="Buscar por nome, e-mail ou cliente..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select value={tenantId} onValueChange={setTenantId}>
          <SelectTrigger aria-label="Filtrar por cliente" className="filter-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os clientes</SelectItem>
            {tenants.map(([id, name]) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={show} onValueChange={(v) => setShow(v as AccessFilter)}>
          <SelectTrigger aria-label="Filtrar por acesso" className="filter-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas as pessoas</SelectItem>
            <SelectItem value="hoje">Entraram hoje</SelectItem>
            <SelectItem value="ausentes">Não entraram hoje</SelectItem>
            <SelectItem value="nunca">Nunca entraram</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="schedule" aria-busy={loading}>
        {loading ? <p role="status">Carregando acessos...</p> : null}
        {report.isError ? (
          <p role="alert" className="text-destructive p-4">
            Não foi possível carregar os acessos.
          </p>
        ) : null}
        {!loading && !report.isError && rows.length === 0 ? (
          <p className="text-muted-foreground p-4">Nenhuma pessoa encontrada.</p>
        ) : null}
        {rows.map((r) => (
          <div className="appointment flex-wrap" key={r.userId} data-testid="access-row">
            <span className="avatar" aria-hidden="true">
              {r.seenToday ? <CheckCircle2 size={16} /> : <CircleDashed size={16} />}
            </span>
            <div className="appointment-info min-w-40">
              <strong>{r.name}</strong>
              <small>
                {r.tenantName} · {r.roles.join(", ") || "Sem perfil"} · {r.email}
              </small>
              <small>
                {r.loginsTotal} {r.loginsTotal === 1 ? "login" : "logins"} no total ·{" "}
                {r.logins30d} em 30 dias · {r.loginsToday} hoje
                {r.lastLoginAt ? ` · último login em ${dateTime(r.lastLoginAt)}` : ""}
              </small>
            </div>
            <span className={`status ${r.seenToday ? "" : "muted"}`}>
              {lastSeenText(r, formatDate)}
            </span>
          </div>
        ))}
      </div>
      <DemoFooter />
    </main>
  );
}
