# Security fixes, November 2026 (ENG-780)

Author: Konner Harris. Date: 29 November 2026.

Each fix is its own branch based on `main`, so any one can be merged or
reverted on its own: `konner/web-admin-guard` (W-1),
`konner/web-early-access-limit` (W-2), `konner/web-security-headers` (W-3).
None depends on another. Rolling one back means reverting its merge commit;
none changes data.

These changes come from the website security assessment for ENG-780. The full
report (findings, method, evidence) is shared with the team separately. This
file explains **what changed and why**, and what is still open.

Companion server changes: `BetterGuests/server` PRs #3-#10
(`docs/security-fixes-2026-11.md` there).

## Summary

| ID  | Change                                                  | Files                                                                   |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| W-1 | Admin guard uses the decoded path and the matched route | `src/lib/admin/gate.ts`, `src/hooks.server.ts`                          |
| W-2 | Limit early-access password guesses                     | `src/lib/server/attempts.ts`, `src/routes/early-access/+page.server.ts` |
| W-3 | Security headers on every page response                 | `src/lib/server/securityHeaders.ts`, `src/hooks.server.ts`              |

## W-1: admin guard and encoded paths

**What was wrong.** `hooks.server.ts` decided whether a request was for an
admin page with `isAdminPath(event.url.pathname)`, which looks at the raw,
still-encoded path. The router decodes the path before matching a route. So
`/%61dmin/…` (`%61` is "a") wasn't treated as admin by the guard, but was
served as the admin page, to visitors and to signed-in non-admins. The guard's
`no-store`/`noindex` headers were skipped too. Admin **data** stayed safe,
because the API refuses non-admins; what leaked was the admin screens and
their code.

**What changed.**

- `isAdminPath` decodes the path (`decodeURI`) before comparing. A malformed
  path is compared as is, and the router rejects it anyway.
- New `isAdminRoute(event.route.id)`. The hook sends a request to `guardAdmin`
  if **either** the decoded path or the matched route is under `/admin`, so
  the check no longer depends on how the address is spelled.

**Tests.** `src/lib/admin/gate.test.ts`: encoded (`/%61dmin`, fully encoded),
malformed, route-id and look-alike cases.

**Checked on a production build:** `/admin/…`, `/%61dmin/…` and
`/%61%64%6d%69%6e/…` all return 404 to a non-admin.

## W-2: early-access password guessing

**What was wrong.** The early-access form accepted unlimited attempts with no
delay. In testing, 25 wrong passwords in 14 seconds caused no slowdown.

**What changed.** `createAttemptLimiter` (`src/lib/server/attempts.ts`) counts
attempts per key in a sliding window, holding at most 10,000 keys in memory.
The form action allows **10 tries per visitor every 15 minutes**, keyed by
`getClientAddress()`. Past the limit it returns `429` with the same "wrong
password" message, so the page looks the same and the limit isn't advertised.

**Deployment note.** Behind Railway's proxy, `getClientAddress()` is the
proxy's address unless adapter-node is told which header holds the visitor's
IP. Set **`ADDRESS_HEADER=X-Real-IP`** on the web service, or every visitor
shares one counter and 10 wrong tries from anyone would lock everyone out for
15 minutes.

**Limits of this fix.** Counts are per server process and reset on restart.
That's enough to stop a script against a short password. A long random
early-access password is still the main protection.

**Tests.** `src/lib/server/attempts.test.ts`. Checked on a production build:
attempts 1–10 → `400`, attempts 11–12 → `429`.

## W-3: security headers

**What was wrong.** The production build sent no security headers. Without an
anti-framing header, another site could show Better Guests pages in a hidden
frame and trick people into clicking (clickjacking), for example over booking
or checkout buttons.

**What changed.** `handle` now wraps every response with
`withSecurityHeaders`:

| Header                      | Value                                 | Why                                           |
| --------------------------- | ------------------------------------- | --------------------------------------------- |
| `Content-Security-Policy`   | `frame-ancestors 'none'`              | No other site may frame our pages             |
| `X-Frame-Options`           | `DENY`                                | The same, for older browsers                  |
| `X-Content-Type-Options`    | `nosniff`                             | Browsers don't guess file types               |
| `Referrer-Policy`           | `strict-origin-when-cross-origin`     | Full page addresses don't leak to other sites |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HTTPS only. Not sent in dev.                  |

A header a page already set is kept. Responses with read-only headers (for
example one passed straight through from `fetch`) are copied rather than
erroring.

**Deliberately not added yet.** A full Content Security Policy for scripts.
The site loads Stripe, VGS Collect, Persona, Tawk, Visitors, Google Fonts and
map tiles, and a policy that misses one would break checkout or ID checks. Add
it with SvelteKit's `kit.csp` in report-only mode first, watch the reports on
staging, then enforce it. `Permissions-Policy` is also left out, because
Persona's ID check needs camera access inside its frame.

**Tests.** `src/lib/server/securityHeaders.test.ts`. Checked on a production
build: all five headers present on `/`.

## How this was tested

- `pnpm test`: 586 tests pass.
- `pnpm typecheck`: 0 errors, 0 warnings (1,373 files).
- `prettier --check` and `eslint` on changed files: clean.
- Production build (`pnpm build`, `node build`) with the early-access gate on:
  the original attacks for W-1, W-2 and W-3 were re-run and no longer work,
  and normal pages still load.

## Still open

| Item                                                                                       | Why it isn't fixed here                                                                      |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Country waitlist trusts `cf-ipcountry` from any client; a missing header counts as allowed | Correct fix depends on whether Cloudflare is in front of the site. Check on staging.         |
| Full Content Security Policy                                                               | Needs report-only testing against the third-party scripts (above).                           |
| `minimatch` advisory via `eslint`                                                          | Development-only tool, not shipped to visitors. Upgrade with the next lint toolchain update. |
| Early-access cookie is the same for every tester                                           | Acceptable for a pre-launch gate. Change `SITE_PASSWORD` to revoke everyone.                 |
