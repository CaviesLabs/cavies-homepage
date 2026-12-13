import { ArrowUpRight } from "lucide-react";
import { EnquiryForm } from "@/components/enquiry-form";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { contactEmail, emailHref, telegramHref } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/enquiry-form.module.css";
import { darkReady } from "@/lib/theme";

// done in dark (lib/theme.ts)
export const viewport = darkReady;

export const metadata = pageMetadata({
  title: "Contact us about your project",
  description:
    "Discuss business systems, a website or app, or playable ads with Cavies Studio. Share your project enquiry, or contact us by email or Telegram.",
  path: "/contact",
});

export default function ContactPage() {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  // The page is static, so the form is switched on at build time
  // (ENQUIRY_FORM_ENABLED=true plus the public site key). The Worker still
  // refuses every request unless its own configuration is complete.
  const deliveryEnabled = Boolean(
    turnstileSiteKey && process.env.ENQUIRY_FORM_ENABLED === "true",
  );
  return (
    <>
      <Navigation />
      <main id="main" className={`section-shell ${styles.page}`}>
        <header className={styles.heading}>
          <span className="eyebrow">START A CONVERSATION</span>
          <h1>
            Tell us what you’re <em>building.</em>
          </h1>
          <p>
            Business systems, a website or app, or a playable ad for your game.
          </p>
          <p className={styles.promise}>
            Start small. Send what you have, and a person replies in writing
            with what we would build first, and why. All free.
          </p>
        </header>
        <div className={styles.layout}>
          <div className={styles.side}>
            <section className={styles.after} aria-labelledby="after-title">
              <h2 id="after-title">After you enquire</h2>
              {/* What the form asks, read from its fields (components/enquiry-form.tsx): name, email and
                service are required, and a brief of at least 20 characters; the website is optional. */}
              <dl className={styles.facts}>
                <div>
                  <dt>The form asks</dt>
                  <dd>
                    Your name and email, what you need help with, and a few
                    lines on what you want to build or improve. Your website, if
                    you want to add it.
                  </dd>
                </div>
                <div>
                  <dt>Time to fill in</dt>
                  <dd>About two minutes.</dd>
                </div>
                <div>
                  <dt>Who replies</dt>
                  <dd>A person replies within one business day.</dd>
                </div>
              </dl>
              <p className={styles.afterNext}>
                Next: a reply in writing. A call or a quick demo if you want
                one. All free.
              </p>
            </section>
            <aside
              className={styles.contactOptions}
              aria-labelledby="direct-contact-title"
            >
              <h2 id="direct-contact-title">Talk to us directly</h2>
              <p>
                No form needed. Email or message us with your project and
                priorities.
              </p>
              <a href={emailHref}>
                {contactEmail} <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <a href={telegramHref} target="_blank" rel="noopener noreferrer">
                Telegram <ArrowUpRight size={18} aria-hidden="true" />
                <span className={styles.srOnly}> (opens a new tab)</span>
              </a>
              <p className={styles.nextStep}>
                We’ll discuss fit, scope and next steps before agreeing on any
                work.
              </p>
            </aside>
          </div>
          <EnquiryForm
            deliveryEnabled={deliveryEnabled}
            turnstileSiteKey={turnstileSiteKey}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
