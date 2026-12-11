import { ArrowUpRight, Gamepad2, Layers2, Workflow } from "lucide-react";
import Link from "next/link";
import { departmentPaths } from "@/lib/menu";
import { scopeContactHref, type HelpId } from "@/lib/project-scope";
import { ScopeBuilder } from "./scope-builder";

/**
 * Work with us: one card for what each department offers a client (Meow's 15a and 16a, 11 Dec 2026).
 * The words are the departments' own pages' (lib/lobby.ts, lib/departments.ts, /playable-ads).
 */
const plans: {
  name: string;
  icon: typeof Layers2;
  help: HelpId;
  /** How it is paid: the large word, then the small line beside it. */
  paid: [string, string];
  description: string;
  items: string[];
  action: string;
  detailsHref: string;
  featured?: boolean;
}[] = [
  {
    name: "Business systems",
    icon: Workflow,
    help: "systems",
    paid: ["Monthly", "Tailored quote"],
    description:
      "Software and workflows built around how your business already runs.",
    items: [
      "Priorities agreed before kickoff",
      "Drafts a person reviews and sends",
      "A person keeps the step that matters",
    ],
    action: "Discuss your business",
    detailsHref: departmentPaths.consulting,
  },
  {
    name: "Websites and apps",
    icon: Layers2,
    help: "apps",
    paid: ["Monthly", "Tailored quote"],
    description:
      "Websites, product interfaces and apps, designed and built.",
    items: [
      "Website and interface design",
      "Frontend build & integration",
      "Launch and ongoing improvements",
    ],
    action: "Discuss your website or app",
    detailsHref: departmentPaths.apps,
    featured: true,
  },
  {
    name: "Playable ads",
    icon: Gamepad2,
    help: "ads",
    paid: ["Fixed price", "Quoted in a day"],
    description:
      "A short piece of your mobile game that a person can play inside an ad.",
    items: [
      "Made from your game’s art",
      "Exported for the networks you choose",
      "One round of changes",
    ],
    action: "Ask for a quote",
    detailsHref: "/playable-ads",
  },
];

export function Pricing() {
  return (
    <section
      id="pricing"
      className="pricing-section section-shell"
      aria-labelledby="pricing-title"
    >
      <div className="section-heading pricing-heading">
        <div>
          <h2 id="pricing-title">
            Work <em>with us.</em>
          </h2>
        </div>
      </div>
      <div className="pricing-grid">
        {plans.map((plan) => (
          <article
            className={`pricing-plan${plan.featured ? " pricing-plan-featured" : ""}`}
            key={plan.name}
          >
            <div className="pricing-plan-top">
              <h3>{plan.name}</h3>
              <plan.icon size={26} strokeWidth={1.3} />
            </div>
            <div className="plan-price">
              <span>{plan.paid[0]}</span>
              <span>{plan.paid[1]}</span>
            </div>
            <p className="plan-description">{plan.description}</p>
            <span className="plan-divider" />
            <ul>
              {plan.items.map((item) => (
                <li key={item}>
                  <span aria-hidden="true">↳</span>
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={scopeContactHref({ help: plan.help })}
              className="plan-action"
            >
              {plan.action}
              <ArrowUpRight size={18} />
            </Link>
            <Link href={plan.detailsHref} className="plan-details">
              What’s included <ArrowUpRight size={15} />
            </Link>
          </article>
        ))}
      </div>
      <ScopeBuilder />
    </section>
  );
}
