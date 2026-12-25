// The one new part of an enquiry link that says which tool the visitor was looking at:
// /contact?help=systems&tool=register. The contact form then starts with the line below, which the visitor
// sees and can change or delete. Nothing else happens with it: no tracking, nothing hidden, nothing stored.
//
// The key is only looked up here. A key that is not in this list adds nothing, and no text from the address
// is ever put into the form or the page. Each key is the tool's own folder at tools.cavies.studio, so a
// tool's page can link with its folder's name; "tools" is the hub.
//
// This file holds no more than the contact form needs, so the form's script does not carry the pages' words.
export const toolEnquiryLines = {
  tools: "I was looking at the free tools for practices.",
  register: "I was looking at the drawing register tool.",
  "review-comments": "I was looking at the drawing review comments tool.",
  "fee-proposal": "I was looking at the fee proposal tool.",
  variations: "I was looking at the variations tool.",
  "markup-schedule": "I was looking at the mark-up to schedule tool.",
  "deliverables-due": "I was looking at the deliverables tool.",
  "site-inspection": "I was looking at the site inspection tool.",
  "hours-to-invoice": "I was looking at the hours to invoice tool.",
  "rfi-log": "I was looking at the RFI log tool.",
  "who-is-on-what": "I was looking at the tool that shows who is on what.",
  "job-to-paid": "I was looking at the Job to paid demo.",
} as const;

export type ToolEnquiryKey = keyof typeof toolEnquiryLines;

/** The contact page with Business systems picked and the tool named. */
export const toolEnquiryHref = (key: ToolEnquiryKey) => `/contact?help=systems&tool=${key}`;

/** The line for the tool a query string names, or "" when it names none we know. */
export function toolEnquiryLine(search: string): string {
  const key = new URLSearchParams(search).get("tool");
  return key !== null && Object.hasOwn(toolEnquiryLines, key)
    ? toolEnquiryLines[key as ToolEnquiryKey]
    : "";
}
