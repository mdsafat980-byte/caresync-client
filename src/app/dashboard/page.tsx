"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth/require-auth";
import { PageLoader } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { dashboardPath } from "@/lib/utils";

function DashboardRedirect() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    router.replace(dashboardPath(user.role));
  }, [user, router]);

  return <PageLoader label="Opening your CareSync dashboard…" />;
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardRedirect />
    </RequireAuth>
  );
}
