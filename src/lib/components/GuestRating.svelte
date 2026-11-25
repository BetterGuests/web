<script lang="ts">
	import { getGuestReviews } from '#lib/api/reviews.ts';
	import Modal from '#lib/components/Modal.svelte';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { ReviewList } from '#lib/trips/types.ts';

	let { bookingId, guestName }: { bookingId: string; guestName: string } = $props();

	let found = $state<ReviewList | null>(null);
	let open = $state(false);

	$effect(() => {
		const wanted = bookingId;
		found = null;
		getGuestReviews(wanted)
			.then((list) => {
				if (wanted === bookingId) found = list;
			})
			.catch(() => {
				found = null;
			});
	});
</script>

{#if found}
	{#if found.count === 0}
		<span class="none">No reviews from hosts yet</span>
	{:else}
		<button type="button" onclick={() => (open = true)}>
			★ {found.average.toFixed(1)} · {found.count}
			{found.count === 1 ? 'host review' : 'host reviews'}
		</button>
		<Modal bind:open title="What hosts say about {guestName}">
			<ul>
				{#each found.reviews as review (review.id)}
					<li><ReviewCard {review} /></li>
				{/each}
			</ul>
		</Modal>
	{/if}
{/if}

<style>
	.none {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	button {
		align-self: flex-start;
		padding: 4px 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 28px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
