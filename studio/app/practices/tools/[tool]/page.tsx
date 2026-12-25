// /practices/tools/<slug>: one page for each tool in lib/practice-tools.ts that has a `page`.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { toolsWithPages } from "@/lib/practice-tools";
import { darkReady } from "@/lib/theme";
import { ToolPageView, toolPageMetadata } from "../tool-page";

export const dynamicParams = false;
export const viewport = darkReady;

type Props = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return toolsWithPages.map(({ page }) => ({ tool: page.slug }));
}

async function toolFor({ params }: Props) {
  const { tool: slug } = await params;
  return toolsWithPages.find(({ page }) => page.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return toolPageMetadata(await toolFor(props));
}

export default async function Page(props: Props) {
  return <ToolPageView tool={await toolFor(props)} />;
}
