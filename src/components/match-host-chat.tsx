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
  const bottomRef = useRef<HTMLDivElement>(null);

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
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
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
    <div className="border border-white/12 bg-[#0c0d14] text-[#f4f5f8]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#141622] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#ff6a00]" />
          <h3 className="text-[16px] font-[660] text-[#f4f5f8]">Host chat</h3>
        </div>
        <button
          type="button"
          onClick={requestRoomAlert}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/12 bg-[#0c0d14] px-2.5 py-1 text-[12px] font-[500] text-[#f4f5f8] hover:bg-[#1b1d2b]"
        >
          <Bell className="h-3 w-3 text-[#ff6a00]" /> Alert
        </button>
      </div>

      <div className="max-h-72 space-y-2.5 overflow-y-auto p-4">
        {messages.map((m) => {
          const isHost =
            m.senderRole === "ADMIN" || m.senderRole === "SUPER_ADMIN" || m.senderRole === "SCORER";
          return (
            <div
              key={m.id}
              className={`border px-3.5 py-2.5 text-[13px] ${
                isHost
                  ? "promo-peach-note border-[#fc6d26]"
                  : "border-white/10 bg-[#141622]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium uppercase text-[#f4f5f8]">
                  {m.senderIgn}
                  {isHost && (
                    <span className="ml-2 bg-[#090a10] px-1.5 py-0.5 text-[9px] text-[#fcfbfc]">
                      HOST
                    </span>
                  )}
                </span>
                <span className="font-mono text-[10px] text-[#9aa0b4]">
                  {new Date(m.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="mt-1 text-[#f4f5f8]">{m.body}</p>
            </div>
          );
        })}
        {messages.length === 0 && (
          <p className="py-6 text-center text-[13px] text-[#9aa0b4]">
            No messages yet. Message the lobby host with any slot or room issues.
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/12 p-3">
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
          <p className="text-center text-[13px] text-[#9aa0b4]">
            <Link href="/login" className="text-[#38bdf8] underline underline-offset-4">
              Sign in
            </Link>{" "}
            to message the lobby host.
          </p>
        )}
      </div>
    </div>
  );
}
