<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { checkoutWindow, timeUntil } from '#lib/trips/checkoutWindow.ts';
	import { JOURNEY_STEPS, journeyStep } from '#lib/trips/journey.ts';
	import { formatMoment, phaseHeadline } from '#lib/trips/trips.ts';
	import type { BookingReviews, TripStay } from '#lib/trips/types.ts';

	interface Props {
		stay: TripStay;
		reviews: BookingReviews | null;
		maxBack: number;
		now: Date;
		busy: boolean;
		oncheckin: () => void;
	}

	let { stay, reviews, maxBack, now, busy, oncheckin }: Props = $props();

	const isGuest = $derived(stay.role === 'guest');
	const reviewed = $derived(!!reviews?.mine);
	const step = $derived(journeyStep(stay.phase, reviewed));
	const checkout = $derived(checkoutWindow(stay, now));
	const nights = $derived(
		Math.max(
			1,
			Math.round((Date.parse(stay.endsOn) - Date.parse(stay.startsOn)) / (24 * 60 * 60 * 1000))
		)
	);
	const checkoutHref = $derived(`/trips/${stay.bookingId}/checkout`);
	const reviewHref = $derived(`/reviews/${stay.bookingId}`);
</script>

<section class="hero" aria-live="polite">
	<p class="eyebrow">{phaseHeadline(stay.phase, stay.role)}</p>
	{#if step >= 0}
		<ol class="journey" aria-label="Stay progress">
			{#each JOURNEY_STEPS as label, i (label)}
				<li class:done={i < step} class:now={i === step}>
					<span class="dot" aria-hidden="true"></span>
					<span class="label">{label}</span>
					<span class="sr-only">{i < step ? ', done' : i === step ? ', current' : ''}</span>
				</li>
			{/each}
		</ol>
	{/if}
</section>

{#if isGuest && stay.canCheckIn}
	<section class="card next">
		<h2>Welcome. <em>You made it.</em></h2>
		<p class="line">Tap to tell your host you are in.</p>
		<Button fullWidth loading={busy} onclick={oncheckin}>Check in</Button>
	</section>
{:else if checkout === 'not_yet' && stay.phase === 'checked_in'}
	<section class="card next">
		<div class="lock" aria-hidden="true">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.7"
				stroke-linecap="round"
				stroke-linejoin="round"
				><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg
			>
		</div>
		<h2>Checkout opens in <em>{timeUntil(stay.checkOutOpensAt, now)}</em></h2>
		<p class="line">
			Your checkout steps{maxBack ? ` and ${formatMoney(maxBack)} cash back` : ''} unlock
			{formatMoment(stay.checkOutOpensAt, stay.timeZone)}. Enjoy your stay.
		</p>
	</section>
{:else if checkout === 'open'}
	<section class="card next ready">
		<h2>Time to <em>check out.</em></h2>
		<p class="line">
			Four short steps{maxBack ? `, up to ${formatMoney(maxBack)} back` : ''}. Checkout is
			{formatMoment(stay.checkOutAt, stay.timeZone)}.
		</p>
		<Button fullWidth href={checkoutHref}>Start checkout</Button>
	</section>
{:else if isGuest && stay.phase === 'checked_out'}
	<section class="card next">
		<h2>Finish <em>up.</em></h2>
		<p class="line">Leave a review while the stay is fresh.</p>
		<Button fullWidth href={checkoutHref}>Continue</Button>
	</section>
{:else if reviews?.canReview}
	<section class="card next ready">
		<h2>
			{isGuest ? 'How was it?' : `How was ${reviews.subjectName}?`}
		</h2>
		<p class="line">
			Three quick taps. {isGuest ? 'Your host reviews you too.' : 'It helps other hosts say yes.'}
		</p>
		<Button fullWidth href={reviewHref}>
			{isGuest ? 'Leave a review' : `Review ${reviews.subjectName}`}
		</Button>
	</section>
{:else if reviews?.mine ?? reviews?.theirs}
	<section class="card next">
		<h2>Reviews</h2>
		<Button fullWidth variant="secondary" href={reviewHref}>See reviews</Button>
	</section>
{/if}

<section class="card booking" aria-label="Your booking">
	<div class="when">
		<span class="label">Check-in</span>
		<strong>{formatMoment(stay.checkInAt, stay.timeZone)}</strong>
		{#if stay.checkedInAt}<span class="done-note">Checked in</span>{/if}
	</div>
	<div class="when">
		<span class="label">Checkout</span>
		<strong>{formatMoment(stay.checkOutAt, stay.timeZone)}</strong>
		{#if stay.checkedOutAt}<span class="done-note">Checked out</span>{/if}
	</div>
	<p class="nights">{nights} {nights === 1 ? 'night' : 'nights'}</p>
</section>

<style>
	.hero {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.eyebrow {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
	}
	.journey {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.journey li {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.journey li + li::before {
		position: absolute;
		top: 6px;
		right: 50%;
		left: -50%;
		height: 2px;
		background: var(--bg-sunken);
		content: '';
	}
	.journey li.done + li::before,
	.journey li.done + li.now::before {
		background: var(--bg-verified);
	}
	.dot {
		position: relative;
		z-index: 1;
		width: 14px;
		height: 14px;
		box-sizing: border-box;
		border: 2px solid var(--bg-secondary-border);
		border-radius: 50%;
		background: var(--bg-ground);
	}
	.done .dot {
		border-color: var(--bg-verified);
		background: var(--bg-verified);
	}
	.now .dot {
		border-color: var(--bg-ink);
		background: var(--bg-ink);
		box-shadow: 0 0 0 4px var(--bg-sunken);
	}
	.label {
		color: var(--bg-ink-3);
		font-size: 12px;
		text-align: center;
	}
	.now .label {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.next h2 {
		margin: 0;
		font-size: 24px;
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.03em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.ready {
		box-shadow:
			var(--bg-shadow-raised),
			inset 0 0 0 1.5px var(--bg-ink);
	}
	.lock {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
	}
	.lock svg {
		width: 20px;
		height: 20px;
	}
	.line {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.booking {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px 16px;
	}
	.when {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.when .label {
		text-align: left;
	}
	.when strong {
		font-size: 15px;
		font-weight: 600;
		line-height: 1.35;
	}
	.done-note {
		color: var(--bg-verified-ink);
		font-size: 13px;
	}
	.nights {
		grid-column: 1 / -1;
		margin: 0;
		padding-top: 12px;
		border-top: 1px solid var(--bg-hairline);
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
