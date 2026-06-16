import { ImageResponse } from "next/og";
import { BrandMark } from "@/lib/brand-mark";

// Browser favicon / Android icon. Served at /icon and auto-linked by Next.
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<BrandMark size={size.width} />, { ...size });
}
