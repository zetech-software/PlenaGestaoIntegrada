import { beforeEach, describe, expect, it, vi } from "vitest";
const { role, gateway, tier } = vi.hoisted(() => ({
  role: vi.fn(),
  gateway: vi.fn(),
  tier: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (fn: unknown) => fn,
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ eq: () => ({ single: tier }) }) }),
  },
}));
vi.mock("@/lib/paddle.server", () => ({ gatewayFetch: gateway }));
import { prepareSubscriptionCheckout } from "@/utils/payments.functions";

const context = () => ({
  userId: "admin",
  supabase: {
    rpc: role,
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: "clinic",
              seats: 1,
              tier_id: "tier",
              owner_email: "ficticio@example.test",
            },
          }),
        }),
      }),
    }),
  },
});
describe("renovação após o fim do período pago", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    role.mockImplementation(async (name: string) => ({
      data: name === "has_role" ? true : "clinic",
    }));
    tier.mockResolvedValue({ data: { code: "consultorio", included_seats: 1 } });
    gateway.mockImplementation(async () => Response.json({ data: [{ id: "price-test" }] }));
  });
  it("administrador pode contratar sem exigir acesso clínico vigente", async () => {
    const result = await Reflect.apply(prepareSubscriptionCheckout, undefined, [
      {
        data: { environment: "live", annual: false },
        context: context(),
      },
    ]);
    expect(result).toMatchObject({
      tenantId: "clinic",
      items: [{ priceId: "price-test", quantity: 1 }],
    });
    expect(role).toHaveBeenCalledWith("has_role", { _user_id: "admin", _role: "admin" });
    expect(role).not.toHaveBeenCalledWith("is_tenant_admin");
    expect(role).not.toHaveBeenCalledWith("tenant_is_active");
  });
  it("conta sem perfil de administrador não contrata", async () => {
    role.mockResolvedValue({ data: false });
    await expect(
      Reflect.apply(prepareSubscriptionCheckout, undefined, [
        {
          data: { environment: "live", annual: false },
          context: context(),
        },
      ]),
    ).rejects.toThrow("Só o administrador");
    expect(gateway).not.toHaveBeenCalled();
  });
});
