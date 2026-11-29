# Website security testing guide

How to re-run the ENG-780 website checks after a change. Test **your own
machine**. Only test a shared staging site with the owner's written OK, and
never production.

## 1. Read-only scans

```sh
pnpm audit
semgrep scan --metrics=off \
  --config p/javascript --config p/typescript --config p/secrets \
  --config p/owasp-top-ten --config p/nodejsscan \
  --exclude node_modules --exclude vendor --exclude .svelte-kit --exclude build .
```

Named rule sets are used because `--config auto` requires sending usage data.

Known false positives (reviewed November 2026):

| Rule                             | Where                                         | Why it's fine                              |
| -------------------------------- | --------------------------------------------- | ------------------------------------------ |
| `express_open_redirect`          | `hooks.server.ts`                             | Redirects to fixed same-site paths         |
| `node_password`                  | `lib/server/pass.ts`, `lib/ui/sandSound.ts`   | HMAC of the gate password; a variable name |
| `node_secret`                    | `checkout/paymentReturn.test.ts`              | Fake value in a test                       |
| `node_insecure_random_generator` | realtime reconnect, animations, QR art        | `Math.random()` not used for security      |
| `regex_dos`                      | `cashbackCelebration.ts`, `liveChatConfig.ts` | Simple anchored patterns                   |
| `node_timing_attack`             | `stays/messageChips.ts`                       | Compares on-screen labels, not secrets     |

Also search for unsafe HTML whenever components change:

```sh
grep -rnE "\{@html|innerHTML\s*=|outerHTML|insertAdjacentHTML|document\.write" src
```

Today the only hits are fixed map-pin icons.

## 2. Run a production build locally

Dev mode turns the early-access gate off, so test the built site:

```sh
pnpm build
PORT=4173 ORIGIN=http://localhost:4173 API_BASE_URL=http://localhost:8080 \
SITE_PASSWORD=<throwaway local password> SITE_GATE= node build
```

The built server assumes HTTPS (as in production), so form posts from curl need
`-H "Origin: https://localhost:4173"`. Otherwise SvelteKit answers
`403 Cross-site POST form submissions are forbidden`, which is the CSRF check
working, not a bug.

## 3. Checks

| Area                   | How                                                                                                                                                                 | Expect                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Admin guard            | `GET /admin/…` and encoded variants (`/%61dmin/…`, `/%61%64%6d%69%6e/…`, `…/__data.json`) signed out, as a guest, as a host, as an admin (Clerk `__session` cookie) | 404 for everyone except the admin, who gets 200                                                                                        |
| Early-access gate      | Path tricks, forged `bg_pass` cookie, encoded paths                                                                                                                 | Redirect to `/early-access`                                                                                                            |
| Password limit         | 12 wrong passwords from one address                                                                                                                                 | 400 ×10, then 429                                                                                                                      |
| Security headers       | `curl -D - /`                                                                                                                                                       | `content-security-policy: frame-ancestors 'none'`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy`, HSTS |
| Redirects              | `?next=` with `//evil.com`, `https://evil.com`, `javascript:`, backslashes, tabs/newlines, encoded slashes                                                          | Stays on the site (`safeNextPath`)                                                                                                     |
| Reflected script       | `<script>` in query strings on `/not-found`, `/early-access`                                                                                                        | Not echoed unescaped                                                                                                                   |
| Secrets in the browser | Search `build/client` for `sk_live_`, `sk_test_`, `whsec_`, `rk_live_`, the gate password                                                                           | None                                                                                                                                   |
| Country waitlist       | `cf-ipcountry: FR` → `/waitlist`; no header → allowed                                                                                                               | Only reliable behind Cloudflare (check on staging)                                                                                     |
| Test buttons           | Signed in as someone not in the server's `TEST_SKIP_ACCOUNTS`                                                                                                       | No "Skip ahead" or "Skip ID check"                                                                                                     |

## 4. Signed-in pages

All member data comes from the API, so cross-account protection is tested there
(see the server's `docs/security-testing.md`). On the website, check that:

- the admin guard lets the admin in and keeps everyone else out (above);
- changing an ID in the address bar to another member's trip, conversation or
  checkout shows "not found";
- signing out clears access to `/account`, `/hosting` and `/trips` data.

## 5. Staging-only checks

With the owner's OK: real Clerk sign-in and sign-out, Stripe test-card checkout,
the Persona or Stripe Identity sandbox flow, headers added by Railway or
Cloudflare, and a report-only Content Security Policy before enforcing one.
