import { headers } from "next/headers";
import { safeNext } from "../../../lib/next-path";
import { resolveTenant } from "../../../lib/tenant";
import { LoginFlow } from "./login-flow";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const { next, reason } = await searchParams;
  const tenant = resolveTenant((await headers()).get("host"));
  const initial =
    reason === "password"
      ? "password"
      : reason === "step-up"
        ? "step-up"
        : reason === "expired"
          ? "expired"
          : undefined;
  return (
    <LoginFlow tenantCode={tenant.code} next={safeNext(next)} {...(initial ? { initial } : {})} />
  );
}
