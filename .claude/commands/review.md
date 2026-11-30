---
description: Pre-merge review of the current branch against Pension Point standards
---
Review the diff of the current branch against `main`:
1. Does it satisfy the story's acceptance criteria (docs/01, docs/12)? List any gaps.
2. CLAUDE.md non-negotiables 1–11: any violation is a blocker.
3. Tests: unit, API (including permission-denied and cross-tenant-denied) and golden cases present and meaningful? Any expected values changed (blocker unless justified by a new rule revision)?
4. Data: migrations reversible? RLS on new tables? Indexes for queue and list queries?
5. UX: i18n keys en/mr, accessibility (labels, keyboard), consistent status chips, Money/DateText components.
6. Docs updated (backlog status, data model, open questions)?
Output: a Blockers / Should-fix / Nice-to-have list, then a one-line verdict.
