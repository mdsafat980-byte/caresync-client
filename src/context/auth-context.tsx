"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, ApiError, getStoredToken, setStoredToken } from "@/lib/api";
import type { DoctorProfile, Role, User } from "@/lib/types";

interface AuthResponse {
  token: string;
  user: User;
  doctorProfile?: DoctorProfile | null;
  message?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "user" | "operator">;
  image?: string;
  phone?: string;
  department?: string;
  clinicName?: string;
  city?: string;
  consultationFee?: number;
  bmdcRegNo?: string;
}

interface AuthContextValue {
  user: User | null;
  doctorProfile: DoctorProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: (options?: { silent?: boolean }) => void;
  refreshUser: () => Promise<void>;
  updateUser: (partial: Partial<User>) => void;
  setDoctorProfile: (profile: DoctorProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on every page load / private-route refresh
  useEffect(() => {
    let cancelled = false;
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const data = await api<{ user: User; doctorProfile: DoctorProfile | null }>("/auth/me");
        if (!cancelled) {
          setUser(data.user);
          setDoctorProfile(data.doctorProfile || null);
        }
      } catch (error) {
        if (!cancelled) {
          // Only drop the token when the server explicitly rejects it (not on transient network errors)
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            setStoredToken(null);
          }
          setUser(null);
          setDoctorProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((data: AuthResponse) => {
    setStoredToken(data.token);
    setUser(data.user);
    setDoctorProfile(data.doctorProfile || null);
    return data.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const data = await api<AuthResponse>("/auth/login", {
          method: "POST",
          body: { email, password },
          token: null,
        });
        const loggedIn = applySession(data);
        toast.success(data.message || `Welcome back, ${loggedIn.name.split(" ")[0]}!`);
        return loggedIn;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Login failed. Please try again.");
        throw error;
      }
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      try {
        const data = await api<AuthResponse>("/auth/register", {
          method: "POST",
          body: payload,
          token: null,
        });
        const created = applySession(data);
        toast.success(data.message || "Account created successfully. Welcome to CareSync!");
        return created;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Registration failed. Please try again.");
        throw error;
      }
    },
    [applySession]
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      try {
        const data = await api<AuthResponse>("/auth/google", {
          method: "POST",
          body: { credential },
          token: null,
        });
        const loggedIn = applySession(data);
        toast.success(data.message || `Welcome, ${loggedIn.name.split(" ")[0]}!`);
        return loggedIn;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Google sign-in failed. Please try again.");
        throw error;
      }
    },
    [applySession]
  );

  const logout = useCallback((options?: { silent?: boolean }) => {
    const hadSession = Boolean(getStoredToken());
    if (hadSession) {
      api("/auth/logout", { method: "POST" }).catch(() => undefined);
    }
    setStoredToken(null);
    setUser(null);
    setDoctorProfile(null);
    if (!options?.silent && hadSession) {
      toast.success("You've been logged out. See you soon!");
    }
    if (!options?.silent && !hadSession) {
      toast.info("You are not logged in.");
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const data = await api<{ user: User; doctorProfile: DoctorProfile | null }>("/auth/me");
      setUser(data.user);
      setDoctorProfile(data.doctorProfile || null);
    } catch {
      // keep existing state; page-level calls surface errors themselves
    }
  }, []);

  const updateUser = useCallback((partial: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  // Sync logout across browser tabs
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "caresync_token" && !event.newValue) {
        setUser(null);
        setDoctorProfile(null);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      doctorProfile,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithGoogle,
      logout,
      refreshUser,
      updateUser,
      setDoctorProfile,
    }),
    [user, doctorProfile, loading, login, register, loginWithGoogle, logout, refreshUser, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
