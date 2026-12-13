// A target for the owner's eye (13 Dec 2026): the whole home page with its top in colour, three ways (a, b
// and c; components/lobby/lobby.module.css, "the top in colour"). Noindex, out of the sitemap and linked
// from nowhere. The home page (/) keeps today's top, to compare.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LobbyPage, type TopVariant } from "@/components/lobby/lobby-page";
import { homeDescription } from "@/lib/seo";
import { darkReady } from "@/lib/theme";

const variants: TopVariant[] = ["a", "b", "c"];

export const dynamicParams = false;

// done in dark (lib/theme.ts)
export const viewport = darkReady;

export function generateStaticParams() {
  return variants.map((variant) => ({ variant }));
}

export async function generateMetadata({ params }: { params: Promise<{ variant: string }> }): Promise<Metadata> {
  const { variant } = await params;
  return {
    title: `The top in colour, ${variant.toUpperCase()}`,
    description: homeDescription,
    robots: { index: false, follow: false },
  };
}

export default async function TopVariantPage({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!variants.includes(variant as TopVariant)) notFound();
  return <LobbyPage top={variant as TopVariant} />;
}
