"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { DoctorProfile } from "@/lib/types";
import { useAuth } from "./auth-context";

interface WishlistContextValue {
  savedIds: Set<string>;
  savedDoctors: DoctorProfile[];
  loading: boolean;
  isSaved: (doctorId: string) => boolean;
  toggle: (doctorId: string, doctorName?: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savedDoctors, setSavedDoctors] = useState<DoctorProfile[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ data: DoctorProfile[]; doctorIds: string[] }>("/wishlist");
      setSavedIds(new Set(data.doctorIds || []));
      setSavedDoctors(data.data || []);
    } catch {
      // silently ignore — wishlist is non-critical
    }
  }, []);

  useEffect(() => {
    if (user?.role === "user") {
      setLoading(true);
      refresh().finally(() => setLoading(false));
    } else {
      setSavedIds(new Set());
      setSavedDoctors([]);
    }
  }, [user, refresh]);

  const isSaved = useCallback((doctorId: string) => savedIds.has(doctorId), [savedIds]);

  const toggle = useCallback(
    async (doctorId: string, doctorName?: string) => {
      if (!user) {
        toast.info("Please log in as a patient to save specialists.");
        return false;
      }
      if (user.role !== "user") {
        toast.info("Saved specialists are available on patient accounts.");
        return false;
      }
      try {
        const data = await api<{ saved: boolean; message?: string }>(`/wishlist/${doctorId}`, { method: "POST" });
        await refresh();
        if (data.saved) {
          toast.success(doctorName ? `${doctorName} saved to your specialists` : data.message || "Saved to your specialists");
        } else {
          toast.success(doctorName ? `${doctorName} removed from saved specialists` : data.message || "Removed from saved specialists");
        }
        return data.saved;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update your saved specialists.");
        return false;
      }
    },
    [user, refresh]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({ savedIds, savedDoctors, loading, isSaved, toggle, refresh }),
    [savedIds, savedDoctors, loading, isSaved, toggle, refresh]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return ctx;
}
