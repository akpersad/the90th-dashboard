import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The 90th — Dashboard",
  description: "Channel analytics for @Watch90th",
};

export const viewport: Viewport = {
  themeColor: "#030712",
  // Cover the full iPhone screen including the area behind the notch.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-gray-950">
        <main
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8"
          style={{
            // Respect the iPhone safe areas when installed as a PWA.
            paddingLeft: "max(1rem, env(safe-area-inset-left))",
            paddingRight: "max(1rem, env(safe-area-inset-right))",
            paddingTop: "max(1.5rem, env(safe-area-inset-top))",
            paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
          }}
        >
          {children}
        </main>
      </body>
    </html>
  );
}
