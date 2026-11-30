<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';

	interface Props {
		title: string;
		stays: readonly BookingDetail[];
		showListing?: boolean;
	}

	let { title, stays, showListing = true }: Props = $props();
</script>

<section class="section" aria-label={title}>
	<h2 class="title">{title}</h2>
	<ul class="row">
		{#each stays as stay (stay.id)}
			<li>
				<a class="stay" href={resolve('/hosting/reservations/[bookingId]', { bookingId: stay.id })}>
					<span class="name">{stay.guestName}</span>
					<span>{formatRange(stay.startsOn, stay.endsOn)}</span>
					{#if showListing}<span class="meta">{stay.listingTitle}</span>{/if}
					{#if stay.status === 'pending'}<span class="meta">Waiting for payment</span>{/if}
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.section {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.title {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(300px, 82vw);
		gap: 14px;
		margin: 0 calc(-1 * var(--bg-page-x));
		padding: 4px var(--bg-page-x) 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--bg-page-x);
	}
	.row li {
		scroll-snap-align: start;
	}
	.stay {
		display: flex;
		flex-direction: column;
		gap: 4px;
		height: 100%;
		box-sizing: border-box;
		padding-left: 14px;
		border-left: 2px solid var(--bg-hairline);
		color: inherit;
		text-decoration: none;
	}
	.stay:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: 600;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	@media (max-width: 720px) {
		.row {
			grid-auto-columns: 244px;
			gap: 12px;
		}
		.stay {
			padding: 16px;
			border-left: 0;
			border-radius: 18px;
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-rest);
		}
		.name {
			font-size: 16px;
		}
	}
</style>
