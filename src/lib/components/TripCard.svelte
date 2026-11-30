<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { formatDay, formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { addressLines, mapsLink } from '#lib/trips/address.ts';
	import type { TripCardModel } from '#lib/trips/tripCard.ts';
	import type { TripStay } from '#lib/trips/types.ts';

	interface Props {
		booking: BookingDetail;
		model: TripCardModel;
		stay: TripStay | null;
		busy?: boolean;
		messaging?: boolean;
		oncheckin?: () => void;
		onrebook?: () => void;
		onapprove?: () => void;
		onwithdraw?: () => void;
		onmessage: () => void;
		pay?: Snippet;
		extras?: Snippet;
	}

	let {
		booking,
		model,
		stay,
		busy = false,
		messaging = false,
		oncheckin,
		onrebook,
		onapprove,
		onwithdraw,
		onmessage,
		pay,
		extras
	}: Props = $props();

	const guest = $derived(booking.role === 'guest');
	const variant = $derived(guest ? 'accent' : 'primary');
	const address = $derived(stay?.address);
	const arrival = $derived(
		booking.status === 'confirmed' && stay?.phase !== 'checked_out' ? stay?.arrival : undefined
	);
	const nightsLabel = $derived(`${booking.nights} night${booking.nights === 1 ? '' : 's'}`);
	const withdrawable = $derived(
		model.canWithdraw || (!guest && booking.status === 'requested' && !!onwithdraw)
	);
	const withdrawal = $derived(
		guest
			? {
					start: 'Cancel request',
					ask: 'Cancel this request? Your dates will be released.',
					yes: 'Yes, cancel request',
					keep: 'Keep request'
				}
			: {
					start: 'Decline',
					ask: `Decline ${booking.guestName}? Their card hold is released.`,
					yes: 'Yes, decline',
					keep: 'Go back'
				}
	);

	let confirming = $state(false);
</script>

<aside class="trip" aria-label={guest ? 'Your trip' : 'This booking'}>
	<header role="status">
		<h2>{model.headline}</h2>
		{#if model.note}<p class="note">{model.note}</p>{/if}
	</header>

	{#if model.action === 'pay'}
		{@render pay?.()}
	{:else if model.action === 'approve'}
		<Button {variant} fullWidth loading={busy} onclick={onapprove}>
			Approve {booking.guestName}
		</Button>
	{:else if model.action === 'check_in'}
		<Button {variant} fullWidth loading={busy} onclick={oncheckin}>Check in</Button>
	{:else if model.action === 'checkout'}
		<Button {variant} fullWidth href={resolve('/trips/[id]/checkout', { id: booking.id })}>
			{stay?.phase === 'checked_out' ? 'Finish checkout' : 'Start checkout'}
		</Button>
	{:else if model.action === 'review'}
		<Button {variant} fullWidth href={resolve('/reviews/[bookingId]', { bookingId: booking.id })}>
			{guest ? 'Leave a review' : `Review ${booking.guestName}`}
		</Button>
	{:else if model.action === 'see_reviews'}
		<Button
			variant="secondary"
			fullWidth
			href={resolve('/reviews/[bookingId]', { bookingId: booking.id })}
		>
			See reviews
		</Button>
	{:else if model.action === 'rebook'}
		<Button {variant} fullWidth onclick={onrebook}>
			{booking.status === 'completed' ? 'Book again' : 'Try other dates'}
		</Button>
	{/if}

	{#if address}
		<section class="part" aria-label="Address">
			<h3>Address</h3>
			<p class="words">{addressLines(address).join('\n')}</p>
			<a class="maps" href={mapsLink(address)} target="_blank" rel="external noopener noreferrer"
				>Open in Maps</a
			>
		</section>
	{/if}

	{#if arrival}
		<section class="part" aria-label={guest ? 'Getting in' : 'What your guest sees'}>
			<h3>{guest ? 'Getting in' : 'What your guest sees'}</h3>
			{#if arrival.entryCode}
				<p class="code"><span>Entry code</span><strong>{arrival.entryCode}</strong></p>
			{/if}
			{#if arrival.entryInstructions}<p class="words">{arrival.entryInstructions}</p>{/if}
			{#if arrival.wifiName}
				<dl class="lines">
					<div>
						<dt>Wi-Fi</dt>
						<dd>{arrival.wifiName}</dd>
					</div>
					{#if arrival.wifiPassword}
						<div>
							<dt>Password</dt>
							<dd>{arrival.wifiPassword}</dd>
						</div>
					{/if}
				</dl>
			{/if}
			{#if arrival.checkoutInstructions}
				<details>
					<summary>Before you leave<Icon name="chevron" size={16} /></summary>
					<p class="words">{arrival.checkoutInstructions}</p>
				</details>
			{/if}
		</section>
	{/if}

	{#if model.steps.length}
		<ol class="steps" aria-label="Progress">
			{#each model.steps as step (step.key)}
				<li class={step.state} aria-current={step.state === 'now' ? 'step' : undefined}>
					<span class="mark" aria-hidden="true">
						{#if step.state === 'done'}<Icon name="check" size={12} />{/if}
					</span>
					<span class="step-text">
						<span class="step-label">{step.label}</span>
						{#if step.detail}<span class="step-detail">{step.detail}</span>{/if}
					</span>
					{#if step.state === 'done'}<span class="sr-only">, done</span>{/if}
				</li>
			{/each}
		</ol>
	{/if}

	<dl class="part lines money">
		{#if !model.steps.length}
			<div>
				<dt>Dates</dt>
				<dd>{formatDay(booking.startsOn)} to {formatDay(booking.endsOn)}</dd>
			</div>
		{/if}
		<div>
			<dt>{formatMoney(booking.nightlyPriceCents, booking.currency)} × {nightsLabel}</dt>
			<dd>{formatMoney(booking.nightlyPriceCents * booking.nights, booking.currency)}</dd>
		</div>
		{#if booking.cleaningFeeCents > 0}
			<div>
				<dt>{guest ? 'Cleaning fee, back with chore photos' : 'Cleaning fee'}</dt>
				<dd>{formatMoney(booking.cleaningFeeCents, booking.currency)}</dd>
			</div>
		{/if}
		<div class="total">
			<dt>{model.totalLabel}</dt>
			<dd>{formatMoney(booking.totalCents, booking.currency)}</dd>
		</div>
	</dl>

	<div class="part actions">
		<Button variant="secondary" fullWidth disabled={messaging} onclick={onmessage}>
			Message {guest ? booking.hostName : booking.guestName}
		</Button>
		{#if withdrawable}
			{#if confirming}
				<p class="note" role="alert">{withdrawal.ask}</p>
				<Button variant="danger" fullWidth loading={busy} onclick={onwithdraw}>
					{withdrawal.yes}
				</Button>
				<Button variant="ghost" fullWidth onclick={() => (confirming = false)}>
					{withdrawal.keep}
				</Button>
			{:else}
				<Button variant="danger" fullWidth disabled={busy} onclick={() => (confirming = true)}>
					{withdrawal.start}
				</Button>
			{/if}
		{/if}
		{@render extras?.()}
	</div>
</aside>

<style>
	.maps {
		align-self: flex-start;
		color: var(--bg-ink);
		font-size: 15px;
		text-decoration: none;
	}
	.maps:hover {
		text-decoration: underline;
	}
	.maps:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		border-radius: 4px;
	}
	.trip {
		display: flex;
		flex-direction: column;
		gap: 24px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: clamp(20px, 3vw, 28px);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		text-align: left;
		overflow-wrap: anywhere;
	}
	header {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h2,
	h3,
	p,
	dl,
	dd {
		margin: 0;
	}
	h2 {
		font-family: var(--bg-sans);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.04em;
		line-height: 1.1;
		text-wrap: balance;
	}
	h3 {
		font-size: 16px;
		font-weight: 600;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
		text-wrap: pretty;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.part {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding-top: 24px;
		border-top: 1px solid var(--bg-hairline);
	}
	.code {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 14px 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
	}
	.code span {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.code strong {
		font-size: 32px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.08em;
		user-select: all;
	}
	.words {
		font-size: 15px;
		line-height: 1.5;
		white-space: pre-line;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 32px;
		font-size: 15px;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	summary :global(svg) {
		transition: rotate var(--bg-hover-time) var(--bg-hover-ease);
	}
	details[open] summary :global(svg) {
		rotate: 90deg;
	}
	details .words {
		padding-top: 8px;
	}
	.steps {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 24px 0 0;
		border-top: 1px solid var(--bg-hairline);
		list-style: none;
	}
	.steps li {
		position: relative;
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr);
		gap: 12px;
		padding-bottom: 16px;
	}
	.steps li:last-child {
		padding-bottom: 0;
	}
	.steps li:not(:last-child)::before {
		position: absolute;
		top: 22px;
		bottom: 2px;
		left: 9px;
		width: 2px;
		border-radius: 1px;
		background: var(--bg-hairline);
		content: '';
	}
	.steps li.done:not(:last-child)::before {
		background: var(--bg-verified-ink);
	}
	.mark {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		width: 20px;
		height: 20px;
		border: 2px solid var(--bg-secondary-border);
		border-radius: 50%;
	}
	.done .mark {
		border-color: var(--bg-verified-ink);
		background: var(--bg-verified-ink);
		color: var(--bg-card);
	}
	.now .mark {
		border: 6px solid var(--bg-ink);
	}
	.step-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.step-label {
		font-size: 15px;
		line-height: 20px;
	}
	.todo .step-label {
		color: var(--bg-ink-2);
	}
	.now .step-label {
		font-weight: 600;
	}
	.step-detail {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.4;
	}
	.lines {
		display: flex;
		flex-direction: column;
		gap: 10px;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.lines div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.lines dt {
		color: var(--bg-ink-2);
	}
	.lines dd {
		text-align: right;
	}
	.money .total {
		font-size: 17px;
		font-weight: 600;
	}
	.money .total dt {
		color: var(--bg-ink);
	}
	.actions {
		gap: 10px;
		align-items: stretch;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		summary :global(svg) {
			transition: none;
		}
	}
</style>
