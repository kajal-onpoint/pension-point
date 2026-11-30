import type { PermissionCode } from "@pp/shared";

/** A nav item with `anyOf: null` is open to every signed-in user; otherwise one listed permission is needed. */
export function navAllowed(
  anyOf: readonly PermissionCode[] | null,
  permissions: readonly string[],
): boolean {
  if (anyOf === null) return true;
  const held = new Set(permissions);
  return anyOf.some((p) => held.has(p));
}
