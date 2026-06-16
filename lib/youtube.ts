import { ChannelStats } from "@/types";

/** Fetch live channel statistics from the YouTube Data API v3. */
export async function getChannelStats(): Promise<ChannelStats> {
  const url = new URL("https://www.googleapis.com/youtube/v3/channels");
  url.searchParams.set("part", "statistics");
  url.searchParams.set("id", process.env.YOUTUBE_CHANNEL_ID!);
  url.searchParams.set("key", process.env.YOUTUBE_API_KEY!);

  // 5-minute revalidate keeps YouTube quota usage low; the client polls more often
  // but repeated fetches within the window are served from Next's data cache.
  const res = await fetch(url.toString(), { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`YouTube API error: ${res.status}`);

  const data = await res.json();
  const stats = data.items?.[0]?.statistics;

  if (!stats) throw new Error("No channel statistics returned");

  const totalViewCount = parseInt(stats.viewCount ?? "0", 10);
  const videoCount = parseInt(stats.videoCount ?? "0", 10);

  return {
    subscriberCount: parseInt(stats.subscriberCount ?? "0", 10),
    totalViewCount,
    videoCount,
    avgViewsPerShort: videoCount > 0 ? Math.round(totalViewCount / videoCount) : 0,
  };
}
