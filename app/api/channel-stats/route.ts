import { NextResponse } from "next/server";
import { getChannelStats } from "@/lib/youtube";

// Always run at request time; the underlying YouTube fetch is throttled with revalidate.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await getChannelStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error("channel-stats error:", error);
    return NextResponse.json({ error: "Failed to fetch channel stats" }, { status: 500 });
  }
}
