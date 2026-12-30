/**
 * Pure client- and server-safe helper to validate & convert YouTube Live / watch / short URLs
 * or HTTPS HLS (.m3u8) URLs into safe embed URLs.
 */
export function extractYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
          return `https://www.youtube-nocookie.com/embed/${v}?rel=0&modestbranding=1`;
        }
      }
      const liveMatch = parsed.pathname.match(/^\/(live|embed)\/([a-zA-Z0-9_-]{6,20})$/);
      if (liveMatch) {
        return `https://www.youtube-nocookie.com/embed/${liveMatch[2]}?rel=0&modestbranding=1`;
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
      }
    }
    if (host === "youtube-nocookie.com" && parsed.pathname.startsWith("/embed/")) {
      return parsed.toString();
    }
    if (parsed.protocol === "https:" && parsed.pathname.endsWith(".m3u8")) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
