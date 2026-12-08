<script lang="ts">
	import { resolve } from '$app/paths';
	import { api } from '#lib/api/api.ts';
	import { formatDay, formatMoney, getBooking } from '#lib/api/bookings.ts';
	import type { Conversation } from '#lib/api/messages.ts';
	import { Avatar, Skeleton } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { listingPanel } from '#lib/messages/listingPanel.svelte.ts';
	import { toStay } from '#lib/stays/stays.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { formatClock } from '#lib/trips/trips.ts';

	let { conversation }: { conversation?: Conversation } = $props();

	const listingId = $derived(conversation?.listingId);

	async function load(id: string): Promise<Stay | null> {
		try {
			return toStay(await api(`/api/v1/listings/${encodeURIComponent(id)}`));
		} catch {
			return null;
		}
	}

	const listing = $derived(listingId ? load(listingId) : undefined);
	const bookingId = $derived(conversation?.stay?.bookingId);
	const booking = $derived(
		bookingId ? getBooking(bookingId).catch(() => undefined) : Promise.resolve(undefined)
	);
	const heading = $derived(conversation?.stay ? 'Reservation' : 'Listing');
</script>

{#snippet head()}
	<header>
		{#if conversation}
			<h2>{heading}</h2>
		{:else}
			<Skeleton width="120px" height="14px" />
		{/if}
		<button
			type="button"
			aria-label="Close {heading.toLowerCase()} panel"
			onclick={() => (listingPanel.open = false)}
		>
			<Icon name="close" size={18} />
		</button>
	</header>
{/snippet}

{#snippet detailsPlaceholder()}
	<section class="details" aria-hidden="true">
		<h3 class="bar"><Skeleton width="180px" height="0.8em" /></h3>
		<h4 class="bar"><Skeleton width="100px" height="0.8em" /></h4>
		<Skeleton width="44px" height="44px" radius="50%" />
		<h4 class="bar"><Skeleton width="120px" height="0.8em" /></h4>
		<span class="bar"><Skeleton width="64px" height="0.8em" /></span>
	</section>
{/snippet}

{#snippet placeholder()}
	{@const booked = !conversation || conversation.stay}
	<aside class="listing" aria-busy="true" aria-label="Loading listing">
		{@render head()}
		<div class="body">
			<div class="photo"><Skeleton height="100%" radius="inherit" /></div>
			<span class="title bar"><Skeleton width="70%" height="0.8em" /></span>
			<span class="note bar"><Skeleton width="45%" height="0.8em" /></span>
			{#if booked}
				<div class="dates"><Skeleton width="100%" height="100%" radius="inherit" /></div>
			{/if}
			<div class="row place">
				<Skeleton width="24px" height="24px" radius="6px" />
				<span>
					<span class="bar"><Skeleton width="90px" height="0.8em" /></span>
					<span class="note bar"><Skeleton width="200px" height="0.8em" /></span>
				</span>
			</div>
			{#if booked}
				{@render detailsPlaceholder()}
			{/if}
		</div>
	</aside>
{/snippet}

{#if listingPanel.open && !conversation}
	{@render placeholder()}
{:else if listingPanel.open && conversation}
	{#await listing}
		{@render placeholder()}
	{:then stay}
		{#if stay}
			{@const booked = conversation.stay}
			{@const listingHref = resolve('/stays/[id]', { id: conversation.listingId })}
			<aside class="listing" aria-label={heading}>
				{@render head()}
				<div class="body">
					{#if stay.cardPhotos[0]}
						<img class="photo" src={stay.cardPhotos[0]} alt={stay.photoAlts?.[0] ?? ''} />
					{/if}
					<h3 class="title">
						{stay.location ? `${stay.type} in ${stay.location.split(',')[0]}` : stay.type}
					</h3>
					<span class="note">Hosted by {stay.host.name}</span>
					{#if booked}
						<dl class="dates">
							<div>
								<dt>Check-in</dt>
								<dd>{formatDay(booked.startsOn)}</dd>
								<dd class="note">{formatClock(stay.checkInTime)}</dd>
							</div>
							<div>
								<dt>Checkout</dt>
								<dd>{formatDay(booked.endsOn)}</dd>
								<dd class="note">{formatClock(stay.checkOutTime)}</dd>
							</div>
						</dl>
					{/if}
					<a class="row place" href={listingHref}>
						<Icon name="house" size={24} />
						<span>
							<strong>{conversation.role === 'host' ? 'Your place' : 'The place'}</strong>
							<span class="note">{stay.title}</span>
						</span>
					</a>
					{#await booking}
						{#if booked}
							{@render detailsPlaceholder()}
						{/if}
					{:then detail}
						{#if detail}
							<section class="details">
								<h3>Reservation details</h3>
								<h4>Who’s coming</h4>
								<span class="row">
									<Avatar name={detail.guestName} src={detail.guestAvatarUrl} size="sm" />
									{detail.guestName}
								</span>
								<h4>Total for {detail.nights} {detail.nights === 1 ? 'night' : 'nights'}</h4>
								<span>{formatMoney(detail.totalCents, detail.currency)}</span>
								{#if conversation.role === 'guest'}
									<a class="trip" href={resolve('/trips/[id]', { id: detail.id })}>View trip</a>
								{/if}
							</section>
						{/if}
					{/await}
				</div>
			</aside>
		{/if}
	{/await}
{/if}

<style>
	.listing {
		display: none;
		box-sizing: border-box;
		flex: 0 0 360px;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		border-left: 1px solid var(--bg-hairline);
	}
	header {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		height: var(--messages-head-height);
		padding: 0 24px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	header h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
	}
	header button {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4px;
		min-height: 0;
		overflow-y: auto;
		padding: 16px 24px 24px;
	}
	.photo {
		flex: none;
		width: 100%;
		aspect-ratio: 4 / 3;
		border-radius: 12px;
		object-fit: cover;
		background: var(--bg-sunken);
	}
	.title {
		margin: 20px 0 0;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.details .bar,
	.place .bar {
		width: 100%;
	}
	.bar {
		display: flex;
		align-items: center;
		height: 1lh;
	}
	.dates {
		display: grid;
		flex: none;
		grid-template-columns: 1fr 1fr;
		box-sizing: border-box;
		height: 100px;
		margin: 16px 0 0;
		border-radius: 12px;
		background: var(--bg-sunken);
	}
	.dates > div {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		padding: 0 20px;
	}
	.dates > div + div {
		border-left: 1px solid var(--bg-hairline);
	}
	dt {
		font-size: 14px;
		font-weight: 600;
	}
	dd {
		margin: 0;
		font-size: 14px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		color: var(--bg-ink);
		text-decoration: none;
	}
	.place {
		padding: 20px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.place > span {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: 14px;
	}
	.details {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		font-size: 14px;
	}
	.details h3 {
		margin: 20px 0 8px;
		font-size: 20px;
		font-weight: 600;
	}
	.details h4 {
		margin: 10px 0 0;
		font-size: 14px;
		font-weight: 600;
	}
	.trip {
		margin-top: 12px;
		color: var(--bg-ink);
		font-weight: 600;
	}
	header button:focus-visible,
	.place:focus-visible,
	.trip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (min-width: 1200px) {
		.listing {
			display: flex;
		}
	}
</style>
