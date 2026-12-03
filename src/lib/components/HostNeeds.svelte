<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { listPendingReviews } from '#lib/api/reviews.ts';
	import { Row } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { PendingReview } from '#lib/trips/types.ts';

	interface Props {
		requests: readonly BookingDetail[];
	}

	let { requests }: Props = $props();

	const DAY_MS = 24 * 60 * 60 * 1000;

	let guests = $state.raw<readonly PendingReview[]>([]);

	function daysLeft(iso: string): string {
		const days = Math.ceil((Date.parse(iso) - Date.now()) / DAY_MS);
		return Number.isNaN(days) || days <= 1 ? 'last day' : `${days} days left`;
	}

	onMount(() => {
		listPendingReviews().then(
			(found) => {
				guests = found.filter((item) => item.role === 'host');
			},
			() => undefined
		);
	});
</script>

{#if requests.length > 0 || guests.length > 0}
	<section class="needs" aria-label="Needs you">
		{#each requests as stay (stay.id)}
			<Row
				label="{stay.guestName} wants to book"
				sub="{formatRange(stay.startsOn, stay.endsOn)} · {stay.listingTitle}"
				href={resolve('/hosting/reservations/[bookingId]', { bookingId: stay.id })}
			>
				{#snippet leading()}<Icon name="guests" size={22} />{/snippet}
			</Row>
		{/each}
		{#each guests as guest (guest.bookingId)}
			<Row
				label="Review {guest.subjectName}"
				sub="{guest.listingTitle} · {daysLeft(guest.windowClosesAt)}"
				href={resolve('/reviews/[bookingId]', { bookingId: guest.bookingId })}
			>
				{#snippet leading()}<Icon name="star" size={22} />{/snippet}
			</Row>
		{/each}
	</section>
{/if}

<style>
	.needs {
		display: flex;
		flex-direction: column;
		padding: 0 18px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.needs :global(.bg-row:first-child) {
		box-shadow: none;
	}
</style>
