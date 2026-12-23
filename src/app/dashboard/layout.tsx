import type { ReactNode } from "react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex-1 bg-linear-to-b from-muted/25 via-background to-background">
      <div className="container-page py-6 sm:py-8">{children}</div>
    </div>
  );
}
