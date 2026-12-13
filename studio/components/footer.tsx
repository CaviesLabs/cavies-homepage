import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import {
  businessWebsitesHref,
  contactEmail,
  contactHref,
  emailHref,
  telegramHref,
} from "@/lib/contact";
import { menuLinks } from "@/lib/menu";
import { linkedInUrl, xUrl } from "@/lib/seo";
import { themeSwitchIn } from "@/lib/theme";
import { ThemeSwitch } from "./theme-switch";

/** `current`: the address of the page in view, when the footer's departments link it. */
export function Footer({ current }: { current?: string } = {}) {
  return (
    <footer id="contact" className="footer">
      <div className="footer-title">
        <h2>
          Let’s <em>talk.</em>
        </h2>
        <Link
          href={contactHref}
          className="contact-orb"
          aria-label="Discuss your project"
        >
          <ArrowUpRight strokeWidth={1.2} />
        </Link>
      </div>
      <div className="contact-links">
        <Link href={contactHref}>
          Prepare an enquiry <ArrowUpRight size={18} />
        </Link>
        <a href={emailHref}>
          {contactEmail} <ArrowUpRight size={18} />
        </a>
        <a href={telegramHref} target="_blank" rel="noopener noreferrer">
          Telegram <ArrowUpRight size={18} />
        </a>
      </div>
      <nav className="footer-departments" aria-label="Departments">
        {menuLinks
          .filter((l) => l.number)
          .map((l) => (
            <Link
              prefetch={false}
              key={l.href}
              href={l.href}
              aria-current={l.href === current ? "page" : undefined}
            >
              <span>{l.number}</span>
              {l.label}
            </Link>
          ))}
      </nav>
      <div className="footer-bottom">
        <Link href="/" className="wordmark">
          <Image src="/brand/cavies-mark.png" width={31} height={27} alt="" />
          <span>
            cavies<span className="wordmark-studio">studio</span>
          </span>
        </Link>
        <div>
          <nav className="footer-nav" aria-label="Footer">
            <Link href={businessWebsitesHref}>Websites</Link>
            <Link href="/playable-ads">Playable ads</Link>
            <Link href="/work">Work</Link>
            <Link href="/in-action">In action</Link>
            <Link href="/#pricing">Work with us</Link>
            <Link href="/privacy">Privacy</Link>
            <a href={linkedInUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href={xUrl} target="_blank" rel="noopener noreferrer">
              X
            </a>
          </nav>
          <span className="footer-legal">
            <span>© {new Date().getFullYear()} Cavies</span>
            <span>Made in Australia.</span>
          </span>
          {themeSwitchIn.footer && <ThemeSwitch place="footer" />}
        </div>
      </div>
    </footer>
  );
}
