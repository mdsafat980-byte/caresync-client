"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageLoader } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import type { Role } from "@/lib/types";
import { dashboardPath } from "@/lib/utils";

/**
 * Client-side guard for private routes. Authentication is restored from the
 * persisted token on refresh, so `/dashboard/*` and `/profile` survive reloads.
 */
export function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const handledFor = useRef<string | null>(null);

  const roleKey = roles ? [...roles].sort().join(",") : "any";

  useEffect(() => {
    if (loading) return;

    if (!user) {
      const redirect = pathname || "/dashboard";
      if (handledFor.current !== `login:${redirect}`) {
        handledFor.current = `login:${redirect}`;
        toast.info("Please log in to continue to your CareSync account.");
      }
      setAllowed(false);
      router.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    if (roles && !roles.includes(user.role)) {
      if (handledFor.current !== `forbidden:${pathname}`) {
        handledFor.current = `forbidden:${pathname}`;
        toast.error("You don't have permission to view that page. Redirecting to your dashboard.");
      }
      setAllowed(false);
      router.replace(dashboardPath(user.role));
      return;
    }

    handledFor.current = null;
    setAllowed(true);
  }, [user, loading, roles, roleKey, pathname, router]);

  if (loading || !user || !allowed) return <PageLoader />;
  return <>{children}</>;
}
