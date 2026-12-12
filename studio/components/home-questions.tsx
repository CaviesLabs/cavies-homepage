// The home page's "Good questions." block: the same markup and styles as the FAQ on the business websites
// page (.faq-section in app/globals.css), with six fixed questions. All six start closed.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const questions = [
  {
    question: "How much will it cost?",
    answer:
      "It depends on what you need built. Business systems, websites and apps are monthly, with a tailored quote. A playable ad is a fixed price, quoted in a day. The first reply is free, and the scope and fee are agreed before kickoff.",
  },
  {
    question: "How long will it take?",
    answer:
      "It depends on the scope. Send what you have, and the first reply says what we reckon should be built first, and why. The timing is agreed with the scope, before kickoff.",
  },
  {
    question: "I’m not technical. Is that a problem?",
    answer:
      "No worries. Tell us how your business runs today, in your own words. We build the system around that, and you make the calls.",
  },
  {
    question: "What if I only have a rough idea?",
    answer:
      "Too easy. A rough idea is enough to start. Send what you have. A person reads it and replies in writing with what we would build first, and why. Rather have a chat? Ask for a call or a quick demo. All of it is free.",
  },
  {
    question: "What happens after launch?",
    answer:
      "We keep improving it with you. Updates, fixes and new priorities go into the monthly scope we agree. A playable ad comes with one round of changes.",
  },
  {
    question: "Who owns the code and designs?",
    answer: "You do. You own the code and designs we make for you.",
  },
];

export function HomeQuestions() {
  return (
    <section id="questions" className="faq-section section-shell" aria-labelledby="home-questions-title">
      <div>
        <h2 id="home-questions-title">Good questions.</h2>
        <Link href="/contact" className="text-link">
          Send what you have <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div className="faq-list">
        {questions.map(({ question, answer }) => (
          <details key={question}>
            <summary>
              {question}
              <span className="faq-plus" aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
