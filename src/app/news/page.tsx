import type { Metadata } from "next";
import { NewsFeedClient } from "@/components/news-feed-client";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "News & Cafe Updates",
  description: "Latest updates, LAN announcements, and event news from DragonHex Gaming Cafe & Esports Arena.",
};

export default async function NewsPage() {
  const db = await readDb();
  const posts = (db.newsPosts ?? []).filter((p) => p.published);

  return (
    <div className="bg-[#08080c] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#090a10] py-16 sm:py-20">
        <img
          src="/images/stage-plasma-nova.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/75 to-[#08080c]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#e879f9]">// NEWS &amp; UPDATES</p>
          <h1 className="type-h1 mt-2 text-white">News &amp; Cafe</h1>
          <p className="mt-3 max-w-[560px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            DragonHex cafe updates, LAN events, and tournament announcements.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <NewsFeedClient posts={posts} />
      </section>
    </div>
  );
}
