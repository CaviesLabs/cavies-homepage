// Scene "Customers get an answer at midnight": its words and its made-up conversation. Reai is the
// studio's own assistant for property agents, in a trial. Every name, address, price and message here
// is made up (the agent Ines Halloran, the customer Daniel, the listing at 18 Kelvin Rise). What the scene
// says of how Reai works is only this: it waits for a burst of messages to end before it answers; it
// answers from the agent's own listings; prices come only from the listing's own record; questions about
// commission, discounts, negotiation and legal matters always go to the agent.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "Customers get an answer at midnight.";

export const agent = "Ines Halloran";
export const customer = "Daniel";
export const clock = "11:47 pm";

export const listing = {
  title: "18 Kelvin Rise #07-12",
  kind: "3-bedroom condominium, Singapore",
  lines: [
    { label: "Status", value: "Available" },
    { label: "Asking price", value: "S$1,280,000" },
    { label: "Rooms", value: "3 bedrooms, 2 bathrooms" },
    { label: "Floor area", value: "1,076 sq ft" },
    { label: "Viewings", value: "Weekday evenings and Saturdays" },
    { label: "Agent", value: agent },
  ],
};
/** The customer's burst: a greeting, a question about the listing, one more detail. */
export const burst = ["Hi", "Is the 3-bedroom at 18 Kelvin Rise still available? What's the asking price?", "Also, can I view it this weekend?"];
/** The reply, in parts; a part with `fact` is tied by a thread to that line of the listing. The price is
 * the listing's own line, word for word. */
export const reply: { t: string; fact?: number }[] = [
  { t: "Hi Daniel, yes, it is " },
  { t: "still available", fact: 0 },
  { t: ". The asking price is " },
  { t: listing.lines[1].value, fact: 1 },
  { t: ". Viewings are on " },
  { t: "weekday evenings and Saturdays", fact: 4 },
  { t: ". Shall I ask Ines to confirm a time on Saturday?" },
];
export const replyText = reply.map((r) => r.t).join("");
export const checkWords = "Checked against the listing";
export const ask = "And what commission would you take if I sell my own flat through you?";
export const handedWords = `Handed to ${agent}`;
export const handoverWhy = "Commission, discounts, negotiation and legal questions go to the agent.";
export const suggested = "Thanks, Daniel. I'd like to go through commission with you myself. Can I call you tomorrow at 10 am?";
export const record = [
  { tone: "amber", text: `Answered from the listing ${listing.title}: status, asking price, viewings` },
  { tone: "lime", text: "Checked against the listing before it was sent" },
  { tone: "wine", text: `Handed to ${agent}: a question about commission` },
  { tone: "lime", text: `Reply sent by ${agent}` },
] as const;

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: a message near midnight",
    text: `${clock}. A customer, ${customer}, writes to the agent: Hi. More is on the way.`,
    say: ["A customer writes near ", "midnight", "."],
    detail: `${clock}. A greeting first. The question follows.`,
  },
  {
    id: "wait",
    name: "Wait: for the burst to end",
    text: "Two more messages follow: a question about the listing at 18 Kelvin Rise and its asking price, then a viewing this weekend. A small ring fills while the assistant waits, and starts again at each new message. When no more come, it answers all three together.",
    say: ["It ", "waits", " for the burst to end."],
    detail: "Each new message starts the wait again. It answers once the messages stop, not at the first one.",
  },
  {
    id: "answer",
    name: "Answer: from the agent's own listing",
    text: `The reply forms with the agent's own listing behind it. Each fact in it is tied to its line in the listing: available, the asking price of ${listing.lines[1].value}, word for word, and the viewing times. Before it goes, a lamp shows the draft was checked against the listing.`,
    say: ["Every fact comes from the ", "listing", "."],
    detail: "The price is the listing's own line, word for word. The draft is checked against it before it goes.",
  },
  {
    id: "handover",
    name: "Your step: take the handover",
    text: `${customer} asks what commission the agent would take. The assistant does not answer this. It hands the question to the agent, ${agent}, with a suggested reply. The visitor is the agent and takes the handover. Until they do, nothing is sent to the customer.`,
    say: ["Commission is ", "yours", " to answer."],
    detail: "Commission, discounts, negotiation and legal questions go to the agent. Nothing is sent until you press.",
  },
  {
    id: "out",
    name: "Out: the conversation and its record",
    text: "The agent's reply goes. The conversation at rest, and beside it the record: what was answered from which listing, and what was handed over.",
    say: ["One conversation, and a ", "record", " of it."],
    detail: "What was answered from which listing, and what was handed to the agent.",
  },
];

export const press = {
  at: 4,
  label: "Take the handover",
  done: "Taken",
  aria: `Take the handover as ${agent} and send your reply to ${customer}: ${suggested}`,
  ariaDone: "Handover taken. Your reply is sent.",
  held: "Take the handover to answer the customer.",
  said: `Handover taken. ${agent}'s reply is sent.`,
};

export const reaiScene: SceneInfo = {
  id: "reai",
  field: "assistants",
  line: sceneLine,
  tag: "Reai, in a trial, sample conversation",
  tool: "Shown: Reai, the studio's own assistant for property agents, in a trial.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/reai-still-wide.webp",
    tall: "/in-action/reai-still-tall.webp",
    alt: "The scene's last step: the conversation at rest on a phone-shaped pane, and beside it the record of what was answered from the listing and what was handed to the agent.",
  },
};
