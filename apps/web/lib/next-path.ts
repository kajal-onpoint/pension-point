/** Only same-site relative paths are allowed as a post-login destination (no open redirect). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !/^\/(?![/\\])[^\s]*$/.test(next)) return "/";
  return next === "/login" || next.startsWith("/login?") ? "/" : next;
}
