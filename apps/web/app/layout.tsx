import type { ReactNode } from "react";

export const metadata = { title: "Pension Point" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
