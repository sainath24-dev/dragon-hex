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
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ NEWS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">News &amp; updates</h1>
          <p className="mt-3 max-w-[540px] text-[17px] text-[#74717a]">
            Cafe updates, LAN events, and tournament announcements.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        <NewsFeedClient posts={posts} />
      </section>
    </div>
  );
}
