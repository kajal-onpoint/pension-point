/**
 * Where a tenant's own staff site lives, worked out from the host the platform console is on:
 * tmc.pensionpoint.in → kmc.pensionpoint.in, tmc.localhost:3000 → kmc.localhost:3000.
 * Returns null on a host with no tenant label (e.g. a *.vercel.app preview), where the
 * tenant has no address of its own until a wildcard domain is set up.
 */
export function tenantOrigin(code: string, protocol: string, host: string): string | null {
  const [hostname = "", port] = host.toLowerCase().split(":");
  const labels = hostname.split(".");
  const sub = code.toLowerCase();
  const withPort = (h: string) => `${protocol}//${h}${port ? `:${port}` : ""}`;
  if (hostname === "localhost") return withPort(`${sub}.localhost`);
  if (labels.length === 2 && labels[1] === "localhost") return withPort(`${sub}.localhost`);
  if (labels.length >= 3 && /^[a-z][a-z0-9]{1,9}$/.test(labels[0]!)) {
    return withPort([sub, ...labels.slice(1)].join("."));
  }
  return null;
}

/** Full invite URL on the tenant's own site, or null when the tenant has no address yet. */
export function inviteUrl(
  code: string,
  linkPath: string,
  loc: { protocol: string; host: string },
): string | null {
  const origin = tenantOrigin(code, loc.protocol, loc.host);
  return origin ? `${origin}${linkPath}` : null;
}
