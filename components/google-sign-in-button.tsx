"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { changeGoogleConsent } from "@/lib/actions/google-sign-in";
import { googleSignInNoticeVersion } from "@/lib/legal";
import { callbackPath } from "@/lib/navigation";

export function GoogleSignInButton({ action = "sign-in" }: { action?: "sign-in" | "connect" | "disconnect" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // Coming back with the browser's Back button restores the page as it was left, still waiting.
  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) setPending(false);
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  async function start() {
    setPending(true);
    setError("");
    try {
      if (action !== "sign-in") {
        const result = await changeGoogleConsent({
          intent: action === "connect" ? "grant" : "withdraw",
          noticeVersion: googleSignInNoticeVersion,
        });
        if (result.error) {
          setError(result.error);
          setPending(false);
          return;
        }
        if (action === "disconnect") {
          router.replace("/settings?google=withdrawn");
          return;
        }
      }
      await signIn("google", {
        callbackUrl: action === "connect" ? "/settings" : callbackPath(window.location.search),
      }, { prompt: "select_account" });
    } catch {
      setError(action === "disconnect" ? "Could not withdraw Google sign-in consent. Try again." : "Could not open Google sign-in. Try again.");
      setPending(false);
    }
  }

  return (
    <>
      {action !== "sign-in" ? (
        <Button type="button" variant="outline" onClick={start} disabled={pending}>
          {action === "disconnect"
            ? (pending ? "Disconnecting…" : "Withdraw Google consent")
            : (pending ? "Opening Google…" : "Agree and connect Google")}
        </Button>
      ) : (
        <button type="button" className="google-sign-in-button" onClick={start} disabled={pending} aria-busy={pending}>
          <Image src="/google-sign-in.png" alt="Sign in with Google" width={180} height={40} unoptimized />
        </button>
      )}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
