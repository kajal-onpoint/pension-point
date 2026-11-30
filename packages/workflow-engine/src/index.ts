/** Pure workflow evaluation from tenant configuration (docs/04). Implemented in story 1.4. */
export const WORKFLOW_ACTIONS = [
  "SUBMIT",
  "APPROVE",
  "RETURN",
  "REJECT",
  "HOLD",
  "RESUME",
  "REASSIGN",
  "WITHDRAW",
  "STATUS_UPDATE",
] as const;
export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[number];

/** Actions that must carry a written reason, enforced in the API (CLAUDE.md §2.7). */
const REASON_REQUIRED: ReadonlySet<WorkflowAction> = new Set([
  "RETURN",
  "REJECT",
  "HOLD",
  "RESUME",
  "REASSIGN",
  "WITHDRAW",
]);

export function requiresReason(action: WorkflowAction): boolean {
  return REASON_REQUIRED.has(action);
}
