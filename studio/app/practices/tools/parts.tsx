// What the hub and the tool pages share: the picture, the enquiry part and the data for search engines.
import Link from "next/link";
import { enquiry, hub } from "@/lib/practice-tools";
import { practicesPath, practicesSeo, toolsPath } from "@/lib/practices";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import { absoluteUrl, siteName, siteUrl } from "@/lib/seo";
import { toolEnquiryHref, type ToolEnquiryKey } from "@/lib/tool-enquiry";
import base from "../page.module.css";

type Shown = { src: string; width: number; height: number; alt: string; caption: string };

/** A picture shown whole and flat, linked to its full size (a phone shows it small). */
export function WholePicture({ picture, sizes, className, first = false }: { picture: Shown; sizes: string; className: string; first?: boolean }) {
  return (
    <figure className={className}>
      <a href={picture.src} aria-label={`Open the picture at full size. ${picture.alt}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pictureAt(picture.src, 1080)}
          srcSet={srcSetOf(picture.src)}
          sizes={sizes}
          width={picture.width}
          height={picture.height}
          alt={picture.alt}
          {...(first ? { fetchPriority: "high" as const } : { loading: "lazy" as const, decoding: "async" as const })}
        />
      </a>
      <figcaption>{picture.caption}</figcaption>
    </figure>
  );
}

/** The way to write to us, with the tool named in the link (lib/tool-enquiry.ts). */
export function EnquiryPart({ about }: { about: ToolEnquiryKey }) {
  return (
    <section className={base.last} aria-labelledby="enquiry-title">
      <h2 id="enquiry-title">{enquiry.title}</h2>
      <p>{enquiry.line}</p>
      <Link prefetch={false} href={toolEnquiryHref(about)} className="button">
        {enquiry.button}
      </Link>
    </section>
  );
}

/** Breadcrumb and WebPage, as on /practices. No rating, price or FAQ data. */
export function pageGraph({ path, title, description, name }: { path: string; title: string; description: string; name?: string }) {
  const url = absoluteUrl(path);
  const trail = [
    { name: siteName, item: `${siteUrl}/` },
    { name: practicesSeo.serviceName, item: absoluteUrl(practicesPath) },
    { name: hub.name, item: absoluteUrl(toolsPath) },
    ...(name ? [{ name, item: url }] : []),
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: trail.map((step, k) => ({ "@type": "ListItem", position: k + 1, ...step })),
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
    ],
  };
}
