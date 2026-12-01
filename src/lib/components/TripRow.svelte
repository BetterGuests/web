<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { tripPlace } from '#lib/trips/tripPlaces.svelte.ts';
	import { tripCardPath } from '#lib/trips/trips.ts';

	let {
		title,
		label = title,
		trips,
		onfocus
	}: {
		title?: string;
		label?: string;
		trips: readonly BookingDetail[];
		onfocus?: (tripId: string | null) => void;
	} = $props();

	const STATUS_LABELS: Record<BookingDetail['status'], string> = {
		requested: 'Waiting for the host',
		pending: 'Ready to pay',
		confirmed: 'Confirmed',
		completed: 'Finished',
		declined: 'Declined',
		cancelled: 'Canceled'
	};
</script>

<section aria-label={label}>
	{#if title}<h2>{title}</h2>{/if}
	<ul>
		{#each trips as trip, index (trip.id)}
			{@const cover = tripPlace(trip.listingId)?.coverUrl}
			<li>
				<a
					class:off={trip.status === 'cancelled'}
					href={resolve(tripCardPath(trip) as '/')}
					onpointerenter={() => onfocus?.(trip.id)}
					onpointerleave={() => onfocus?.(null)}
					onfocus={() => onfocus?.(trip.id)}
					onblur={() => onfocus?.(null)}
				>
					<span class="thumb" style:--tilt={index % 2 === 0 ? '-2deg' : '2deg'}>
						{#if cover}<img src={cover} alt="" loading="lazy" />{/if}
					</span>
					<span class="text">
						<span class="name">{trip.listingTitle}</span>
						<span class="dates">{formatRange(trip.startsOn, trip.endsOn)}</span>
						<span class="meta">{trip.listingPlace}</span>
						<span class="status">{STATUS_LABELS[trip.status]}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		font-weight: 500;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		display: flex;
		align-items: center;
		gap: 18px;
		padding: 12px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-lift);
		color: inherit;
		text-decoration: none;
		transition: background 150ms ease-out;
	}
	a:hover {
		background: var(--bg-sunken);
	}
	.thumb {
		transition:
			rotate var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out),
			scale var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out);
	}
	a:hover .thumb,
	a:focus-visible .thumb {
		rotate: var(--tilt);
		scale: 1.04;
	}
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.thumb {
		flex: none;
		width: 112px;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 8px;
		background: var(--bg-sunken);
		box-shadow:
			0 0 0 3px var(--bg-on-primary),
			var(--bg-shadow-lift);
	}
	.thumb img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 3px;
		min-width: 0;
	}
	.name {
		font-size: 18px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.dates {
		font-size: 14px;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.status {
		margin-top: 8px;
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
		white-space: nowrap;
	}
	.off .thumb img {
		opacity: 0.55;
	}
	.off .name,
	.off .dates,
	.off .meta {
		color: var(--bg-ink-3);
	}
	.off .dates {
		text-decoration: line-through;
	}
	.off .status {
		display: flex;
		align-items: center;
		gap: 7px;
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
	}
	.off .status::before {
		content: '';
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--bg-error);
	}
	.off:hover .status {
		background: var(--bg-card);
	}
	@media (prefers-reduced-motion: reduce) {
		a,
		.thumb {
			transition: none;
		}
	}
	@media (max-width: 480px) {
		.thumb {
			width: 88px;
		}
		.name {
			font-size: 16px;
		}
	}
</style>
