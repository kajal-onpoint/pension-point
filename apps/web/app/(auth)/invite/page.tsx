import { headers } from "next/headers";
import { tenantCodeForHost } from "../../../lib/tenant";
import { LoginFlow } from "../login/login-flow";

/**
 * Invite link: /invite#<token>. The token sits in the URL fragment so it never reaches a
 * server log; the client reads it and posts it to /auth/invites/accept.
 */
export default async function InvitePage() {
  const tenantCode = tenantCodeForHost((await headers()).get("host"));
  return <LoginFlow tenantCode={tenantCode} next="/" initial="invite" />;
}
