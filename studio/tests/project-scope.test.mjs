import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Match Next's extensionless TypeScript import resolution without changing the
// production module or compiling a separate, potentially different test copy.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (
      (specifier === "./contact" || specifier === "./enquiry") &&
      context.parentURL?.endsWith("/lib/project-scope.ts")
    ) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
const { enquiryServices } = await import("../lib/enquiry.ts");
const {
  defaultScope,
  isCompleteScope,
  parseScope,
  scopeContactHref,
  scopeHelpOptions,
  scopeNote,
  scopeSentence,
  scopeService,
  scopeStageOptions,
  scopeTimingOptions,
} = await import("../lib/project-scope.ts");
hooks.deregister();

test("the note under the buttons says how each choice is paid", () => {
  assert.equal(scopeNote("ads"), "Fixed price, quoted in a day.");
  assert.equal(scopeNote("unsure"), "Scope, fee, and delivery capacity agreed before kickoff.");
  assert.equal(scopeNote("systems"), "Scope, monthly fee, and delivery capacity agreed before kickoff.");
  assert.equal(scopeNote("apps"), "Scope, monthly fee, and delivery capacity agreed before kickoff.");
});

test("the first row offers the three cards and Not sure yet, in order", () => {
  assert.deepEqual(
    scopeHelpOptions.map((option) => option.label),
    ["Business systems", "Websites and apps", "Playable ads", "Not sure yet"],
  );
  assert.equal(defaultScope.help, scopeHelpOptions[0].id);
});

test("each help option maps to the enquiry service of the same name", () => {
  for (const option of scopeHelpOptions) {
    assert.ok(enquiryServices.includes(scopeService(option.id)), option.id);
    assert.equal(scopeService(option.id), option.label, option.id);
  }
});

test("every combination composes one short readable sentence", () => {
  for (const help of scopeHelpOptions) {
    for (const stage of scopeStageOptions) {
      for (const timing of scopeTimingOptions) {
        const sentence = scopeSentence({
          help: help.id,
          stage: stage.id,
          timing: timing.id,
        });
        assert.match(sentence, /^We need [^.]+, [^.]+\.$/);
        assert.ok(sentence.length <= 90, sentence);
      }
    }
  }
});

test("contact links carry only the chosen decisions and parse back", () => {
  assert.equal(scopeContactHref({}), "/contact");
  assert.equal(scopeContactHref({ help: "apps" }), "/contact?help=apps");
  const href = scopeContactHref(defaultScope);
  const parsed = parseScope(new URL(href, "https://cavies.studio").search);
  assert.deepEqual(parsed, defaultScope);
  assert.ok(isCompleteScope(parsed));
});

test("unknown or partial query values are ignored safely", () => {
  assert.equal(parseScope(""), null);
  assert.equal(parseScope("?help=%3Cscript%3E&stage=1&timing="), null);
  assert.deepEqual(parseScope("?help=ads&timing=never"), { help: "ads" });
  assert.equal(isCompleteScope({ help: "ads" }), false);
  assert.equal(isCompleteScope(null), false);
});

test("links with an old choice land on the nearest new one", () => {
  // Links made before 11 Dec 2026 name website, product or audit.
  assert.deepEqual(parseScope("?help=website"), { help: "apps" });
  assert.deepEqual(parseScope("?help=product&stage=existing"), {
    help: "apps",
    stage: "existing",
  });
  assert.deepEqual(parseScope("?help=audit&stage=new&timing=soon"), {
    help: "unsure",
    stage: "new",
    timing: "soon",
  });
  assert.equal(scopeService(parseScope("?help=website").help), "Websites and apps");
  assert.equal(scopeService(parseScope("?help=audit").help), "Not sure yet");
});
