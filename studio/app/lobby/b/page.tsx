// /lobby/b: version B of the lobby's target page: the same page as /lobby with plainer department names.
// Noindex, out of the sitemap and linked from nowhere.
import type { Metadata } from "next";
import { LobbyPage } from "@/components/lobby/lobby-page";
import { lobbyCopy } from "@/lib/lobby";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: lobbyCopy.b.title,
    description: "A target page for the studio's new lobby, version B: plainer department names.",
    path: lobbyCopy.b.path,
  }),
  robots: { index: false, follow: false },
};

export default function LobbyB() {
  return <LobbyPage version="b" />;
}
