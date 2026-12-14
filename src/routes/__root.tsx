import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppLayout } from "@/components/neuro/app-layout";
import { FamilyPortal } from "@/components/neuro/family-portal";
import { isFamilyAccount } from "@/services/permissions";
import { StudentsProvider } from "@/hooks/use-students";
import { SessionsProvider } from "@/hooks/use-sessions";
import { RecordsProvider } from "@/hooks/use-records";
import { PlansProvider } from "@/hooks/use-plans";
import { AuditProvider } from "@/hooks/use-audit";
import { ConsentsProvider } from "@/hooks/use-consents";
import { WaitlistProvider } from "@/hooks/use-waitlist";
import { FinanceProvider } from "@/hooks/use-finance";
import { TenantsProvider } from "@/hooks/use-tenants";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { LoginScreen } from "@/components/neuro/login-screen";
import { NewPasswordScreen } from "@/components/neuro/new-password-screen";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </Button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#173E43" },
      { name: "apple-mobile-web-app-title", content: "Plena" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { title: "Plena Gestão Integrada" },
      {
        name: "description",
        content:
          "Tecnologia para acompanhar o desenvolvimento, a aprendizagem e o cuidado de pacientes e alunos.",
      },
      { property: "og:title", content: "Plena Gestão Integrada" },
      {
        property: "og:description",
        content:
          "Tecnologia para acompanhar o desenvolvimento, a aprendizagem e o cuidado de pacientes e alunos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Toaster />
      <AuthProvider>
        <AuthGate>
          <Workspace />
        </AuthGate>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Responsável vê só o Portal da Família; a equipe recebe o espaço da clínica com os dados dela. */
function Workspace() {
  const { role, guardian } = useAuth();
  if (isFamilyAccount(role, guardian)) return <FamilyPortal />;
  return (
          <TenantsProvider>
            <AuditProvider>
              <StudentsProvider>
                <ConsentsProvider>
                  <WaitlistProvider>
                    <FinanceProvider>
                      <SessionsProvider>
                        <RecordsProvider>
                          <PlansProvider>
                            <AppLayout>
                              <Outlet />
                            </AppLayout>
                          </PlansProvider>
                        </RecordsProvider>
                      </SessionsProvider>
                    </FinanceProvider>
                  </WaitlistProvider>
                </ConsentsProvider>
              </StudentsProvider>
            </AuditProvider>
          </TenantsProvider>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { session, ready, recovering, finishRecovery } = useAuth();
  if (!ready) return <div className="login-shell" aria-busy="true" />;
  if (!session) return <LoginScreen />;
  if (recovering) return <NewPasswordScreen onDone={finishRecovery} />;
  return <div key={session.user.id} className="contents">{children}</div>;
}
