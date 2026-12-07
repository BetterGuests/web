<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { getReviewsAboutMe, listPendingReviews } from '#lib/api/reviews.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ReviewRow from '#lib/components/ReviewRow.svelte';
	import type { PendingReview, ReviewList } from '#lib/trips/types.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let pending = $state<PendingReview[]>([]);
	let about = $state<ReviewList>({ count: 0, average: 0, reviews: [] });

	let failure = $state<unknown>(null);

	async function load() {
		phase = 'loading';
		try {
			[pending, about] = await Promise.all([listPendingReviews(), getReviewsAboutMe()]);
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<div class="reviews">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true">
			<Skeleton height="120px" radius="var(--bg-radius-card)" />
		</div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if pending.length === 0 && about.count === 0}
		<ProfileEmpty image="/icons/guests.png" title="No reviews yet" />
	{:else}
		{#if pending.length}
			<section>
				<h2>Waiting for you</h2>
				<ul>
					{#each pending as item (item.bookingId)}
						<li>
							<a href={resolve('/reviews/[bookingId]', { bookingId: item.bookingId })}>
								<strong>{item.role === 'guest' ? item.listingTitle : item.subjectName}</strong>
								<span
									>{item.role === 'guest'
										? `Hosted by ${item.subjectName}`
										: item.listingTitle}</span
								>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if about.count}
			<section>
				<h2>About you · ★ {about.average.toFixed(1)}</h2>
				<ReviewRow reviews={about.reviews} label="Reviews from hosts" showListing />
			</section>
		{/if}
	{/if}
</div>

<style>
	.reviews {
		display: flex;
		flex-direction: column;
		gap: 28px;
		min-width: 0;
	}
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
		padding: 4px 0 12px;
		margin-inline: calc(-1 * var(--gutter, var(--bg-page-x)));
		padding-inline: var(--gutter, var(--bg-page-x));
		scroll-padding-inline: var(--gutter, var(--bg-page-x));
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
	}
	a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		height: 100%;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	span {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
</style>
