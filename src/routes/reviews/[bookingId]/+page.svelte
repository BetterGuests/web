<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { getBookingReviews } from '#lib/api/reviews.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import PageShell from '#lib/components/PageShell.svelte';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import ReviewForm from '#lib/components/ReviewForm.svelte';
	import type { BookingReviews } from '#lib/trips/types.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let reviews = $state<BookingReviews | null>(null);
	let failed = $state(false);

	const closesOn = $derived(
		reviews?.windowClosesAt
			? new Date(reviews.windowClosesAt).toLocaleDateString('en-US', {
					month: 'long',
					day: 'numeric'
				})
			: ''
	);

	let failure = $state<unknown>(null);

	async function load() {
		failed = false;
		try {
			reviews = await getBookingReviews(bookingId);
		} catch (error) {
			failure = error;
			failed = true;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<PageShell
	title="Review"
	heading={reviews?.canReview ? `Review ${reviews.subjectName}` : 'Reviews for this stay'}
	narrow
>
	{#if failed}
		<ProblemScreen error={failure} onretry={load} />
	{:else if !reviews}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="180px" radius="22px" /></div>
	{:else}
		<p class="meta">{reviews.listingTitle}</p>
		{#if reviews.canReview}
			<p class="meta">Open until {closesOn}.</p>
			<ReviewForm {bookingId} role={reviews.role} subjectName={reviews.subjectName} onsent={load} />
		{:else if reviews.mine}
			<section class="card">
				<h2>You wrote</h2>
				<ReviewCard review={reviews.mine} />
			</section>
			{#if reviews.theirs}
				<section class="card">
					<h2>{reviews.subjectName} wrote</h2>
					<ReviewCard review={reviews.theirs} />
				</section>
			{:else}
				<p class="meta">
					{closesOn
						? `If ${reviews.subjectName} writes a review, you will see it here. Yours shows to others then, or on ${closesOn}.`
						: ''}
				</p>
			{/if}
		{:else if reviews.theirs}
			<section class="card">
				<h2>{reviews.subjectName} wrote</h2>
				<ReviewCard review={reviews.theirs} />
			</section>
		{:else}
			<p class="meta">
				{reviews.windowClosesAt
					? 'The time to review this stay has passed.'
					: 'You can review this stay after checkout.'}
			</p>
		{/if}
		<Button variant="ghost" href="/trips/{bookingId}">Back to the stay</Button>
	{/if}
</PageShell>

<style>
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
	}
</style>
