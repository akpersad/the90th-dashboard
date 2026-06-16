import { NextResponse } from "next/server";
import { getWorkflowHealth } from "@/lib/n8n";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const health = await getWorkflowHealth();
    return NextResponse.json(health);
  } catch (error) {
    console.error("workflow-status error:", error);
    return NextResponse.json({ error: "Failed to fetch workflow status" }, { status: 500 });
  }
}
