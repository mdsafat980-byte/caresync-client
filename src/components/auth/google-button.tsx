"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { buttonClass } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { dashboardPath } from "@/lib/utils";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: { theme?: "outline" | "filled_blue" | "filled_black"; size?: "large" | "medium" | "small"; width?: number; text?: "signin_with" | "signup_with" | "continue_with"; shape?: "rectangular" | "pill" | "circle" | "square" }
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
const SCRIPT_ID = "caresync-google-gsi";

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  );
}

/**
 * Google Identity Services sign-in button. When NEXT_PUBLIC_GOOGLE_CLIENT_ID is
 * not configured (local demo), it explains the fallback instead of failing silently.
 */
export function GoogleButton({
  redirectTo,
  label = "Continue with Google",
}: {
  redirectTo?: string | null;
  label?: string;
}) {
  const router = useRouter();
  const { loginWithGoogle } = useAuth();
  const holderRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [scriptError, setScriptError] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        toast.error("Google did not return a sign-in credential. Please try again.");
        return;
      }
      setSigningIn(true);
      try {
        const user = await loginWithGoogle(response.credential);
        const target = redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : dashboardPath(user.role);
        router.replace(target);
      } catch {
        setSigningIn(false);
      }
    },
    [loginWithGoogle, redirectTo, router]
  );

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;

    const init = () => {
      if (cancelled) return;
      const id = window.google?.accounts?.id;
      const holder = holderRef.current;
      if (!id || !holder) {
        setScriptError(true);
        return;
      }
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredential,
        ux_mode: "popup",
      });
      holder.innerHTML = "";
      id.renderButton(holder, { theme: "outline", size: "large", text: "continue_with", shape: "pill", width: 340 });
      setReady(true);
    };

    if (window.google?.accounts?.id) {
      init();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", init);
      script.addEventListener("error", () => setScriptError(true));
      return () => {
        cancelled = true;
        script?.removeEventListener("load", init);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [handleCredential]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info("Google sign-in isn't configured here. Use your email & password or pick a demo account below.")
        }
        className={buttonClass("outline", "md", "w-full")}
      >
        <GoogleGlyph /> {label}
      </button>
    );
  }

  if (scriptError) {
    return (
      <button
        type="button"
        onClick={() => toast.error("Couldn't load Google sign-in. Check your connection or use email & password.")}
        className={buttonClass("outline", "md", "w-full")}
      >
        <GoogleGlyph /> {label}
      </button>
    );
  }

  return (
    <div className="relative flex min-h-11 w-full items-center justify-center overflow-hidden rounded-full">
      {!ready || signingIn ? (
        <span className={buttonClass("outline", "md", "pointer-events-none w-full")}>
          {signingIn ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <GoogleGlyph />}
          {signingIn ? "Signing in with Google…" : label}
        </span>
      ) : null}
      <div
        ref={holderRef}
        className={ready && !signingIn ? "flex w-full justify-center [&>div]:w-full [&_iframe]:!w-full" : "absolute inset-0 opacity-0"}
        aria-hidden={!ready || signingIn}
      />
    </div>
  );
}
