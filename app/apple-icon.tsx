import { ImageResponse } from "next/og";
import { BrandMark } from "@/lib/brand-mark";

// iOS home-screen icon (180×180). Served at /apple-icon and auto-linked by Next.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={size.width} />, { ...size });
}
