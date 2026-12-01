# Refunds requested on guest profiles (product note)

Status: idea, not built.

## The idea

When a guest asks a host for a refund, that request is recorded and shown on
the guest's profile (`src/routes/users/[id]`) in a **Refunds requested**
section. Future hosts can see it before they accept a booking. If a guest
asks for refunds a lot, hosts can spot that. If the refund was reasonable,
hosts can see that too and decide for themselves.

## What the section shows

- A count of refunds requested.
- One row per request: date, stay, amount asked for, and the outcome
  (granted, partly granted, declined).
- The reason the guest gave, and the host's note if they left one, so a host
  can judge whether the request was fair.

## Open questions

- Who can see it: only hosts, or anyone who can see the profile?
- Does a request count if the host never answered, or if the guest withdrew it?
- Can a guest reply or flag a request as unfair? Can they dispute it?
- Do requests for issues the host caused (cleanliness, wrong listing) count the
  same as a change of mind? A reason or tag per request would help hosts tell
  them apart.
- Does it show raw counts or a ratio against total stays? A guest with 1 request
  in 40 stays looks different from 1 in 2.
- Privacy and fairness review before launch, since this is visible to other
  users.

## Where it would plug in

- Data: the cancellation and refund API in `src/lib/api/cancellations.ts` and the
  types in `src/lib/trips/types.ts`. Refund requests may need their own record on
  the server, since today's data is cancellation refunds.
- UI: build the section from existing brand components (`Row`, `PanelEmpty`,
  `Skeleton`) per `CLAUDE.md`.
