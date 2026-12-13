import type { Metadata } from "next";
import { homeDescription, homeTitle, siteName, siteUrl } from "@/lib/seo";
import "@fontsource-variable/manrope";
import "@fontsource/dm-serif-display/400-italic.css";
import "./globals.css";
import { forceThemeScript } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: homeTitle,
    template: `%s | ${siteName}`,
  },
  description: homeDescription,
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
      {/* a test build only: ?theme=dark or ?theme=light (lib/theme.ts) */}
      {process.env.SITE_NOINDEX === "1" && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: forceThemeScript }} />
        </head>
      )}
      <body>{children}</body>
    </html>
  );
}
