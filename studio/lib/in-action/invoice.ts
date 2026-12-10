// Scene "The invoice is ready when it is due": its words and its made-up data. Every name, code,
// number, amount and date here is made up (Fernhill & Co, its client Harrowmead Bakery). The steps: a
// sheet of clients with one row due, the invoice number worked out part by part, the invoice made as a
// PDF with a Draft row in the register and a draft email, a person's Send, then the register and the
// sheet updated.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "The invoice is ready when it is due.";

export const firm = "Fernhill & Co";
export const prefix = "FHC";
export const today = "9 Dec 2026";

/** The sheet of clients: a code, how often, an amount, the next date. One row is due today. */
export const sheetRows = [
  { code: "HRW", often: "Monthly", amount: "350.00", next: "15 Dec 2026" },
  { code: "HMB", often: "Monthly", amount: "480.00", next: "9 Dec 2026" },
  { code: "PNT", often: "Fortnightly", amount: "220.00", next: "16 Dec 2026" },
  { code: "QSL", often: "Monthly", amount: "920.00", next: "2 Jan 2027" },
];
export const due = 1;
export const nextDate = "9 Jan 2027";
export const client = { code: "HMB", name: "Harrowmead Bakery" };

/** The register of invoices: what is already there. The new invoice takes the next number. */
export const registerRows = [
  { number: "FHC-QSL-2026-11-005", status: "Sent" },
  { number: "FHC-HRW-2026-11-006", status: "Sent" },
];
/** The invoice number, part by part, and where each part comes from. */
export const parts = [
  { text: "FHC", from: "the firm's prefix" },
  { text: "HMB", from: "the client's code, from the row" },
  { text: "2026", from: "the year, from the date" },
  { text: "12", from: "the month, from the date" },
  { text: "007", from: "the next number in the register" },
];
export const invoiceNumber = parts.map((p) => p.text).join("-");
export const pdfName = `${invoiceNumber}.pdf`;
export const invoiceLine = { item: "Services, December 2026", amount: "480.00" };
export const draftEmail = {
  to: `Accounts, ${client.name}`,
  subject: `Invoice ${invoiceNumber}`,
  body: ["Hi,", "Please find attached our invoice for December.", `Thanks, ${firm}`],
};

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: a sheet of clients",
    text: `A sheet of clients, one row each: a code, how often they are invoiced, an amount and the next date. On ${today} the row for HMB is due, and it glows.`,
    say: ["A sheet of ", "clients", ", one row due today."],
    detail: `Each row: a code, how often, an amount and the next date. HMB is due on ${today}.`,
  },
  {
    id: "number",
    name: "Number: worked out part by part",
    text: `The invoice number is worked out part by part: FHC for the firm, HMB from the row, 2026 and 12 from the date, and 007, the next number in the register. Together: ${invoiceNumber}.`,
    say: ["Every part of the ", "number", " has a source."],
    detail: "The client's code from the row. The year and month from the date. The next number from the register.",
  },
  {
    id: "made",
    name: "Made: a PDF, a Draft row, a draft email",
    text: `The template fills with the row's values and becomes a page: the invoice as a PDF, ${pdfName}. A row joins the register, marked Draft. An email is drafted with the PDF attached. It has not been sent.`,
    say: ["The invoice is ", "drafted", ", not sent."],
    detail: "The template fills and becomes a PDF. A Draft row in the register. An email drafted with the PDF attached.",
  },
  {
    id: "send",
    name: "Your step: send it",
    text: "The draft email waits. A person reads it and presses Send. Nothing leaves before that.",
    say: ["It goes when ", "you", " send it."],
    detail: "The draft waits for your press. Nothing leaves until you press Send.",
  },
  {
    id: "out",
    name: "Out: sent, and the next date set",
    text: `The email goes. The register's row turns from Draft to Sent. The sheet's row shows its next date, ${nextDate}.`,
    say: ["Sent, logged, and the next date ", "set", "."],
    detail: `The register's row turns from Draft to Sent. The sheet's row moves on to ${nextDate}.`,
  },
];

export const press = {
  at: 4,
  label: "Send",
  done: "Sent",
  aria: `Send the email with invoice ${invoiceNumber} to ${client.name}.`,
  ariaDone: `Invoice ${invoiceNumber} sent.`,
  held: "Press Send to send the invoice.",
  said: `${invoiceNumber} sent. Next shows the register and the sheet.`,
};

export const invoiceScene: SceneInfo = {
  id: "invoice",
  field: "office",
  line: sceneLine,
  tag: "Invoicing, sample data",
  tool: "Shown: a workflow that drafts each invoice from a sheet of clients, on made-up data.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/invoice-still-wide.webp",
    tall: "/in-action/invoice-still-tall.webp",
    alt: "The scene's last step: the register with the invoice marked Sent, the sheet's row at its next date, and the invoice as a page.",
  },
};
