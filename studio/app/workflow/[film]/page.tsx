// /workflow/<slug>: one page per film in lib/workflow-demo.ts (/workflow/fire, /workflow/architectural).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { darkReady } from "@/lib/theme";
import { workflowFilmBySlug, workflowFilms } from "@/lib/workflow-demo";
import { WorkflowFilmPage, workflowFilmMetadata } from "../workflow-film-page";

export const dynamicParams = false;
export const viewport = darkReady;

export function generateStaticParams() {
  return workflowFilms.map(({ slug }) => ({ film: slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ film: string }>;
}): Promise<Metadata> {
  const film = workflowFilmBySlug((await params).film);
  if (!film) notFound();
  return workflowFilmMetadata(film);
}

export default async function Page({
  params,
}: {
  params: Promise<{ film: string }>;
}) {
  const film = workflowFilmBySlug((await params).film);
  if (!film) notFound();
  return <WorkflowFilmPage film={film} />;
}
