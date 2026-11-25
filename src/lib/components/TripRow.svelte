<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';

	let { title, trips }: { title: string; trips: readonly BookingDetail[] } = $props();

	const STATUS_LABELS: Record<BookingDetail['status'], string> = {
		requested: 'Waiting for the host',
		pending: 'Ready to pay',
		confirmed: 'Confirmed',
		completed: 'Finished',
		declined: 'Declined',
		cancelled: 'Cancelled'
	};

	function destination(trip: BookingDetail): string {
		return ['confirmed', 'completed', 'cancelled'].includes(trip.status)
			? `/trips/${trip.id}`
			: `/book/${trip.id}`;
	}
</script>

<section aria-label={title}>
	<h2>{title}</h2>
	<ul>
		{#each trips as trip (trip.id)}
			<li>
				<a href={resolve(destination(trip))}>
					<span class="name">{trip.listingTitle}</span>
					<span>{formatRange(trip.startsOn, trip.endsOn)}</span>
					<span class="meta">{trip.listingPlace}</span>
					<span class="status">{STATUS_LABELS[trip.status]}</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	ul {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(300px, 82vw);
		justify-content: start;
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	li {
		scroll-snap-align: start;
	}
	a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		height: 100%;
		padding: 18px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.status {
		align-self: flex-start;
		margin-top: 10px;
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
</style>
