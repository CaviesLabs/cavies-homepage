// Builds, checks and deploys the Worker.
//   node scripts/deploy-cf.mjs test        workers.dev test deploy (wrangler.jsonc):
//                                          noindex build, the one test origin allowed. After the deploy it
//                                          crawls the test Worker (tests/site-smoke.test.mjs: the sitemap,
//                                          every page in it, headers, 404s); a failed crawl fails the deploy.
//   node scripts/deploy-cf.mjs production  zone route (wrangler.production.jsonc):
//                                          indexable build, no test origin.
// Production refuses a noindex build, and refuses the direct form unless
// ENQUIRY_DELIVERY_VERIFIED=yes says a real enquiry was delivered and seen.
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const mode = process.argv[2];
if (!["test", "production"].includes(mode)) {
  console.error("Usage: deploy-cf.mjs test|production");
  process.exit(2);
}
const env = { ...process.env };
if (mode === "test") {
  env.SITE_NOINDEX = "1";
} else {
  if (env.SITE_NOINDEX) {
    console.error(
      "Refusing: SITE_NOINDEX is set; a production build must be indexable.",
    );
    process.exit(1);
  }
  if (
    env.ENQUIRY_FORM_ENABLED === "true" &&
    env.ENQUIRY_DELIVERY_VERIFIED !== "yes"
  ) {
    console.error(
      "Refusing: ENQUIRY_FORM_ENABLED=true needs ENQUIRY_DELIVERY_VERIFIED=yes, set only after one real enquiry was delivered to the inbox.",
    );
    process.exit(1);
  }
}
const run = (args) => {
  const result = spawnSync(process.execPath, args, { stdio: "inherit", env });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
run(["scripts/build-cf.mjs"]);

const home = await readFile("out/index.html", "utf8");
const noindex = /<meta name="robots" content="[^"]*noindex/.test(home);
if (mode === "production" && noindex) {
  console.error("Refusing: out/index.html is a noindex build.");
  process.exit(1);
}
if (mode === "test" && !noindex) {
  console.error("Refusing: a test deploy must be a noindex build.");
  process.exit(1);
}
// The test origin is passed only for a deploy that has the form on (the delivery gate);
// every other deploy leaves it unset, so the Worker accepts https://cavies.studio only.
const withTestOrigin = mode === "test" && env.ENQUIRY_FORM_ENABLED === "true";
run(
  mode === "test"
    ? [
        "node_modules/wrangler/bin/wrangler.js",
        "deploy",
        ...(withTestOrigin
          ? [
              "--var",
              "ENQUIRY_EXTRA_ORIGIN:https://cavies-studio-test.dev-226.workers.dev",
            ]
          : []),
      ]
    : [
        "node_modules/wrangler/bin/wrangler.js",
        "deploy",
        "-c",
        "wrangler.production.jsonc",
      ],
);

if (mode === "test") {
  // The sitemap crawl against the Worker just deployed. A new version answers within seconds, so wait
  // for the address to answer before the crawl starts. Nothing here touches production.
  const testUrl =
    process.env.SITE_TEST_URL ?? "https://cavies-studio-test.dev-226.workers.dev";
  let up = false;
  for (let attempt = 0; attempt < 15 && !up; attempt += 1) {
    try {
      up = (await fetch(new URL("/sitemap.xml", testUrl))).ok;
    } catch {
      up = false;
    }
    if (!up) await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  if (!up) {
    console.error(`The test Worker at ${testUrl} did not answer /sitemap.xml in 30 seconds.`);
    process.exit(1);
  }
  console.log(`Crawling ${testUrl} (tests/site-smoke.test.mjs)`);
  const crawl = spawnSync(
    process.execPath,
    ["--test", "tests/site-smoke.test.mjs"],
    { stdio: "inherit", env: { ...env, SITE_TEST_URL: testUrl, SITE_TEST_NOINDEX: "1" } },
  );
  if (crawl.status !== 0) {
    console.error("The crawl of the test Worker failed: nothing should go to main or production.");
    process.exit(crawl.status ?? 1);
  }
}
