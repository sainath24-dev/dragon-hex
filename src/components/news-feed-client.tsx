"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { NewsCategory, NewsPost } from "@/lib/types";

export function NewsFeedClient({ posts }: { posts: NewsPost[] }) {
  const [filter, setFilter] = useState<"ALL" | NewsCategory>("ALL");
  const [activePost, setActivePost] = useState<NewsPost | null>(null);

  const visible = posts.filter((p) => (filter === "ALL" ? true : p.category === filter));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-1.5 border-b border-[#d1d0d3] pb-5">
        {(["ALL", "CAFE", "TOURNAMENT", "LAN", "UPDATE"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`h-[38px] rounded-[4px] px-4 font-mono text-[12px] uppercase transition ${
              filter === cat
                ? "bg-[#18171d] text-[#fcfbfc]"
                : "border border-[#d1d0d3] bg-[#fcfbfc] text-[#74717a] hover:text-[#18171d]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((post) => (
            <article
              key={post.id}
              onClick={() => setActivePost(post)}
              className="group flex cursor-pointer flex-col border border-[#d1d0d3] bg-[#fcfbfc] transition hover:border-[#18171d]"
            >
              {post.coverImage ? (
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#d1d0d3] bg-[#18171d]">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="dither-card-header flex aspect-[16/9] items-end p-5 text-[#fcfbfc]">
                  <span className="font-mono text-[11px] uppercase">[ {post.category} ]</span>
                </div>
              )}

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[#74717a]">
                  <span>[ {post.category} ]</span>
                  <span>
                    {new Date(post.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <h2 className="mt-2.5 text-[20px] font-[660] leading-snug text-[#18171d] group-hover:text-[#7759c2]">
                  {post.title}
                </h2>
                <p className="mt-2 line-clamp-3 text-[14px] leading-6 text-[#74717a]">
                  {post.summary}
                </p>
                <span className="mt-auto pt-4 text-[14px] font-[500] text-[#7759c2] underline underline-offset-4">
                  Read more
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="border border-[#d1d0d3] bg-[#f2f1f5] px-6 py-16 text-center">
          <p className="text-[16px] font-[660] text-[#18171d]">No news posts yet</p>
          <p className="mt-1 text-[14px] text-[#74717a]">
            Updates from the cafe and upcoming events will appear here.
          </p>
        </div>
      )}

      {activePost && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#18171d]/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto border border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#d1d0d3] bg-[#f2f1f5] px-6 py-4">
              <span className="font-mono text-[11px] uppercase text-[#74717a]">
                [ {activePost.category} ]
              </span>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close"
                className="rounded-[4px] border border-[#d1d0d3] bg-[#fcfbfc] p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {activePost.coverImage && (
              <img
                src={activePost.coverImage}
                alt={activePost.title}
                className="aspect-[16/9] w-full border-b border-[#d1d0d3] object-cover"
              />
            )}
            <div className="space-y-4 p-6 sm:p-8">
              <h2 className="type-h2 text-[#18171d]">{activePost.title}</h2>
              <p className="font-mono text-[11px] uppercase text-[#74717a]">
                By {activePost.authorIgn} ·{" "}
                {new Date(activePost.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="whitespace-pre-line text-[15px] leading-7 text-[#18171d]">
                {activePost.body}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
