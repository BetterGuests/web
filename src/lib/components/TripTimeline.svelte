<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { formatMoment } from '#lib/trips/trips.ts';
	import type { TripStay } from '#lib/trips/types.ts';

	interface Props {
		stay: TripStay;
		flat?: boolean;
	}

	let { stay, flat = false }: Props = $props();

	let open = $state(false);

	const zone = $derived(stay.timeZone || undefined);
	const instructions = $derived(stay.arrival?.checkoutInstructions.trim() ?? '');

	function part(iso: string, options: Intl.DateTimeFormatOptions): string {
		const moment = new Date(iso);
		if (Number.isNaN(moment.getTime())) return '';
		return moment.toLocaleString('en-US', { ...options, timeZone: zone });
	}

	const days = $derived([
		{
			key: 'in',
			weekday: part(stay.checkInAt, { weekday: 'short' }),
			day: part(stay.checkInAt, { day: 'numeric' })
		},
		{
			key: 'out',
			weekday: part(stay.checkOutAt, { weekday: 'short' }),
			day: part(stay.checkOutAt, { day: 'numeric' })
		}
	]);
	const checkInTime = $derived(part(stay.checkInAt, { hour: 'numeric', minute: '2-digit' }));
	const checkOutTime = $derived(part(stay.checkOutAt, { hour: 'numeric', minute: '2-digit' }));
</script>

<ol class="timeline" class:flat aria-label="Check-in and checkout">
	<li>
		<span class="when">
			<span class="weekday">{days[0]?.weekday}</span>
			<span class="day">{days[0]?.day}</span>
		</span>
		<div class="row-wrap">
			<div class="row bg-squircle">
				<span class="art"><img src="/icons/door-open.webp" alt="" /></span>
				<span class="text">
					<strong>Check-in</strong>
					<span>After {checkInTime}</span>
				</span>
			</div>
		</div>
	</li>
	<li>
		<span class="when">
			<span class="weekday">{days[1]?.weekday}</span>
			<span class="day">{days[1]?.day}</span>
		</span>
		<div class="row-wrap">
			<div class="row bg-squircle" class:open>
				<button
					type="button"
					class="toggle"
					aria-expanded={open}
					aria-controls="checkout-details"
					onclick={() => (open = !open)}
				>
					<span class="art"><img src="/icons/door-closed.webp" alt="" /></span>
					<span class="text">
						<strong>Checkout</strong>
						<span>Before {checkOutTime}</span>
					</span>
					<Icon name="chevron" size={18} />
				</button>
				<div class="more" id="checkout-details" hidden={!open}>
					{#if instructions}
						<h3>Before you leave</h3>
						<p>{instructions}</p>
					{:else if stay.arrival}
						<p class="quiet">Your host hasn’t added any checkout instructions.</p>
					{:else}
						<p class="quiet">
							Checkout details open {formatMoment(stay.arrivalOpensAt, stay.timeZone)}.
						</p>
					{/if}
				</div>
			</div>
		</div>
	</li>
</ol>

<style>
	.timeline {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr);
		column-gap: 12px;
		align-items: start;
	}
	li:first-child::after {
		position: absolute;
		top: 76px;
		bottom: -48px;
		left: 25px;
		width: 1px;
		background: var(--bg-hairline);
		content: '';
	}
	.when {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding-top: 16px;
		font-size: 15px;
		font-weight: 600;
	}
	.day {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 17px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.row-wrap {
		min-width: 0;
	}
	.row {
		background: var(--bg-card);
		overflow: hidden;
	}
	.flat .row {
		background: transparent;
	}
	.flat .art {
		margin-left: 0;
	}
	.flat .toggle :global(svg:last-child) {
		margin-right: 0;
	}
	.flat .more {
		padding-inline: 0;
	}
	.toggle {
		display: flex;
		align-items: center;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.toggle:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
	}
	.toggle :global(svg:last-child) {
		flex: none;
		margin-right: 20px;
		color: var(--bg-ink-2);
		transition: rotate var(--bg-hover-time) var(--bg-hover-ease);
	}
	.open .toggle :global(svg:last-child) {
		rotate: 90deg;
	}
	.row > .art,
	.toggle .art {
		margin: 14px 0 14px 14px;
	}
	.row:not(:has(.toggle)) {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.art {
		display: grid;
		place-items: center;
		flex: none;
		width: 68px;
		height: 68px;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.art img {
		width: 56px;
		height: 56px;
		object-fit: contain;
	}
	.text {
		display: flex;
		flex-direction: column;
		flex: 1 1 auto;
		gap: 4px;
		min-width: 0;
	}
	.text strong {
		font-size: 19px;
		font-weight: 600;
	}
	.text span {
		color: var(--bg-ink-2);
		font-size: 16px;
	}
	.more {
		padding: 0 20px 20px;
	}
	.more h3 {
		margin: 0 0 6px;
		font-size: 15px;
		font-weight: 600;
	}
	.more p {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.more .quiet {
		color: var(--bg-ink-2);
	}
	@media (prefers-reduced-motion: reduce) {
		.toggle :global(svg:last-child) {
			transition: none;
		}
	}
</style>
