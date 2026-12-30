"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, MessageSquare, Send } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { useAuth } from "./providers";
import type { MatchChatMessage } from "@/lib/types";

export function MatchHostChat({ slug }: { slug: string }) {
  const { user, pushToast } = useAuth();
  const [messages, setMessages] = useState<MatchChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const es = new EventSource(`/api/tournaments/${encodeURIComponent(slug)}/chat/stream`);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          type: "init" | "message";
          messages?: MatchChatMessage[];
          message?: MatchChatMessage;
        };
        if (data.type === "init" && data.messages) {
          setMessages(data.messages);
        } else if (data.type === "message" && data.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.message!.id) ? prev : [...prev.slice(-79), data.message!]
          );
        }
      } catch {
        // Ignore
      }
    };
    return () => es.close();
  }, [slug]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user) return;
    setSending(true);
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(slug)}/chat`, {
      method: "POST",
      body: JSON.stringify({ body: input.trim() }),
    });
    setSending(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not send message", detail: res.data.error });
      return;
    }
    setInput("");
  };

  const requestRoomAlert = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      pushToast({ tone: "success", title: "Room ID Push Alerts Enabled" });
    }
  };

  return (
    <div className="border border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d1d0d3] bg-[#f2f1f5] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#fc6d26]" />
          <h3 className="text-[16px] font-[660] text-[#18171d]">Host chat</h3>
        </div>
        <button
          type="button"
          onClick={requestRoomAlert}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#d1d0d3] bg-[#fcfbfc] px-2.5 py-1 text-[12px] font-[500] text-[#18171d] hover:bg-[#e8e7eb]"
        >
          <Bell className="h-3 w-3 text-[#fc6d26]" /> Alert
        </button>
      </div>

      <div ref={scrollRef} className="max-h-72 space-y-2.5 overflow-y-auto p-4">
        {messages.map((m) => {
          const isHost =
            m.senderRole === "ADMIN" || m.senderRole === "SUPER_ADMIN" || m.senderRole === "SCORER";
          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 border px-3.5 py-2.5 text-[13px] ${
                isHost
                  ? "promo-peach-note border-[#fc6d26]"
                  : "border-[#e8e7eb] bg-[#f2f1f5]"
              }`}
            >
              <div className="h-7 w-7 shrink-0 overflow-hidden rounded-[4px] border border-[#18171d]/15 bg-[#18171d] font-mono text-[10px] font-medium text-[#fcfbfc]">
                {m.senderAvatarUrl ? (
                  <img
                    src={m.senderAvatarUrl}
                    alt={m.senderIgn}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    {m.senderIgn.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium uppercase text-[#18171d]">
                    {m.senderIgn}
                    {isHost && (
                      <span className="ml-2 bg-[#18171d] px-1.5 py-0.5 text-[9px] text-[#fcfbfc]">
                        HOST
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[10px] text-[#74717a]">
                    {new Date(m.timestamp).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1 break-words text-[#18171d]">{m.body}</p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <p className="py-6 text-center text-[13px] text-[#74717a]">
            No messages yet. Message the lobby host with any slot or room issues.
          </p>
        )}
      </div>

      <div className="border-t border-[#d1d0d3] p-3">
        {user ? (
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              type="text"
              maxLength={400}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message lobby host..."
              className="input-console !h-[42px] flex-1"
            />
            <button
              type="submit"
              disabled={sending}
              className="btn-primary !h-[42px] !px-4"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <p className="text-center text-[13px] text-[#74717a]">
            <Link href="/login" className="text-[#7759c2] underline underline-offset-4">
              Sign in
            </Link>{" "}
            to message the lobby host.
          </p>
        )}
      </div>
    </div>
  );
}
