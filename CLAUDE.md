# CLAUDE.md

SvelteKit 5 (runes) + TypeScript app. Package manager is `pnpm`.

```sh
pnpm dev         # dev server
pnpm lint        # prettier --check + eslint
pnpm typecheck   # svelte-check
pnpm test        # node --test on src/**/*.test.ts
```

Run `pnpm lint`, `pnpm typecheck` and `pnpm test` before you call a change done.

## Rule #1: reuse before you write

Do not write UI that an existing component already covers. Duplicated markup
and CSS is the most common mistake in this repo. Follow this order for every
UI change, no exceptions:

1. **Search first.** Before writing any markup, search for what already
   exists. Look at the brand primitives and the shared components listed below,
   then `grep` for the pattern you are about to write (a modal, a toast, an
   empty state, a skeleton, a tab bar, a card, a form field).
2. **Use it.** If a component fits, import it and use it. Pass props and
   snippets to adapt it.
3. **Extend it.** If it almost fits, add a prop or variant to the existing
   component. Do not copy it into a new file or re-implement it inline.
4. **Only then create.** Make a new component only when nothing fits and the
   thing will be used (or clearly could be used) in more than one place. If you
   skip an existing component that looks relevant, say why in your reply.

When you finish a change, re-read your diff and ask: did I hand-write anything
that already exists as a component, helper or CSS token? If so, replace it.

### Do not hand-roll these

| Instead of                                   | Use                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `<button>` / `<a class="btn">`               | `Button` (`variant`, `size`, `loading`, `href`, `fullWidth`)                                                                          |
| A close "X" button                           | `CloseButton`                                                                                                                         |
| `<input>` + label + error markup             | `TextField`, `OtpInput`, `Checkbox`, `Toggle`, `Segmented`                                                                            |
| `<dialog>` / hand-built modal / bottom sheet | `Modal` (`sheet`, `wide`, `narrow`, `footer`, `canClose`, ...)                                                                        |
| Dropdown / select menus                      | `Dropdown`                                                                                                                            |
| Inline error or confirmation message         | `showToast()` from `#lib/ui/toast.svelte.ts`, or `Banner`                                                                             |
| Loading placeholders                         | `Skeleton`, `RowSkeleton`, `ListingCardSkeleton`, plus existing page skeletons (`FormSkeleton`, `HubSkeleton`, `ReservationSkeleton`) |
| Full-page empty / error state                | `StateScreen`                                                                                                                         |
| Small empty state inside a panel             | `PanelEmpty`                                                                                                                          |
| "Something failed, try again" block          | `RetryCard`                                                                                                                           |
| Page chrome and titles                       | `PageShell`, `TopBar`, `SiteBar`, `BottomBar`                                                                                         |
| List rows                                    | `Row`, `TaskRow`, `StayRow`, `StayTile`, `TripRow`, `ReviewRow`                                                                       |
| Listing cards                                | `ListingCard`, `SelectableListingCard`, `HostPlaceCard`                                                                               |
| Icons                                        | `Icon` (`name`, `size`, `filled`). Do not paste inline `<svg>`.                                                                       |
| Avatars, tag chips, dividers                 | `Avatar`, `TagChip`, `Divider`                                                                                                        |
| Star ratings                                 | `Stars`, `StarInput`, `GuestRating`                                                                                                   |
| Confetti and celebrations                    | `confetti`, `fireworks`, `moneyRain` from `#lib/brand/index.ts`                                                                       |

This table is a starting point, not a full list. The component directories
below are the source of truth.

## Where things live

- **`src/lib/brand/components/`** holds the brand primitives (`Button`,
  `TextField`, `Row`, `Banner`, `Skeleton`, ...). Import them from the barrel:
  `import { Button, TextField } from '#lib/brand/index.ts'`. Components missing
  from `src/lib/brand/index.ts` are imported by direct path. If you add a new
  primitive here, export it from the barrel too.
- **`src/lib/components/`** holds app-level shared components (`Modal`,
  `Dropdown`, `StateScreen`, `PageShell`, `Icon`, ...). Import them by path:
  `import Modal from '#lib/components/Modal.svelte'`. Feature-specific groups
  live in subfolders (`early/`, `identity/`).
- **`src/lib/ui/`** holds UI behavior and shared CSS: toast and banner state,
  `showDialog`, focus ring, motion, popover placement, pull-sheet, keyboard
  inset, theme. Check here before writing JS for any interaction.
- **`src/lib/<domain>/`** (`stays`, `trips`, `checkout`, `auth`, `api`, ...)
  holds domain logic. Look for an existing helper in the matching domain
  before writing a new one. Network calls go through `src/lib/api/`.

Import with the `#lib/*` alias, never with long relative paths.

## Styling

- Use the design tokens from `src/lib/brand/tokens.css` (`--bg-ink`,
  `--bg-card`, `--bg-accent`, `--bg-radius-chip`, shadows, and so on). Do not
  hard-code colors, shadows or radii when a token exists.
- Dark mode runs on `[data-theme]`, so tokens already handle it. Do not write
  separate dark-mode colors for things that use tokens.
- Global stylesheets (`motion.css`, `leather.css`, `focus-ring.css`,
  `state-fill.css`, `status-bleed.css`) are loaded once in
  `src/routes/+layout.svelte`. Do not re-implement their effects in a
  component's `<style>`.
- Respect reduced motion. Use the existing `prefersReducedMotion` helper and
  the `motion.css` utilities for animation.

## Code style

- Svelte 5 runes only (`$props`, `$state`, `$derived`, `$effect`). Use
  `$props.id()` for generated ids.
- Type props with an `interface Props`. Take `children` and other regions as
  `Snippet` props.
- Match the file you are editing. Prettier and ESLint (strict type-checked) run
  in `pnpm lint`. Run `pnpm format` to fix formatting.
- Tests live next to the code as `*.test.ts`. Add one when you add or change
  logic in a `.ts` module.

## When an existing component is missing something

Do not fork it. Add the prop, variant or snippet to the shared component, check
the other call sites still look right, and use it from your new code. If a
change would alter how existing screens look, say so in your reply.
