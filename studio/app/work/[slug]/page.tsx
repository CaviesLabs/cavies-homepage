import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { allProjects, projectNumber } from "@/lib/projects";
import { projectGalleries } from "@/lib/project-galleries";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { StructuredData } from "@/components/structured-data";
import { caseStructuredData } from "@/lib/structured-data";
import { projectSeo } from "@/lib/project-seo";
import { pageMetadata } from "@/lib/seo";
import { departmentPaths } from "@/lib/menu";
import { darkReady } from "@/lib/theme";

// The case studies done in dark (lib/theme.ts). The others stay wholly light.
const darkCases = new Set(["beigman-engineering"]);
export async function generateViewport({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Viewport> {
  const { slug } = await params;
  return darkCases.has(slug) ? darkReady : {};
}

export const dynamicParams = false;

export function generateStaticParams() {
  return allProjects.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = allProjects.find((p) => p.slug === slug);
  if (!project) notFound();
  const seo = projectSeo[slug];
  return pageMetadata({
    title: seo?.title ?? `${project.name}: ${project.category}`,
    description: seo?.description ?? project.description,
    path: `/work/${slug}`,
    image: {
      url: project.image,
      width: project.imageWidth ?? 1440,
      height: project.imageHeight ?? 960,
      alt: `${project.name}: ${project.imageNote}`,
    },
  });
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const index = allProjects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = allProjects[index];
  const nextProject = allProjects[(index + 1) % allProjects.length];
  const isCollaboration = project.kind === "collaboration";
  const gallery = [
    ...(project.gallery ?? []),
    ...(projectGalleries[project.slug] ?? []),
  ];
  return (
    <>
      <StructuredData
        data={caseStructuredData(
          project,
          projectSeo[slug]?.description ?? project.description,
          gallery,
        )}
      />
      <Navigation />
      <main id="main">
        <section className="case-header section-shell">
          <Link
            href={project.kind === "game" ? departmentPaths.games : "/work"}
            className="case-back"
          >
            <ArrowLeft size={16} />{" "}
            {project.kind === "game" ? "Back to games" : "All work"}
          </Link>
          <div className="case-topline">
            <div className="case-category">
              <span className="eyebrow">{project.category}</span>
              {project.status && (
                <span className="case-status">{project.status}</span>
              )}
            </div>
            <span>
              {projectNumber(index)} /{" "}
              {String(allProjects.length).padStart(2, "0")}
            </span>
          </div>
          <h1>{project.name}</h1>
          <div className="case-summary">
            <p>{project.description}</p>
            {!isCollaboration && (
              <div className="case-tags">
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </div>
        </section>
        <div className="case-showcase" style={{ background: project.color }}>
          <a
            href={project.image}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open full-size ${project.name} screenshot`}
          >
            <Image
              src={project.image}
              width={project.imageWidth ?? 1440}
              height={project.imageHeight ?? 960}
              sizes="90vw"
              alt={`${project.name}: ${project.imageNote.toLowerCase()}`}
              priority
            />
          </a>
        </div>
        <p className="case-image-note section-shell">
          <span>
            {project.name} · {project.imageNote}
          </span>
          <a href={project.image} target="_blank" rel="noopener noreferrer">
            View full-size screenshot <ArrowUpRight size={14} />
          </a>
        </p>
        {!isCollaboration && (
          <section className="case-body section-shell">
            <aside className="case-sidebar">
              <div className="case-proves">
                <span>PROVES</span>
                <p>{project.proves}</p>
              </div>
              <div>
                <span>ROLE</span>
                <p>{project.role}</p>
              </div>
              <div>
                <span>
                  {project.story ? "PROJECT SCOPE" : "INTERFACE FOCUS"}
                </span>
                <ul>
                  {project.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </div>
            </aside>
            <div className="case-story">
              {project.story ? (
                project.story.map((section) => (
                  <section key={section.heading}>
                    <h2>{section.heading}</h2>
                    <p>{section.body}</p>
                  </section>
                ))
              ) : (
                <>
                  <h2>
                    {project.kind === "game"
                      ? "The experience."
                      : "The interface."}
                  </h2>
                  <p>{project.approach}</p>
                </>
              )}
              {project.relatedService && (
                <Link href={project.relatedService.href} className="text-link">
                  {project.relatedService.label}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              )}
              {project.gamePage && (
                <Link href={project.gamePage.href} className="text-link">
                  {project.gamePage.label}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              )}
              {project.liveLink && (
                <a
                  className="text-link"
                  href={project.liveLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.liveLink.label}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
        )}
        {isCollaboration && (
          <div className="case-sidebar case-sidebar-solo section-shell">
            <div className="case-proves">
              <span>PROVES</span>
              <p>{project.proves}</p>
            </div>
          </div>
        )}
        {isCollaboration && project.url && (
          <p className="case-collaboration-link section-shell">
            <a
              className="text-link"
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit {project.name}
              <ArrowUpRight size={18} />
            </a>
          </p>
        )}
        {gallery.length > 0 && (
          <section
            className="case-gallery section-shell"
            aria-label="More interface details"
          >
            {gallery.map((item) => (
              <figure
                key={item.src}
                className={
                  item.width && item.width < 900
                    ? "case-gallery-detail"
                    : undefined
                }
              >
                <a
                  href={item.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open full-size image: ${item.caption}`}
                >
                  <Image
                    src={item.src}
                    width={item.width ?? 1440}
                    height={item.height ?? 900}
                    sizes="90vw"
                    alt={`${project.name}: ${item.caption}`}
                  />
                </a>
                <figcaption>
                  <span>{item.caption}</span>
                  <a href={item.src} target="_blank" rel="noopener noreferrer">
                    View full size <ArrowUpRight size={14} />
                  </a>
                </figcaption>
              </figure>
            ))}
          </section>
        )}
        <Link
          className="next-project section-shell"
          href={`/work/${nextProject.slug}`}
        >
          <div>
            <span>EXPLORE THE NEXT PROJECT</span>
            <h2>{nextProject.name}</h2>
          </div>
          <ArrowUpRight strokeWidth={1} />
        </Link>
      </main>
      <Footer />
    </>
  );
}
