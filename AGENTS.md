<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep input-mask formatting in pure browser-safe helpers and use the shared MaskedInput for editing; masks must preserve caret behavior without replacing document validation.

- Keep WhatsApp assistant settings tenant-scoped in Cloud with staff-only access; never simulate a connected number or enable automation before per-tenant Meta authorization and durable message processing exist.

- The home page selects the therapist dashboard by role and consumes only RLS-filtered student/session providers; account switching clears query data and remounts providers per user to avoid cross-account state reuse.
- User administration lists tenant-scoped persisted students for assignments and writes both student_id and student_ref; database tenant policies cannot verify in-memory fixture IDs.

- Render the FullCalendar agenda in a lazy client-only module; map session wall-clock times with pure calendar utilities to preserve SSR boundaries and testable scheduling.
- Store joint appointments as one persisted session with an optional secondTherapistId; use sessionTherapistIds for conflicts, calendar filters and attendance so both professionals reserve the same time without duplicating the student's appointment.
- Keep the shared application shell and clinical providers around the root Outlet; Cloud adapters persist clinical edits and RLS enforces clinic/student access.
- Keep student types, fixture data, service adapters, hooks and visual components in separate modules; future REST adapters implement StudentService without changing the presentation layer.
- Put demo filtering and date calculations in browser-safe service utilities and test them independently; do not add server logic for a demonstration-only delivery.
- Give each content page its own file route and metadata; deferred modules are disabled navigation entries rather than placeholder pages.
- Auth gate lives in the root route around the app shell (inline login screen); Cloud persists accounts, students, sessions, anamneses and records through browser adapters with RLS.
- Student sub-pages (anamnese, prontuário) use un-nested `$id_` routes so they render as full pages independent of the profile.
- Access rules live in pure helpers in src/services/permissions.ts; roles and therapist-student links are stored in Lovable Cloud with RLS, and only a server function using the admin client (after a has_role check) creates accounts.
- Planos de intervenção (PEI/PTI) e relatórios seguem o mesmo padrão em memória: tipos, dados fictícios, serviço puro testável e provider; os profissionais dos relatórios, painel e agenda vêm da consulta tenant-scoped `list_therapists()`, sem e-mails. A exportação em PDF usa a impressão do navegador com `PrintHeader`/`PrintFooter` (marca Plena).
- O operador da plataforma (perfil `plataforma`) só abre `/plataforma` e nunca recebe perfil clínico; o perfil não é atribuível pela tela de Usuários nem pela função que cria usuários (use `ClinicRole`, não `AppRole`, nesses pontos). Isolamento por clínica é regra de banco: toda tabela clínica tem `tenant_id` (default `current_tenant_id()`) e uma política restritiva por clínica ativa; clientes são criados só pela função `provisionTenant`, e `docs/rls/casos.sh` cobre esses casos.
- A função de IA (`suggestActivities`) exige usuário de uma clínica ativa, confere o consentimento de IA no servidor (`has_active_consent`) e limita o uso por usuário e por clínica (`src/services/ai-access.ts`). Aluno com id que não é UUID (demonstração em memória) é recusado, porque o servidor não consegue conferir o consentimento dele. Para manter a demonstração, defina `AI_ALLOW_DEMO_STUDENTS=true` no ambiente do servidor; remova a chave quando os alunos vierem do banco.
- Cabeçalhos de segurança ficam em `src/lib/security-headers.ts` (puro e testado) e são aplicados em `src/server.ts`. O nonce da CSP é criado por requisição em `src/lib/csp-nonce.ts` e entregue ao roteador em `src/router.tsx` (`ssr.nonce`). Não adicione script inline sem nonce nem `style-src`/`script-src` com `unsafe-inline` para scripts. A CSP completa é opt-in (`CSP_ENFORCE=true`); a diferença entre relatar e impor está documentada no `README.md`.
- A assinatura dos clientes usa os pagamentos integrados: preços com IDs `<tier>_monthly|yearly` e `vaga_extra_*` (itens montados em `src/services/subscription-items.ts`); o webhook `/api/public/payments/webhook` registra pagamentos em `tenant_payments` (idempotente por `external_id`) e só estende `valid_until` no ambiente real, para testes não mexerem na validade.
- Store photo paths and attachment metadata in Cloud; private files use tenant/student/random-name paths and authenticated downloads checked against current assignment-based RLS, never bearer signed links, so revoked access cannot fetch more files. Derive package balances from persisted Realizado session durations to avoid duplicate debits. The school history export never includes clinical observations.

- Use session_reservations as a trigger-maintained calendar occupancy ledger for both therapists; exclusion constraints prevent concurrent bookings even for appointments hidden by RLS.
- Seed fictitious clinical data only in migrations for the designated demonstration tenant; never copy fixtures into new clients or seed on page load.

- Remaining demo plan/charge fixtures map only to fixed Pilot student UUIDs; their adapters stay in memory until those modules are explicitly migrated.
- Waitlist uses Cloud RLS; its scheduling RPC saves sessions and completes the queue entry in one transaction so conflicts never falsely conclude a pending request.
- Session status changes atomically append immutable attendance events via a database trigger; the record page displays these separately from clinical evolution to avoid automatic clinical assessments.
- Student links grant access only with an active terapeuta role (`can_see_student`, students SELECT policy).
- Operator temp passwords: never-signed-in owners only; others get a recovery e-mail.
- `package_hours` is staff-only by DB trigger.
