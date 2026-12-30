"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flag, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import type { DisputeReport, DisputeType } from "@/lib/types";

export default function ReportPage() {
  const { user, loading, pushToast } = useAuth();
  const [reports, setReports] = useState<DisputeReport[]>([]);
  const [type, setType] = useState<DisputeType>("HACKER");
  const [subject, setSubject] = useState("");
  const [eventName, setEventName] = useState("");
  const [reportedIgn, setReportedIgn] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReports = async () => {
    const res = await apiFetch<{ disputes: DisputeReport[] }>("/api/disputes");
    if (res.ok) setReports(res.data.disputes);
  };

  useEffect(() => {
    if (user) loadReports();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await apiFetch<{ dispute: DisputeReport }>("/api/disputes", {
      method: "POST",
      body: JSON.stringify({
        type,
        subject: subject.trim(),
        eventName: eventName.trim(),
        reportedIgn: reportedIgn.trim() || undefined,
        proofUrl: proofUrl.trim() || undefined,
        details: details.trim(),
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not submit", detail: res.data.error });
      return;
    }
    setSubject("");
    setEventName("");
    setReportedIgn("");
    setProofUrl("");
    setDetails("");
    pushToast({ tone: "success", title: "Report sent", detail: "Admins will review it shortly." });
    loadReports();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1170px] px-4 py-20 text-[14px] text-[#9aa0b4] sm:px-6">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#ff6a00]" />
        <h1 className="type-h2 mt-4 text-[#f4f5f8]">Sign in to report</h1>
        <p className="mt-3 text-[15px] text-[#9aa0b4]">
          Sign in so our hosts can verify your report and reply with updates.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#0c0d14] text-[#f4f5f8]">
      <section className="border-b border-white/12 py-14">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#9aa0b4]">[ SUPPORT ]</p>
          <h1 className="type-h1 mt-2 text-[#f4f5f8]">Report an issue</h1>
          <p className="mt-3 max-w-[540px] text-[17px] text-[#9aa0b4]">
            Report hackers, emulators, or wrong match scores with a video link.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1170px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border border-white/12 bg-[#0c0d14] p-6 lg:col-span-6"
        >
          <h2 className="type-h4 flex items-center gap-2 text-[#f4f5f8]">
            <Flag className="h-5 w-5 text-[#ff6a00]" /> Submit report
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold">Issue type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DisputeType)}
                className="input-console !h-[42px]"
              >
                <option value="HACKER">Hacker / Cheating</option>
                <option value="EMULATOR">Emulator Player</option>
                <option value="SCORE">Wrong Score / Points</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold">Match / Scrim name</label>
              <input
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g. Night T1 Scrim"
                className="input-console !h-[42px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold">Short title</label>
            <input
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Aimbot in Match 2 final zone"
              className="input-console !h-[42px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold">Reported IGN (optional)</label>
              <input
                value={reportedIgn}
                onChange={(e) => setReportedIgn(e.target.value)}
                placeholder="Player IGN or UID"
                className="input-console !h-[42px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold">Proof link (optional)</label>
              <input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://youtube.com/..."
                className="input-console !h-[42px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold">Details</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain what happened and the match time."
              className="w-full rounded-[4px] border border-white/25 bg-[#12131d] px-3.5 py-2.5 text-[14px] text-[#f4f5f8] focus:outline-2 focus:outline-[#7759c2]"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
            {submitting ? "Sending..." : "Send report"}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <h2 className="type-h4 text-[#f4f5f8]">My reports ({reports.length})</h2>
          {reports.length > 0 ? (
            <div className="divide-y divide-[#d1d0d3] border border-white/12 bg-[#0c0d14]">
              {reports.map((r) => (
                <div key={r.id} className="space-y-1.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase text-[#9aa0b4]">
                      [ {r.type} · {r.eventName} ]
                    </span>
                    <span
                      className={`px-2 py-0.5 font-mono text-[10px] uppercase ${
                        r.status === "RESOLVED"
                          ? "bg-[#ff3b1f]/20 text-[#ff8a65]"
                          : "bg-[#141622] text-[#f4f5f8]"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[15px] font-[660] text-[#f4f5f8]">{r.subject}</p>
                  <p className="text-[13px] text-[#9aa0b4]">{r.details}</p>
                  {r.adminNote && (
                    <p className="border-l-2 border-[#7759c2] bg-[#141622] px-3 py-2 text-[12px] text-[#f4f5f8]">
                      <strong>Reply:</strong> {r.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-white/12 bg-[#141622] p-8 text-center text-[14px] text-[#9aa0b4]">
              No reports submitted yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
