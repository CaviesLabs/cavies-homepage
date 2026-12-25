// The one data file of /practices/tools/ncc-2025-adoption-dates: for each state and territory, when NCC 2025
// starts, the rule that decides the edition, and where that is written. The page, the picker and the line to
// copy draw on nothing else.
//
// How it is kept:
// - Every source is a government page that was opened on its `read` date. A page that could not be opened but
//   was read in an archive copy has `copy`; what rests on a copy is never "confirmed".
// - No text of the National Construction Code or of an Australian Standard is opened for this page or put on
//   it. The rules are in our own words and say no more than the source does.
// - The page says which edition applies under the rule as the source states it. It never judges a building.
// - lib/ncc-dates-check.ts holds these rules to the data, and the build fails when one is broken.
import { toolsPath } from "@/lib/practices";

export type Status = "confirmed" | "not confirmed" | "could not be read";

export type Source = {
  publisher: string;
  title: string;
  /** The page's own address. */
  href: string;
  /** The day we read it. */
  read: string;
  /** Set when the page itself could not be opened that day: the archive copy we read in its place. */
  copy?: { saved: string; href: string };
};

/** What we know, how sure we are of it, and which pages say so. `why` says what is missing. */
type Finding = { words: string; status: Status; why?: string; sources: SourceId[] };

export type Outcome = {
  kind: "edition" | "either" | "depends";
  /** The edition, in a few words. */
  answer: string;
  rule: string;
  notes?: string[];
  status: Status;
  why?: string;
  sources: SourceId[];
};

/** A choice in words, or a span of days: `from` is its first day, `before` the day after its last. */
export type Option = { next: Step } & ({ label: string } | { from?: string; before?: string });
export type Question = { ask: string; options: Option[] };
export type Step = Question | Outcome;

export type StateRow = {
  code: string;
  name: string;
  /** The edition this row is about, and the day it starts here (null: not adopted). */
  edition: "NCC 2025";
  startDate: string | null;
  start: Finding;
  rule: Finding;
  first: Step;
};

export const nccDatesPath = `${toolsPath}/ncc-2025-adoption-dates`;

const read = "2026-12-26";
const archived = (stamp: string, href: string) => ({
  saved: `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}`,
  href: `https://web.archive.org/web/${stamp}/${href}`,
});

const abcbTable = "https://ncc.abcb.gov.au/ncc-2025/ncc-2025-state-and-territory-adoption-information";
const vicPage = "https://www.building.vic.gov.au/before-you-start-building/building-standards-in-victoria";
const saPage = "https://plan.sa.gov.au/resources/building/building_code";
const actPage = "https://www.planning.act.gov.au/planning-projects/building-regulatory-system/national-construction-code-ncc";

export const sources = {
  abcb: {
    publisher: "Australian Building Codes Board",
    title: "NCC 2025 state and territory adoption information",
    href: abcbTable,
    read,
    copy: archived("20261017013051", abcbTable),
  },
  nswPage: {
    publisher: "NSW Government",
    title: "How to comply with the National Construction Code (NCC)",
    href: "https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/how-to-comply-national-construction-code",
    read,
  },
  nswRelease: {
    publisher: "NSW Government",
    title: "NSW to adopt new National Construction Code in May 2027",
    href: "https://www.nsw.gov.au/ministerial-releases/nsw-to-adopt-new-national-construction-code-may-2027",
    read,
  },
  vicPage: {
    publisher: "Victorian Government",
    title: "Understanding standards and regulations",
    href: vicPage,
    read,
    copy: archived("20260820100945", vicPage),
  },
  qldPage: {
    publisher: "Business Queensland",
    title: "Delayed adoption of the National Construction Code 2025 in Queensland",
    href: "https://www.business.qld.gov.au/industries/building-property-development/building-construction/laws-codes-standards/delayed-adoption-ncc",
    read,
  },
  qldAct: {
    publisher: "Queensland Legislation",
    title: "Building Act 1975, section 37",
    href: "https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-1975-011#sec.37",
    read,
  },
  saPage: {
    publisher: "PlanSA",
    title: "Building Code",
    href: saPage,
    read,
    copy: archived("20260302164420", saPage),
  },
  waAlert: {
    publisher: "WA Building and Energy",
    title: "Implementation of BCA 2025 in Western Australia",
    href: "https://newsletters.lgirs.wa.gov.au/t/r-e-tuxilid-l-b/",
    read,
  },
  waPools: {
    publisher: "WA Building and Energy",
    title: "Industry Bulletin 175: private swimming pools",
    href: "https://www.wa.gov.au/system/files/2026-05/ib175_bca_2025_state_additions_and_variations_private_swimming_pools.pdf",
    read,
  },
  waChanges: {
    publisher: "WA Building and Energy",
    title: "Industry Bulletin 176: modifications to BCA 2025",
    href: "https://www.wa.gov.au/system/files/2026-05/ib176_modifications_to_bca_2025_bar_no2_2026.pdf",
    read,
  },
  tasAct: {
    publisher: "Tasmanian Legislation",
    title: "Building Act 2016, section 11",
    href: "https://www.legislation.tas.gov.au/view/whole/html/inforce/current/act-2016-025#GS11@EN",
    read,
  },
  actPage: {
    publisher: "ACT Government",
    title: "National Construction Code (NCC)",
    href: actPage,
    read,
    copy: archived("20261218162932", actPage),
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof sources;

const depends = "Depends: ask your building surveyor or certifier";
const before2025 = "An edition before NCC 2025";
const either = "Either NCC 2022 or NCC 2025";

// ---------- why something is not confirmed ----------
const boardCopy = "The code board's site is in maintenance, so the date comes from a copy of its table saved on 17 October 2026.";
const vicCopy = "We could not open Victoria's page. We read a copy saved on 20 August 2026, and that page was last updated before NCC 2025 started.";
const saUnread = "We could not open South Australia's page, and have not found a rule for a job that runs across the change.";
const actCopy = "We could not open the ACT's page. We read a copy saved on 18 December 2026.";
const nswStep = "NSW gives the date. The pages we read do not say which step fixes the edition for this change. For the July 2025 amendment it was the day the application was lodged.";

// ---------- New South Wales ----------
const nswLodged = (certificate: string, which: string): Question => ({
  ask: `When was, or will, the ${certificate} application be lodged?`,
  options: [
    {
      before: "2025-07-29",
      next: {
        kind: "depends",
        answer: depends,
        rule: "The NSW page covers applications lodged on or after 29 July 2025. It does not say which edition applies to an earlier one.",
        status: "not confirmed",
        why: "The page we read does not cover this case.",
        sources: ["nswPage"],
      },
    },
    {
      from: "2025-07-29",
      before: "2027-05-01",
      next: {
        kind: "edition",
        answer: "NCC 2022 Amendment 2",
        rule: `NSW assesses ${which} lodged on or after 29 July 2025 against NCC 2022 Amendment 2. It adopts NCC 2025 on 1 May 2027.`,
        notes: ["The page does not say what happens to an application lodged before 1 May 2027 and still undecided on that day."],
        status: "confirmed",
        sources: ["nswPage"],
      },
    },
    {
      from: "2027-05-01",
      next: {
        kind: "edition",
        answer: "NCC 2025",
        rule: "NSW adopts NCC 2025 on 1 May 2027.",
        status: "not confirmed",
        why: nswStep,
        sources: ["nswPage", "nswRelease"],
      },
    },
  ],
});

const nsw: StateRow = {
  code: "NSW",
  name: "New South Wales",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027", status: "confirmed", sources: ["nswPage", "nswRelease"] },
  rule: {
    words: "NCC 2022 Amendment 2 applies to complying development certificate applications, and most construction certificate applications, lodged on or after 29 July 2025. Multi-storey buildings with several construction certificates have a rule of their own.",
    status: "not confirmed",
    why: nswStep,
    sources: ["nswPage"],
  },
  first: {
    ask: "What is the application for?",
    options: [
      { label: "A complying development certificate", next: nswLodged("complying development certificate", "complying development certificate applications") },
      { label: "A construction certificate", next: nswLodged("construction certificate", "most construction certificate applications") },
      {
        label: "One of several construction certificates for a multi-storey building",
        next: {
          kind: "depends",
          answer: depends,
          rule: "Since 3 February 2023, NSW has worked out the edition in its own way for a multi-storey building with several construction certificate applications.",
          status: "not confirmed",
          why: "The page says the rule is different. We have not read the rule itself.",
          sources: ["nswPage"],
        },
      },
      {
        label: "Remedial work on an apartment building",
        next: {
          kind: "depends",
          answer: depends,
          rule: "In March 2026 NSW said its variations would let owners doing remedial work on an apartment building choose the waterproofing requirements of either edition.",
          notes: ["This is about waterproofing only."],
          status: "not confirmed",
          why: "This is from the announcement. We have not read the variation itself.",
          sources: ["nswRelease"],
        },
      },
    ],
  },
};

// ---------- Victoria ----------
const vicPlumbing = "Plumbing: lead-free products are required where the installation starts on or after 1 May 2026, whatever the date of the permit or contract.";
const vic: StateRow = {
  code: "VIC",
  name: "Victoria",
  edition: "NCC 2025",
  startDate: "2026-05-01",
  start: { words: "1 May 2026", status: "not confirmed", why: vicCopy, sources: ["vicPage", "abcb"] },
  rule: {
    words: "NCC 2025 applies to projects where design work had not started before the change. A project already in design or construction can keep using the standards in place when work on it started.",
    status: "not confirmed",
    why: vicCopy,
    sources: ["vicPage"],
  },
  first: {
    ask: "Had design work on the project started before 1 May 2026?",
    options: [
      {
        label: "No",
        next: {
          kind: "edition",
          answer: "NCC 2025",
          rule: "Victoria adopted NCC 2025 on 1 May 2026, for projects where design work had not started by then.",
          status: "not confirmed",
          why: vicCopy,
          sources: ["vicPage", "abcb"],
        },
      },
      {
        label: "Yes, or construction had started",
        next: {
          kind: "edition",
          answer: "The edition in place when the project started can still be used",
          rule: "A project already in design or construction when NCC 2025 was adopted can keep using the standards in place when work on it started.",
          notes: [vicPlumbing],
          status: "not confirmed",
          why: vicCopy,
          sources: ["vicPage"],
        },
      },
      {
        label: "It is hard to say",
        next: {
          kind: "depends",
          answer: depends,
          rule: "The page turns on whether design work had started. It does not say how much work counts as a start. The building surveyor appointed for the project issues the building permit.",
          notes: [vicPlumbing],
          status: "not confirmed",
          why: vicCopy,
          sources: ["vicPage"],
        },
      },
    ],
  },
};

// ---------- Queensland ----------
const qldRegulation = "A regulation can switch this off for a particular change.";
const qld: StateRow = {
  code: "QLD",
  name: "Queensland",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027", status: "confirmed", sources: ["qldPage"] },
  rule: {
    words: "NCC 2022 applies until then. After the change, the earlier rules can still be used where work had lawfully started, the approval had been given or the application had been made before it, and in some cases where the design was well advanced.",
    status: "confirmed",
    sources: ["qldPage", "qldAct"],
  },
  first: {
    ask: "Where will the building approval be on 1 May 2027?",
    options: [
      {
        label: "Already given",
        next: {
          kind: "edition",
          answer: "NCC 2022",
          rule: "NCC 2022 applies in Queensland until 1 May 2027. Under the Act, the earlier rules can still be used for work whose approval was given before the change, even if the work has not started.",
          notes: [qldRegulation],
          status: "confirmed",
          sources: ["qldPage", "qldAct"],
        },
      },
      {
        label: "Applied for, not decided",
        next: {
          kind: "edition",
          answer: "NCC 2022 can still be used",
          rule: "Where the application was made before the building rules changed, the approval may be given under the rules in force just before the change.",
          notes: [qldRegulation],
          status: "confirmed",
          sources: ["qldPage", "qldAct"],
        },
      },
      {
        label: "Not applied for yet",
        next: {
          ask: "Will design work have started before 1 May 2027?",
          options: [
            {
              label: "No",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "Queensland adopts NCC 2025 on 1 May 2027. The exceptions are for jobs that were under way before the change.",
                status: "confirmed",
                sources: ["qldPage", "qldAct"],
              },
            },
            {
              label: "Yes, in part or in full",
              next: {
                kind: "depends",
                answer: depends,
                rule: "The earlier rules can be used only if planning for the work started before the change and the building certifier states three things in writing: the design was finished or substantially progressed before the change, it would have to change to meet the new rules, and the changes needed are not minor.",
                notes: [qldRegulation],
                status: "confirmed",
                sources: ["qldPage", "qldAct"],
              },
            },
          ],
        },
      },
    ],
  },
};

// ---------- South Australia ----------
const saSpan = (work: "building" | "plumbing", day: string, from: string, earlier: Outcome): Question => ({
  ask: `When does the ${work} work fall, from application to finish?`,
  options: [
    { label: `All of it before ${day}`, next: earlier },
    {
      label: `It runs across ${day}`,
      next: {
        kind: "depends",
        answer: depends,
        rule: `NCC 2025 starts for ${work} work on ${day}. We have not found the rule for a job that runs across that date.`,
        status: "could not be read",
        why: saUnread,
        sources: ["saPage", "abcb"],
      },
    },
    {
      label: `All of it on or after ${day}`,
      next: { kind: "edition", answer: "NCC 2025", rule: from, status: "not confirmed", why: boardCopy, sources: ["abcb"] },
    },
  ],
});
const sa: StateRow = {
  code: "SA",
  name: "South Australia",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027 for building work, 1 May 2026 for plumbing work", status: "not confirmed", why: boardCopy, sources: ["abcb"] },
  rule: {
    words: "Building and plumbing work have different start dates. We have not found what happens to a job that runs across the change.",
    status: "could not be read",
    why: saUnread,
    sources: ["saPage", "abcb"],
  },
  first: {
    ask: "Is it building work or plumbing work?",
    options: [
      {
        label: "Building work",
        next: saSpan("building", "1 May 2027", "The building volumes of NCC 2025 start in South Australia on 1 May 2027.", {
          kind: "edition",
          answer: "NCC 2022",
          rule: "South Australia uses NCC 2022, and the building volumes of NCC 2025 do not start there until 1 May 2027.",
          notes: ["Some parts of NCC 2022 have start dates of their own in South Australia, such as those for alterations to existing homes."],
          status: "not confirmed",
          why: `${boardCopy} We could not open South Australia's page, and read a copy saved on 2 March 2026.`,
          sources: ["saPage", "abcb"],
        }),
      },
      {
        label: "Plumbing work",
        next: saSpan("plumbing", "1 May 2026", "The plumbing volume of NCC 2025 started in South Australia on 1 May 2026, a year before the building volumes.", {
          kind: "edition",
          answer: before2025,
          rule: "The plumbing volume of NCC 2025 started in South Australia on 1 May 2026.",
          status: "not confirmed",
          why: boardCopy,
          sources: ["abcb"],
        }),
      },
    ],
  },
};

// ---------- Western Australia ----------
const waVolumes = "This is about the two building volumes of the code, not the plumbing volume.";
const waEarlier: Outcome = {
  kind: "edition",
  answer: before2025,
  rule: "WA adopted the building volumes of NCC 2025 on 1 May 2026.",
  notes: [waVolumes],
  status: "confirmed",
  sources: ["waAlert"],
};
const wa: StateRow = {
  code: "WA",
  name: "Western Australia",
  edition: "NCC 2025",
  startDate: "2026-05-01",
  start: { words: "1 May 2026, with a choice of edition for most permits until 30 April 2027", status: "confirmed", sources: ["waAlert"] },
  rule: {
    words: "Most building permit applications can use the edition in effect, or the one in effect 12 months before the application is made. New private swimming pools have had to use NCC 2025 since 1 May 2026.",
    status: "confirmed",
    sources: ["waAlert", "waPools"],
  },
  first: {
    ask: "What is the building permit for?",
    options: [
      {
        label: "Most building work",
        next: {
          ask: "When was, or will, the building permit application be made?",
          options: [
            { before: "2026-05-01", next: waEarlier },
            {
              from: "2026-05-01",
              before: "2027-05-01",
              next: {
                kind: "either",
                answer: either,
                rule: "Most WA building permit applications can use the edition in effect, or the one in effect 12 months before the application is made. NCC 2022 with its two amendments can be used until 30 April 2027.",
                notes: [waVolumes],
                status: "confirmed",
                sources: ["waAlert"],
              },
            },
            {
              from: "2027-05-01",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "NCC 2025 becomes mandatory for most WA building permit applications from 1 May 2027.",
                notes: [waVolumes],
                status: "confirmed",
                sources: ["waAlert"],
              },
            },
          ],
        },
      },
      {
        label: "A new private swimming pool or its safety barrier",
        next: {
          ask: "Was the job under way before 1 May 2026?",
          options: [
            {
              label: "Yes",
              next: {
                kind: "depends",
                answer: depends,
                rule: "NCC 2025 has been mandatory for new private swimming pools and their safety barriers since 1 May 2026. The bulletin does not say how a job already under way on that day is treated.",
                status: "not confirmed",
                why: "The bulletin we read does not cover this case.",
                sources: ["waPools"],
              },
            },
            {
              label: "No",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "NCC 2025 has been mandatory for new private swimming pools and their safety barriers since 1 May 2026.",
                notes: ["WA changes some of the pool requirements. The bulletin lists the changes."],
                status: "confirmed",
                sources: ["waPools"],
              },
            },
          ],
        },
      },
      {
        label: "A school or early childhood centre in a bushfire prone area",
        next: {
          kind: "depends",
          answer: depends,
          rule: "For these buildings, WA lets earlier bushfire requirements be used until 30 April 2028. This is about the bushfire requirements only.",
          status: "confirmed",
          sources: ["waAlert", "waChanges"],
        },
      },
    ],
  },
};

// ---------- Tasmania ----------
const tas: StateRow = {
  code: "TAS",
  name: "Tasmania",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027 (it was also in force from 1 May to 4 June 2026)", status: "not confirmed", why: boardCopy, sources: ["abcb"] },
  rule: {
    words: "A new edition does not apply where the certificate of likely compliance was issued before the state adopted it, or where the building surveyor or permit authority certifies in writing that the design had made substantial progress by then.",
    status: "confirmed",
    sources: ["tasAct"],
  },
  first: {
    ask: "When was, or will, the certificate of likely compliance be issued?",
    options: [
      {
        before: "2026-05-01",
        next: {
          kind: "edition",
          answer: before2025,
          rule: "A new edition does not apply where the certificate of likely compliance was issued before the state adopted it. Tasmania first adopted NCC 2025 on 1 May 2026.",
          status: "not confirmed",
          why: boardCopy,
          sources: ["tasAct", "abcb"],
        },
      },
      {
        from: "2026-05-01",
        before: "2026-06-05",
        next: {
          kind: "depends",
          answer: depends,
          rule: "Tasmania adopted NCC 2025 for these five weeks, then put it off to 1 May 2027.",
          status: "not confirmed",
          why: `${boardCopy} We could not open Tasmania's page about this period.`,
          sources: ["abcb", "tasAct"],
        },
      },
      {
        from: "2026-06-05",
        before: "2027-05-01",
        next: {
          kind: "edition",
          answer: before2025,
          rule: "Tasmania stopped using NCC 2025 after 4 June 2026 and adopts it again on 1 May 2027. A new edition does not apply where the certificate was issued before the state adopted it.",
          status: "not confirmed",
          why: `${boardCopy} We could not open Tasmania's page, which should name the edition.`,
          sources: ["abcb", "tasAct"],
        },
      },
      {
        from: "2027-05-01",
        next: {
          ask: "Will design work have started before 1 May 2027?",
          options: [
            {
              label: "No",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "Tasmania adopts NCC 2025 on 1 May 2027. The exceptions are for work that was certified or well into design before then.",
                status: "not confirmed",
                why: boardCopy,
                sources: ["abcb", "tasAct"],
              },
            },
            {
              label: "Yes, in part or in full",
              next: {
                kind: "depends",
                answer: depends,
                rule: "The new edition does not apply if the building surveyor or permit authority certifies in writing that the design had made substantial progress before the state adopted it. The new edition can be used anyway.",
                status: "not confirmed",
                why: boardCopy,
                sources: ["tasAct", "abcb"],
              },
            },
          ],
        },
      },
    ],
  },
};

// ---------- Australian Capital Territory ----------
const actName = "Name the edition the project uses. A project cannot mix the two.";
const act: StateRow = {
  code: "ACT",
  name: "Australian Capital Territory",
  edition: "NCC 2025",
  startDate: "2026-05-01",
  start: { words: "1 May 2026, mandatory from 1 May 2027", status: "not confirmed", why: actCopy, sources: ["actPage", "abcb"] },
  rule: {
    words: "A project with building approval between those dates can use either edition. So can one whose development or works approval application was lodged before 1 November 2026, until the development application expires.",
    status: "not confirmed",
    why: actCopy,
    sources: ["actPage"],
  },
  first: {
    ask: "Was a development application or works approval application lodged before 1 November 2026?",
    options: [
      {
        label: "Yes",
        next: {
          kind: "either",
          answer: either,
          rule: "A project whose development or works approval application was formally lodged before 1 November 2026 can seek building approval under either edition until the development application expires.",
          notes: [actName],
          status: "not confirmed",
          why: actCopy,
          sources: ["actPage"],
        },
      },
      {
        label: "No, or none is needed",
        next: {
          ask: "When was, or will, building approval be given?",
          options: [
            {
              before: "2026-05-01",
              next: {
                kind: "edition",
                answer: before2025,
                rule: "NCC 2025 started in the ACT on 1 May 2026.",
                status: "not confirmed",
                why: actCopy,
                sources: ["actPage"],
              },
            },
            {
              from: "2026-05-01",
              before: "2027-05-01",
              next: {
                kind: "either",
                answer: either,
                rule: "A project with building approval between 1 May 2026 and 1 May 2027 can use either edition, with the ACT appendix for that edition.",
                notes: [actName],
                status: "not confirmed",
                why: actCopy,
                sources: ["actPage"],
              },
            },
            {
              from: "2027-05-01",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "NCC 2025, with the ACT's 2025 appendix, is mandatory from 1 May 2027.",
                status: "not confirmed",
                why: actCopy,
                sources: ["actPage"],
              },
            },
          ],
        },
      },
    ],
  },
};

// ---------- Northern Territory ----------
const ntUnread = `${boardCopy} We could not open the Northern Territory's page, which should name the edition in use.`;
const nt: StateRow = {
  code: "NT",
  name: "Northern Territory",
  edition: "NCC 2025",
  startDate: null,
  start: { words: "Not adopted", status: "not confirmed", why: ntUnread, sources: ["abcb"] },
  rule: {
    words: "The code board lists NCC 2025 as not adopted in the Northern Territory, with no start date.",
    status: "not confirmed",
    why: ntUnread,
    sources: ["abcb"],
  },
  first: {
    kind: "edition",
    answer: before2025,
    rule: "The code board lists NCC 2025 as not adopted in the Northern Territory, with no start date.",
    notes: ["Ask your building certifier which edition is in use."],
    status: "not confirmed",
    why: ntUnread,
    sources: ["abcb"],
  },
};

export const states: StateRow[] = [nsw, vic, qld, sa, wa, tas, act, nt];

// ---------- the page's words ----------
export const nccDates = {
  name: "NCC 2025 adoption dates",
  title: "NCC 2025 adoption date by state: NSW, Victoria, Queensland, WA",
  description:
    "The NCC 2025 adoption date in NSW, Victoria, Queensland, WA, SA, Tasmania, the ACT and the NT, the rule for jobs under way, and the government source.",
  first: "NCC 2025 adoption",
  second: "date by state",
  lead: "Pick a state or territory and answer up to two questions. You get the edition of the National Construction Code that applies, the rule behind it and the government page that says so.",
  /** Under the eight dates on the first screen. */
  glance: "The date NCC 2025 starts. The rule for a job already under way is below.",
  pickTitle: "Which edition applies?",
  pickLead: "The date alone does not always settle it. Some states also look at how far the job had got.",
  state: "State or territory",
  noScript: "The questions need JavaScript. Every state's date, rule and source is in the list below.",
  waiting: "Your answer appears here.",
  sources: "Where it says so",
  copyTitle: "A line for your report",
  copy: "Copy the line",
  copied: "Copied.",
  copyFailed: "Copying did not work here. Select the line and copy it.",
  listTitle: "Every state and territory",
  listLead: "The date NCC 2025 starts and the rule for jobs under way.",
  about: "About this page",
  advice: "This is general information from the pages linked here, checked on the dates shown. It is not advice, and a rule can change.",
  scope: "It covers which edition applies, not what the edition says. State variations can start on other dates. Plumbing can have a start date of its own, as in South Australia.",
  link: "NCC 2025 adoption dates by state",
};

export const statusWords: Record<Status, string> = {
  confirmed: "Confirmed",
  "not confirmed": "Not confirmed",
  "could not be read": "Source could not be read",
};

// ---------- reading the data ----------
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 2027-05-01 as "1 May 2027". Worked out from the text, so no time zone can move it. */
export function dayWords(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}
const dayBefore = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

export const isQuestion = (step: Step): step is Question => "ask" in step;

export function optionLabel(option: Option) {
  if ("label" in option) return option.label;
  const { from, before } = option;
  if (from && before) return `${dayWords(from)} to ${dayWords(dayBefore(before))}`;
  return from ? `On or after ${dayWords(from)}` : `Before ${dayWords(before!)}`;
}

/** The option of a question about a date that holds this day. */
export const optionOn = (question: Question, day: string) =>
  question.options.findIndex((o) => !("label" in o) && (!o.from || day >= o.from) && (!o.before || day < o.before));

/** The questions met on the way through these picks, and the answer once there is one. */
export function walk(row: StateRow, picks: number[]) {
  const asked: { question: Question; pick: number | undefined }[] = [];
  let step: Step | undefined = row.first;
  while (step && isQuestion(step)) {
    const pick: number | undefined = picks[asked.length];
    asked.push({ question: step, pick });
    step = pick === undefined ? undefined : step.options[pick]?.next;
  }
  return { asked, outcome: step };
}

export const sourceOf = (id: SourceId): Source => sources[id];

/** "read 26 December 2026", and from which copy when the page itself did not open. */
export const readWords = ({ read: day, copy }: Source) =>
  `read ${dayWords(day)}${copy ? `, from an archive copy saved ${dayWords(copy.saved)}` : ""}`;

/** The one line to copy into a report: the answer, what was picked, how sure it is and where it is written. */
export function reportLine(row: StateRow, picks: number[]) {
  const { asked, outcome } = walk(row, picks);
  if (!outcome) return "";
  const given = asked.map(({ question, pick }) => `${question.ask} ${optionLabel(question.options[pick!])}.`);
  return [
    `NCC edition, ${row.name}: ${outcome.answer}.`,
    ...given,
    ...(outcome.status === "confirmed" ? [] : [`${statusWords[outcome.status]}.`]),
    `Source: ${outcome.sources.map(sourceOf).map((s) => `${s.publisher}, ${s.title}, ${s.href} (${readWords(s)})`).join("; ")}.`,
    "General information, not advice.",
  ].join(" ");
}
