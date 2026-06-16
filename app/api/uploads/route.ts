import { NextResponse } from "next/server";
import { getUploadRows } from "@/lib/sheets";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await getUploadRows();
    return NextResponse.json(rows);
  } catch (error) {
    console.error("uploads error:", error);
    return NextResponse.json({ error: "Failed to fetch upload log" }, { status: 500 });
  }
}
