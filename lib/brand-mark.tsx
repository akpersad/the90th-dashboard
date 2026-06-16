import type { ReactElement } from "react";

/**
 * The shared "90" brand mark, rendered by `next/og` ImageResponse for the
 * favicon, the iOS home-screen icon, and the PWA manifest icons.
 *
 * Full-bleed dark background with a red glow so it reads as maskable-safe: the
 * "90" stays well within the central ~60% safe zone, so OS masks (circle /
 * squircle) never clip it.
 */
export function BrandMark({ size }: { size: number }): ReactElement {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(circle at 50% 38%, #7f1d1d 0%, #030712 70%)",
        color: "#ffffff",
        fontSize: size * 0.46,
        fontWeight: 800,
        letterSpacing: size * -0.02,
      }}
    >
      <span style={{ display: "flex" }}>
        9<span style={{ color: "#ef4444" }}>0</span>
      </span>
    </div>
  );
}
