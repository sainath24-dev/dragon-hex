"use client";

import { useState } from "react";
import Link from "next/link";
import { Mic, Radio } from "lucide-react";
import { LivePointsTable } from "./live-points-table";
import { extractYouTubeEmbedUrl } from "@/lib/url-utils";
import type { FeedEvent, StandingRow } from "@/lib/types";
import type { LiveTournamentPayload } from "@/lib/realtime";

interface LiveWatchClientProps {
  tournament: {
    slug: string;
    title: string;
    subtitle: string;
    coverImage: string;
    isLive: boolean;
    streamUrl: string;
    activeMatchNumber: number;
    feed: FeedEvent[];
    qualifyTopN?: number;
    rushTargetPts?: number;
    booyahBanner?: LiveTournamentPayload["booyahBanner"];
  };
  initialStandings: StandingRow[];
}

export function LiveWatchClient({ tournament, initialStandings }: LiveWatchClientProps) {
  const [streamUrl, setStreamUrl] = useState(tournament.streamUrl);
  const [isLive, setIsLive] = useState(tournament.isLive);
  const [activeMatch, setActiveMatch] = useState(tournament.activeMatchNumber);

  const embedUrl = extractYouTubeEmbedUrl(streamUrl);
  const isHls = embedUrl?.endsWith(".m3u8");

  return (
    <div className="bg-[#18171d] text-[#fcfbfc]">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#45424d] pb-6">
          <div>
            <span
              className={
                isLive
                  ? "badge-promo"
                  : "border border-[#45424d] px-2.5 py-1 font-mono text-[11px] uppercase text-[#c4cbe0]"
              }
            >
              <Radio className={`h-3 w-3 ${isLive ? "text-[#e53c97] animate-live-dot" : ""}`} />
              {isLive ? `Live · Match ${activeMatch}` : "Standby"}
            </span>
            <h1 className="type-h1 mt-3 text-[#fcfbfc]">{tournament.title}</h1>
            <p className="mt-2 text-[15px] text-[#c4cbe0]">{tournament.subtitle}</p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/tournaments/${tournament.slug}`}
              className="btn-outline-dark !h-[42px] !text-[14px]"
            >
              Event details
            </Link>
            <Link
              href={`/voice?room=${encodeURIComponent(tournament.slug)}`}
              className="btn-primary-inverse !h-[42px] !text-[14px]"
            >
              <Mic className="h-4 w-4" /> Voice room
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          <div className="relative aspect-video w-full max-w-[1040px] mx-auto overflow-hidden border border-[#45424d] bg-[#0f0e13]">
            {embedUrl && !isHls ? (
              <iframe
                src={embedUrl}
                title={tournament.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            ) : (
              <div className="relative flex h-full w-full items-center justify-center">
                <img
                  src={tournament.coverImage}
                  alt={tournament.title}
                  className="h-full w-full object-cover opacity-35"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#18171d]/65 p-6 text-center">
                  <Radio className="h-9 w-9 text-[#fc6d26]" />
                  <p className="type-h3 mt-3 text-[#fcfbfc]">
                    {isLive ? "Match live — stream offline" : "Stream offline"}
                  </p>
                  <p className="mt-2 max-w-md text-[14px] text-[#c4cbe0]">
                    Live standings below update automatically after every match.
                  </p>
                </div>
              </div>
            )}
          </div>

          <LivePointsTable
            slug={tournament.slug}
            initialStandings={initialStandings}
            initialFeed={tournament.feed}
            initialIsLive={isLive}
            initialActiveMatch={activeMatch}
            initialBooyahBanner={tournament.booyahBanner ?? null}
            theme="dark"
            qualifyTopN={tournament.qualifyTopN ?? 0}
            rushTargetPts={tournament.rushTargetPts ?? 0}
            onPayload={(payload) => {
              setStreamUrl(payload.streamUrl);
              setIsLive(payload.isLive);
              setActiveMatch(payload.activeMatchNumber);
            }}
          />
        </div>
      </div>
    </div>
  );
}
