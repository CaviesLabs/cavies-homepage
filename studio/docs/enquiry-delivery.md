# Project enquiry delivery

The enquiry endpoint `/api/enquiry` is Worker code (`worker/`) on the production Worker `cavies-studio`. It sends each enquiry through Cloudflare Email Sending: the `send_email` binding `EMAIL`, from `contact@cavies.studio` to `tin@cavies.studio`, with Reply-To set to the visitor's address. Visitors cannot choose a recipient or a sender. No automatic reply goes to the visitor. `cloudflare-workers.md` ("Email Sending" and "Worker secrets") has the binding, the sending domain, the secrets and the rollback.

The direct form is off in the build until `ENQUIRY_FORM_ENABLED=true`, which the production deploy refuses without `ENQUIRY_DELIVERY_VERIFIED=yes`. Without it, the contact page shows the email-draft composer, and direct email and Telegram work without JavaScript.

## Settings

Worker secrets, set with `wrangler secret put NAME` and never committed:

| Secret                     | Purpose                                                       |
| -------------------------- | ------------------------------------------------------------- |
| `ENQUIRY_DELIVERY_ENABLED` | Exactly `true` enables delivery.                              |
| `TURNSTILE_SECRET_KEY`     | Server-only Turnstile verification secret.                    |
| `RATE_LIMIT_SALT`          | Random secret of at least 32 characters for HMAC identifiers. |

Delivery itself needs no secret: it is the `EMAIL` binding. The public Turnstile widget key is set at build time (`scripts/build-cf.mjs`).

## Abuse controls and delivery behaviour

- JSON POST requests from `https://cavies.studio` only. A test deploy with the form on also allows exactly the test Worker's workers.dev address, through `ENQUIRY_EXTRA_ORIGIN`.
- Local origins (`localhost`, `127.0.0.1`, `[::1]`, through `ENQUIRY_LOCAL_ORIGIN`) are allowed only when `ENQUIRY_ENV` is `development`, which is set only in a local run of the Worker (`.dev.vars`). Any other value, or none, is production.
- In production, Turnstile's official test secrets (`1x000…`, `2x000…`, `3x000…`) are refused: delivery counts as not configured and the endpoint answers 503.
- Request bodies are limited to 8 KiB and a short deadline. Shared field validation, strict Reply-To mailbox syntax, a honeypot and field-length limits come before any outside call.
- Turnstile must return success, the correct hostname and the action `enquiry`.
- The rate-limit ledger, a SQLite Durable Object, allows **100 enquiries per rolling 24 hours in all** and **5 per client per rolling hour**. The client address is `CF-Connecting-IP`. Missing settings or a storage failure fail closed.
- The ledger stores HMAC identifiers and timestamps only. No brief, email or raw IP is stored. Enquiry text is not kept in a site database or in logs.
- A send counts as delivered only when the binding returns a message id. A timeout never shows success. Failed and uncertain sends keep their reservation and are not retried, so a later manual retry can produce a duplicate. Only the error code is logged.
- Scope choices carried from the home page (`/contact?help=…&stage=…&timing=…`) only preselect the service and prefill the first line of the brief in the browser. The request fields, validation and limits are the same. The form lists Business systems, Websites and apps, Playable ads and Not sure yet (11 Dec 2026). The Worker still accepts the three names it listed before (Business website & support, Product UI & frontend, Security audit) and delivers each under its own name, so a page left open across a deploy loses no enquiry; they are never shown (`retiredEnquiryServices` in `lib/enquiry.ts`). A link from a page about one of the free tools adds `tool=<key>` (`/contact?help=systems&tool=register`): the form looks the key up in the fixed list in `lib/tool-enquiry.ts` and starts the brief with that list's line, such as "I was looking at the drawing register tool.", which the visitor sees and can change or delete. A key that is not in the list adds nothing, no text from the address is ever put into the form or the page, and nothing is tracked or stored. After a confirmed send, the page prints a ticket from the visitor's own form values; nothing is fetched or stored for it.

## Verification and release

The verify gate runs `npm run test:enquiry` (validation, injection, deadlines, origin and Turnstile failures, provider failures, concurrent reservations) and `npm run test:workerd` (the real delivery code and ledger inside workerd, against a local stub). Tests use Turnstile's official dummy keys and a stub sender, so no real message is sent.

Before turning the form on in production, send one clearly labelled real enquiry and confirm it in the `tin@cavies.studio` inbox, with Reply-To set to the submitted address. A send acknowledgement confirms acceptance, not inbox placement. Check that no client bundle contains a secret.

To stop sending at once, set `ENQUIRY_DELIVERY_ENABLED` to anything but `true` on the Worker: the endpoint answers 503 and the email fallback stays. Removing the `EMAIL` binding stops sending the same way, because delivery then counts as not configured. Keep the ledger through redeploys, and never reset it during an abuse incident.

## History

The form first ran on Vercel, sending through the Gmail API with an OAuth grant on the mailbox, a private Vercel Blob as the rate ledger and a Vercel firewall rule. It moved to Cloudflare Workers on 14 November 2026 (secrets in the Worker, the ledger in a Durable Object) and to Cloudflare Email Sending on 25 November 2026. The Google secrets were deleted and the grant revoked that day, and the Vercel project is retired. `cloudflare-workers.md` keeps the details of both moves, and git history keeps the old setup steps.
