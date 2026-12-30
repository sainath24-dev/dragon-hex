"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";

function VerifyEmailContent() {
  const params = useSearchParams();
  const { refreshUser } = useAuth();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    apiFetch<{ ign: string }>("/api/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    }).then(async (res) => {
      if (res.ok) {
        await refreshUser();
        setStatus("ok");
        setMessage(`Email verified for ${res.data.ign}.`);
      } else {
        setStatus("error");
        setMessage(res.data.error || "Verification link is invalid or expired.");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="p-8 text-center">
      <p className="type-eyebrow-sm text-[#9aa0b4]">[ EMAIL VERIFICATION ]</p>
      {status === "loading" && (
        <p className="mt-4 text-[15px] text-[#9aa0b4]">Verifying your email...</p>
      )}
      {status === "ok" && (
        <div className="mt-4 space-y-4">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#38bdf8]" />
          <h1 className="type-h3 text-[#f4f5f8]">Email verified</h1>
          <p className="text-[14px] text-[#9aa0b4]">{message}</p>
          <Link href="/dashboard" className="btn-primary w-full">
            Go to dashboard
          </Link>
        </div>
      )}
      {status === "error" && (
        <div className="mt-4 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#ff6a00]" />
          <h1 className="type-h3 text-[#f4f5f8]">Verification failed</h1>
          <p className="text-[14px] text-[#9aa0b4]">{message}</p>
          <Link href="/dashboard" className="btn-outline w-full">
            Back to dashboard
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="bg-[#0c0d14] py-14 text-[#f4f5f8] sm:py-20">
      <div className="mx-auto max-w-[520px] px-4 sm:px-6">
        <div className="dither-brand p-5 sm:p-8">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-white/12 bg-[#0c0d14]">
            <div className="h-1.5 w-full bg-[#090a10]" />
            <Suspense fallback={<div className="p-8 text-center text-[14px] text-[#9aa0b4]">Loading...</div>}>
              <VerifyEmailContent />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
