// The one data file of /practices/tools/ncc-2025-adoption-dates: for each state and territory, when NCC 2025
// starts, the rule that decides the edition, and where that is written. The page, the picker and the line to
// copy draw on nothing else.
//
// How it is kept:
// - Every source is a government page that was opened on its own `read` date. One that did not open, but was read
//   in an archive copy, has `copy`. One that did not open and has no copy is in `unread`. What rests on either is
//   never "confirmed", and the words that say so are made from those dates (`reasonOf`), never typed.
// - The sentence each source was read for is in lib/ncc-dates-quotes.ts, with the day it was read.
// - `gap` is what the pages we read do not say. It is typed, so it is checked again whenever a source is read.
// - No text of the National Construction Code or of an Australian Standard is opened for this page or put on
//   it. The rules are in our own words and say no more than the source does.
// - The page says which edition applies under the rule as the source states it. It never judges a building.
// - lib/ncc-dates-check.ts holds these rules to the data, and the build fails when one is broken.
// - Reading the sources again, step by step: docs/NCC-REREAD.md.
import { toolsPath } from "@/lib/practices";

export type Status = "confirmed" | "not confirmed" | "could not be read";

export type Source = {
  publisher: string;
  title: string;
  /** How a sentence names it: "Victoria's page". */
  page: string;
  /** The page's own address. */
  href: string;
  /** The day we read it. */
  read: string;
  /** The day the page says it was last updated, where that matters. */
  updated?: string;
  /** Set when the page itself did not open that day: the archive copy we read in its place. */
  copy?: { saved: string; href: string };
};

/** A page that should settle something, did not open on the day we tried, and has no archive copy. */
export type Unread = Pick<Source, "publisher" | "title" | "page" | "href"> & { tried: string };

/** How sure we are of something, and which pages it rests on. */
export type Claim = {
  status: Status;
  /** What was confirmed, when it is not the whole answer. */
  about?: string;
  /** What the pages we read do not say. */
  gap?: string;
  sources: SourceId[];
  unread?: UnreadId[];
};
type Finding = Claim & { words: string };

export type Outcome = Claim & {
  kind: "edition" | "either" | "depends";
  /** The edition, in a few words. */
  answer: string;
  rule: string;
  notes?: string[];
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
    page: "the code board's table",
    href: abcbTable,
    read: "2026-12-26",
    copy: archived("20261017013051", abcbTable),
  },
  nswPage: {
    publisher: "NSW Government",
    title: "How to comply with the National Construction Code (NCC)",
    page: "the NSW page",
    href: "https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/how-to-comply-national-construction-code",
    read: "2026-12-26",
  },
  nswRelease: {
    publisher: "NSW Government",
    title: "NSW to adopt new National Construction Code in May 2027",
    page: "the NSW announcement",
    href: "https://www.nsw.gov.au/ministerial-releases/nsw-to-adopt-new-national-construction-code-may-2027",
    read: "2026-12-26",
  },
  vicPage: {
    publisher: "Victorian Government",
    title: "Understanding standards and regulations",
    page: "Victoria's page",
    href: vicPage,
    read: "2026-12-26",
    updated: "2026-04-07",
    copy: archived("20260820100945", vicPage),
  },
  qldPage: {
    publisher: "Business Queensland",
    title: "Delayed adoption of the National Construction Code 2025 in Queensland",
    page: "Queensland's page",
    href: "https://www.business.qld.gov.au/industries/building-property-development/building-construction/laws-codes-standards/delayed-adoption-ncc",
    read: "2026-12-26",
  },
  qldAct: {
    publisher: "Queensland Legislation",
    title: "Building Act 1975, section 37",
    page: "Queensland's Building Act",
    href: "https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-1975-011#sec.37",
    read: "2026-12-26",
  },
  saPage: {
    publisher: "PlanSA",
    title: "Building Code",
    page: "South Australia's page",
    href: saPage,
    read: "2026-12-26",
    copy: archived("20260302164420", saPage),
  },
  waAlert: {
    publisher: "WA Building and Energy",
    title: "Implementation of BCA 2025 in Western Australia",
    page: "WA's page",
    href: "https://newsletters.lgirs.wa.gov.au/t/r-e-tuxilid-l-b/",
    read: "2026-12-26",
  },
  waPools: {
    publisher: "WA Building and Energy",
    title: "Industry Bulletin 175: private swimming pools",
    page: "WA's bulletin on pools",
    href: "https://www.wa.gov.au/system/files/2026-05/ib175_bca_2025_state_additions_and_variations_private_swimming_pools.pdf",
    read: "2026-12-26",
  },
  waChanges: {
    publisher: "WA Building and Energy",
    title: "Industry Bulletin 176: modifications to BCA 2025",
    page: "WA's bulletin on changes",
    href: "https://www.wa.gov.au/system/files/2026-05/ib176_modifications_to_bca_2025_bar_no2_2026.pdf",
    read: "2026-12-26",
  },
  tasAct: {
    publisher: "Tasmanian Legislation",
    title: "Building Act 2016, section 11",
    page: "Tasmania's Building Act",
    href: "https://www.legislation.tas.gov.au/view/whole/html/inforce/current/act-2016-025#GS11@EN",
    read: "2026-12-26",
  },
  actPage: {
    publisher: "ACT Government",
    title: "National Construction Code (NCC)",
    page: "the ACT's page",
    href: actPage,
    read: "2026-12-26",
    copy: archived("20261218162932", actPage),
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof sources;

export const unread = {
  tasPage: {
    publisher: "Building Standards Tasmania",
    title: "National Construction Code (NCC) 2025",
    page: "Tasmania's own page",
    href: "https://buildingstandards.tas.gov.au/topics/technical-regulation/building-standards/national-construction-code-ncc-2025/national-construction-code-ncc-2026",
    tried: "2026-12-26",
  },
  ntPage: {
    publisher: "Northern Territory Government",
    title: "National construction code",
    page: "the Northern Territory's own page",
    href: "https://nt.gov.au/property/building/code/national-construction-code",
    tried: "2026-12-26",
  },
} satisfies Record<string, Unread>;

export type UnreadId = keyof typeof unread;

const depends = "Depends: ask your building surveyor or certifier";
const before2025 = "An edition before NCC 2025";
const either = "Either NCC 2022 or NCC 2025";

// ---------- what the pages we read do not say ----------
const saGap = "We have not found a rule for a job that runs across the change.";
const nswStep = "The pages we read give the date. They do not say which step fixes the edition for this change. For the July 2025 amendment it was the day the application was lodged.";
const qldGap = "Section 37 of the Building Act is a general rule for when building rules change. Neither it nor Queensland's page says how it applies to the move to NCC 2025.";
const tasTwoDates = "Tasmania has two adoption dates for NCC 2025: 1 May 2026, for five weeks, and 1 May 2027. The Act does not say which one counts.";

// ---------- New South Wales ----------
const nswLodged = (certificate: string, which: string, answer: string): Question => ({
  ask: `When was, or will, the ${certificate} application be lodged?`,
  options: [
    {
      before: "2025-07-29",
      next: {
        kind: "depends",
        answer: depends,
        rule: "The NSW page covers applications lodged on or after 29 July 2025.",
        status: "not confirmed",
        gap: "The NSW page does not say which edition applies to an application lodged before 29 July 2025.",
        sources: ["nswPage"],
      },
    },
    {
      from: "2025-07-29",
      before: "2027-05-01",
      next: {
        kind: "edition",
        answer,
        rule: `NSW assesses ${which} lodged on or after 29 July 2025 against NCC 2022 Amendment 2. It adopts NCC 2025 on 1 May 2027.`,
        status: "not confirmed",
        gap: "The NSW page does not say what happens to an application lodged before 1 May 2027 and still undecided on that day.",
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
        gap: nswStep,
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
    gap: nswStep,
    sources: ["nswPage"],
  },
  first: {
    ask: "What is the application for?",
    options: [
      { label: "A complying development certificate", next: nswLodged("complying development certificate", "complying development certificate applications", "NCC 2022 Amendment 2") },
      { label: "A construction certificate", next: nswLodged("construction certificate", "most construction certificate applications", "NCC 2022 Amendment 2, for most applications") },
      {
        label: "One of several construction certificates for a multi-storey building",
        next: {
          kind: "depends",
          answer: depends,
          rule: "Since 3 February 2023, NSW has worked out the edition in its own way for a multi-storey building with several construction certificate applications.",
          status: "not confirmed",
          gap: "The NSW page says these buildings have a different rule. We have not read the rule itself.",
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
          gap: "We read this in an NSW announcement, not in the variation itself.",
          sources: ["nswRelease"],
        },
      },
    ],
  },
};

// ---------- Victoria ----------
const vicPlumbing = "Lead-free plumbing products are required on every project where the plumbing installation starts on or after 1 May 2026, whatever the date of the permit or contract.";
const vic: StateRow = {
  code: "VIC",
  name: "Victoria",
  edition: "NCC 2025",
  startDate: "2026-05-01",
  start: { words: "1 May 2026", status: "not confirmed", sources: ["vicPage", "abcb"] },
  rule: {
    words: "NCC 2025 applies to projects where design work had not started before the change. A project already in design or construction can keep using the standards in place when work on it started.",
    status: "not confirmed",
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
          notes: [vicPlumbing],
          status: "not confirmed",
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
          sources: ["vicPage"],
        },
      },
      {
        label: "It is hard to say",
        next: {
          kind: "depends",
          answer: depends,
          rule: "Victoria's rule turns on whether design work had started. The building surveyor appointed for the project issues the building permit.",
          notes: [vicPlumbing],
          status: "not confirmed",
          gap: "Victoria's page does not say how much design work counts as a start.",
          sources: ["vicPage"],
        },
      },
    ],
  },
};

// ---------- Queensland ----------
const qldRegulation = "A regulation can switch off section 37 of the Building Act for a particular change.";
const qld: StateRow = {
  code: "QLD",
  name: "Queensland",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027", status: "confirmed", sources: ["qldPage"] },
  rule: {
    words: "When building rules change, the Building Act lets the earlier rules be used where work had lawfully started, the approval had been given or the application had been made before the change, and in some cases where the design was well advanced.",
    status: "not confirmed",
    gap: qldGap,
    sources: ["qldAct", "qldPage"],
  },
  first: {
    ask: "Where will the building approval be on 1 May 2027?",
    options: [
      {
        label: "Already given",
        next: {
          kind: "edition",
          answer: "The edition it was approved under can still be used",
          rule: "When building rules change, the Act lets the rules in force before the change be used for work whose approval was already given, even if the work has not started.",
          notes: ["The Act does not name the edition an older approval used.", qldRegulation],
          status: "not confirmed",
          gap: qldGap,
          sources: ["qldAct", "qldPage"],
        },
      },
      {
        label: "Applied for, not decided",
        next: {
          kind: "edition",
          answer: "NCC 2022 can still be used",
          rule: "NCC 2022 applies in Queensland until 1 May 2027. When building rules change, the Act lets an application made before the change be approved under the rules in force just before it.",
          notes: [qldRegulation],
          status: "not confirmed",
          gap: qldGap,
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
                rule: "Queensland starts NCC 2025 on 1 May 2027.",
                status: "confirmed",
                about: "The date",
                sources: ["qldPage"],
              },
            },
            {
              label: "Yes, in part or in full",
              next: {
                kind: "depends",
                answer: depends,
                rule: "When building rules change, the earlier rules can be used only if planning for the work started before the change and the building certifier states three things in writing: the design was finished or substantially progressed before the change, it would have to change to meet the new rules, and the changes needed are not minor.",
                notes: [qldRegulation],
                status: "not confirmed",
                gap: qldGap,
                sources: ["qldAct", "qldPage"],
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
        rule: `NCC 2025 starts for ${work} work on ${day}.`,
        status: "not confirmed",
        gap: saGap,
        sources: ["saPage", "abcb"],
      },
    },
    {
      label: `All of it on or after ${day}`,
      next: { kind: "edition", answer: "NCC 2025", rule: from, status: "not confirmed", sources: ["abcb"] },
    },
  ],
});
const sa: StateRow = {
  code: "SA",
  name: "South Australia",
  edition: "NCC 2025",
  startDate: "2027-05-01",
  start: { words: "1 May 2027 for building work, 1 May 2026 for plumbing work", status: "not confirmed", sources: ["abcb"] },
  rule: {
    words: "Building work and plumbing work have different start dates.",
    status: "not confirmed",
    gap: saGap,
    sources: ["saPage", "abcb"],
  },
  first: {
    ask: "Is it building work or plumbing work?",
    options: [
      {
        label: "Building work",
        next: saSpan("building", "1 May 2027", "The building volumes of NCC 2025 start in South Australia on 1 May 2027.", {
          kind: "edition",
          answer: before2025,
          rule: "The building volumes of NCC 2025 do not start in South Australia until 1 May 2027.",
          notes: ["The main parts of NCC 2022 started there on 1 May 2023. Others started later, such as those for work on existing homes."],
          status: "not confirmed",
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
                rule: "NCC 2025 has been mandatory for new private swimming pools and their safety barriers since 1 May 2026.",
                status: "not confirmed",
                gap: "WA's bulletin does not say how a job already under way on that day is treated.",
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
  start: { words: "1 May 2027 (it was also in force from 1 May to 4 June 2026)", status: "not confirmed", sources: ["abcb"], unread: ["tasPage"] },
  rule: {
    words: "Under the Building Act, a new edition does not apply where the certificate of likely compliance was issued before the state adopted it, or where the building surveyor or permit authority certifies in writing that the design had made substantial progress by then.",
    status: "not confirmed",
    gap: tasTwoDates,
    sources: ["tasAct", "abcb"],
    unread: ["tasPage"],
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
          sources: ["abcb"],
          unread: ["tasPage"],
        },
      },
      {
        from: "2026-06-05",
        before: "2027-05-01",
        next: {
          kind: "depends",
          answer: depends,
          rule: "The code board's table calls 5 June 2026 to 1 May 2027 a transition period in Tasmania.",
          status: "not confirmed",
          gap: "The code board's table does not say which editions can be used in that transition period.",
          sources: ["abcb"],
          unread: ["tasPage"],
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
                rule: "Tasmania adopts NCC 2025 on 1 May 2027. The Act's exceptions are for work that was certified, or well into design, before the state adopted the edition.",
                notes: ["NCC 2025 was also adopted from 1 May to 4 June 2026. The design had not started by either date."],
                status: "not confirmed",
                sources: ["abcb", "tasAct"],
                unread: ["tasPage"],
              },
            },
            {
              label: "Yes, in part or in full",
              next: {
                kind: "depends",
                answer: depends,
                rule: "The new edition does not apply if the building surveyor or permit authority certifies in writing that the design had made substantial progress before the state adopted it. The new edition can be used anyway.",
                status: "not confirmed",
                gap: tasTwoDates,
                sources: ["tasAct", "abcb"],
                unread: ["tasPage"],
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
  start: { words: "1 May 2026, mandatory from 1 May 2027", status: "not confirmed", sources: ["actPage", "abcb"] },
  rule: {
    words: "A project with building approval between those dates can use either edition. So can one whose development or works approval application was lodged before 1 November 2026, until the development application expires.",
    status: "not confirmed",
    sources: ["actPage"],
  },
  first: {
    ask: "When was, or will, building approval be given?",
    options: [
      {
        before: "2026-05-01",
        next: {
          kind: "edition",
          answer: before2025,
          rule: "NCC 2025 started in the ACT on 1 May 2026.",
          status: "not confirmed",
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
          sources: ["actPage"],
        },
      },
      {
        from: "2027-05-01",
        next: {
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
                sources: ["actPage"],
              },
            },
            {
              label: "No, or none is needed",
              next: {
                kind: "edition",
                answer: "NCC 2025",
                rule: "NCC 2025, with the ACT's 2025 appendix, is mandatory from 1 May 2027.",
                status: "not confirmed",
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
const nt: StateRow = {
  code: "NT",
  name: "Northern Territory",
  edition: "NCC 2025",
  startDate: null,
  start: { words: "Not adopted", status: "not confirmed", sources: ["abcb"], unread: ["ntPage"] },
  rule: {
    words: "The code board lists NCC 2025 as not adopted in the Northern Territory, with no start date.",
    status: "not confirmed",
    sources: ["abcb"],
    unread: ["ntPage"],
  },
  first: {
    kind: "edition",
    answer: before2025,
    rule: "The code board lists NCC 2025 as not adopted in the Northern Territory, with no start date.",
    notes: ["Ask your building certifier which edition is in use."],
    status: "not confirmed",
    sources: ["abcb"],
    unread: ["ntPage"],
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
export const unreadOf = (id: UnreadId): Unread => unread[id];

/** "read 26 December 2026", and from which copy when the page itself did not open. */
export const readWords = ({ read: day, copy }: Source) =>
  `read ${dayWords(day)}${copy ? `, from an archive copy saved ${dayWords(copy.saved)}` : ""}`;

const firstStart = "2026-05-01"; // the first day NCC 2025 was in force anywhere

/** Why something is not confirmed: what the pages do not say, then how each page was read, from its own dates. */
export const reasonOf = (claim: Claim) => reasonsOf(claim).join(" ");
export function reasonsOf({ status, gap, sources: ids, unread: missing = [] }: Claim): string[] {
  if (status === "confirmed") return [];
  const says = [gap];
  for (const { page, read, updated, copy } of ids.map(sourceOf)) {
    if (!copy) continue;
    const early = (day: string) => (day < firstStart ? ", before NCC 2025 started" : "");
    says.push(`We could not open ${page} on ${dayWords(read)}, and read a copy saved on ${dayWords(copy.saved)}${early(copy.saved)}.`);
    if (updated && early(updated)) says.push(`That page was last updated on ${dayWords(updated)}${early(updated)}.`);
  }
  for (const { page, tried } of missing.map(unreadOf)) says.push(`We could not open ${page} on ${dayWords(tried)}, and found no copy.`);
  return says.filter((reason) => reason !== undefined);
}

/** How sure, in words: "Not confirmed", or "The date: confirmed" when only that much is. */
export const statusOf = ({ status, about }: Claim) => (about ? `${about}: ${statusWords[status].toLowerCase()}` : statusWords[status]);

/** The one line to copy into a report: the answer, what was picked, its notes, how sure it is and where it is written. */
export function reportLine(row: StateRow, picks: number[]) {
  const { asked, outcome } = walk(row, picks);
  if (!outcome) return "";
  const given = asked.map(({ question, pick }) => `${question.ask} ${optionLabel(question.options[pick!])}.`);
  return [
    `NCC edition, ${row.name}: ${outcome.answer}.`,
    ...given,
    ...(outcome.notes ?? []),
    ...(outcome.status === "confirmed" && !outcome.about ? [] : [`${statusOf(outcome)}.`, reasonOf(outcome)].filter(Boolean)),
    `Source: ${outcome.sources.map(sourceOf).map((s) => `${s.publisher}, ${s.title}, ${s.href} (${readWords(s)})`).join("; ")}.`,
    "General information, not advice.",
  ].join(" ");
}
