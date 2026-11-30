import { formatDate } from "@pp/ui";

/** Placeholder home. Tenant branding, i18n (en/mr) and the DRAFT banner arrive in story 0.6. */
export default function Home() {
  return (
    <main style={{ padding: 24 }}>
      <p
        role="status"
        style={{ background: "#F5C518", padding: "4px 8px", display: "inline-block" }}
      >
        DRAFT / SAMPLE
      </p>
      <h1>Pension Point</h1>
      <p>Scaffold is running. Build date {formatDate("2026-11-30")}.</p>
    </main>
  );
}
