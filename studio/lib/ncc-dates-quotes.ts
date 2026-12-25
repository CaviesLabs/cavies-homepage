// What each source of lib/ncc-dates.ts said on the day it was read: the sentence that carries the date or the rule,
// word for word. It is for whoever reads the source again (docs/NCC-REREAD.md) and is never on the page: only
// the build check and the tests import it, so it is not sent to a visitor.
//
// `on` is the day the words were read, and has to be the source's own `read`. A new date with the old words is
// a fault, so a date cannot move on without its page.
import type { SourceId } from "./ncc-dates";

export type Quote = { on: string; words: string };

export const quotes: Record<SourceId, Quote> = {
  abcb: {
    on: "2026-12-26",
    words:
      "ACT 1 May 2026, 12 months. NSW 1 May 2027. NT Not adopted. QLD 1 May 2027. SA BCA: 1 May 2027 PCA: 1 May 2026. TAS 1 May 2027 (Temporarily adopted: 1 May - 4 June 2026), 5 June 2026 - 1 May 2027. VIC 1 May 2026. WA 1 May 2026, 12 months.",
  },
  nswPage: {
    on: "2026-12-26",
    words: "Applications for most Construction Certificates that are lodged on or after 29 July 2025 must be assessed against NCC 2022 Amendment 2.",
  },
  nswRelease: {
    on: "2026-12-26",
    words: "NSW will adopt the new National Construction Code (NCC 2025) on 1 May 2027",
  },
  vicPage: {
    on: "2026-12-26",
    words: "The new NCC updates will only apply to projects that have not commenced design work until after 1 May 2026.",
  },
  qldPage: {
    on: "2026-12-26",
    words: "the Queensland Government has delayed the start of the NCC 2025 until 1 May 2027",
  },
  qldAct: {
    on: "2026-12-26",
    words: "a building development approval for the work may be given if the approval is given under the building assessment provisions in force immediately before the amendment",
  },
  saPage: {
    on: "2026-12-26",
    words: "Further advice on the adoption of NCC 2025 in South Australia will be provided as details are finalised.",
  },
  waAlert: {
    on: "2026-12-26",
    words: "BCA 2025 can be applied from 1 May 2026 but only becomes mandatory for most building permit applications from 1 May 2027.",
  },
  waPools: {
    on: "2026-12-26",
    words: "For new private swimming pools and their safety barriers, the 2025 edition of the Building Code of Australia [...] becomes mandatory from 1 May 2026.",
  },
  waChanges: {
    on: "2026-12-26",
    words: "WA's extended transition to the [...] bushfire construction requirements for Class 9b schools and early childhood centres has an end date of 30 April 2028.",
  },
  tasAct: {
    on: "2026-12-26",
    words: "the certificate of likely compliance issued in respect of the work was issued before the provision of the National Construction Code was adopted by the State",
  },
  actPage: {
    on: "2026-12-26",
    words: "the NCC 2025 will commence on 1 May 2026 but will not be mandatory until May 1 2027.",
  },
};
