// /lobby: version A of the lobby's target page, for Meow to judge the new look (round 1). Noindex, out
// of the sitemap and linked from nowhere. Version B, with plainer labels, is /lobby/b.
import type { Metadata } from "next";
import { LobbyPage } from "@/components/lobby/lobby-page";
import { lobbyCopy } from "@/lib/lobby";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: lobbyCopy.a.title,
    description: "A target page for the studio's new lobby: three departments, a live window and the work reel.",
    path: lobbyCopy.a.path,
  }),
  robots: { index: false, follow: false },
};

export default function LobbyA() {
  return <LobbyPage version="a" />;
}
