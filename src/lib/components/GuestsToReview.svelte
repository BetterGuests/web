<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listPendingReviews } from '#lib/api/reviews.ts';
	import type { PendingReview } from '#lib/trips/types.ts';

	const DAY_MS = 24 * 60 * 60 * 1000;

	let guests = $state<PendingReview[]>([]);

	function daysLeft(iso: string): string {
		const days = Math.ceil((Date.parse(iso) - Date.now()) / DAY_MS);
		if (Number.isNaN(days) || days <= 1) return 'Last day';
		return `${days} days left`;
	}

	onMount(() => {
		listPendingReviews()
			.then((items) => (guests = items.filter((item) => item.role === 'host')))
			.catch(() => (guests = []));
	});
</script>

{#if guests.length}
	<section class="card" aria-labelledby="guests-to-review">
		<h2 id="guests-to-review">Review your guests</h2>
		<p class="sub">Three quick taps each. It helps other hosts say yes.</p>
		<ul>
			{#each guests as guest (guest.bookingId)}
				<li>
					<a href={resolve('/reviews/[bookingId]', { bookingId: guest.bookingId })}>
						<span class="who">
							<strong>{guest.subjectName}</strong>
							<span>{guest.listingTitle}</span>
						</span>
						<span class="left">{daysLeft(guest.windowClosesAt)}</span>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg
						>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 18px 18px 6px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
	}
	.sub {
		margin: 0 0 6px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	a {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		color: var(--bg-ink);
		text-decoration: none;
	}
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		border-radius: 12px;
	}
	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: 15px;
	}
	.who span {
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 13px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.left {
		color: var(--bg-ink-3);
		font-size: 13px;
		white-space: nowrap;
	}
</style>
