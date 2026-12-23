"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/auth-context";
import { WishlistProvider } from "@/context/wishlist-context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <WishlistProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            duration={4200}
            toastOptions={{
              style: { borderRadius: "14px", fontFamily: "inherit" },
            }}
          />
        </WishlistProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
