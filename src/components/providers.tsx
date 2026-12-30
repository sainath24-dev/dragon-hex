"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

interface ToastItem {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  detail?: string;
}

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await apiFetch<{ user: PublicUser | null }>("/api/auth/me");
    if (res.ok) {
      setUser(res.data.user ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    // Hard redirect clears any sensitive client memory cache
    window.location.href = "/login";
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout, pushToast }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto border px-4 py-3 transition-all ${
              t.tone === "success"
                ? "border-[#7759c2] bg-[#18171d] text-[#fcfbfc]"
                : t.tone === "error"
                ? "border-[#e53c97] bg-[#18171d] text-[#fcfbfc]"
                : "border-[#45424d] bg-[#18171d] text-[#fcfbfc]"
            }`}
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#fcfbfc]">
              {t.title}
            </p>
            {t.detail && <p className="mt-1 text-[13px] text-[#a2a1a6]">{t.detail}</p>}
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AppProviders");
  }
  return ctx;
}
