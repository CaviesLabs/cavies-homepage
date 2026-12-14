import type { Metadata } from "next";
import { homeDescription, homeTitle, siteName, siteUrl } from "@/lib/seo";
import "@fontsource-variable/manrope";
import "@fontsource/dm-serif-display/400-italic.css";
import "./globals.css";
import { headThemeScript } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: homeTitle,
    template: `%s | ${siteName}`,
  },
  description: homeDescription,
  // The studio's tab and app icons, the kit's files byte for byte (studio-os growth/brand/mark-2026-12/kit/
  // favicon): the wine tile with the paper symbol, the same in light and dark. app/favicon.ico (16, 32 and 48,
  // its 16 a drawing of its own) is linked by Next's file convention. Every page takes these from here.
  // public/icon.svg is served but not linked: Chrome takes a linked SVG over the .ico, and at 16 px the
  // scaled symbol is soft where the .ico's own 16 px drawing is sharp (a real tab, 14 Dec 2026).
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  // SITE_NOINDEX=1 at build time marks a workers.dev test build noindex.
  robots:
    process.env.SITE_NOINDEX === "1"
      ? { index: false, follow: false }
      : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      {/* the switch's stored choice, before the first paint; ?theme= on a test build only (lib/theme.ts) */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: headThemeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
