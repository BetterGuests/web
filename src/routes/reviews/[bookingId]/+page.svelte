<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getBooking } from '#lib/api/bookings.ts';
	import { createReview, getBookingReviews } from '#lib/api/reviews.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import PageShell from '#lib/components/PageShell.svelte';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import ReviewSteps from '#lib/components/ReviewSteps.svelte';
	import { isCalledOff } from '#lib/trips/pageAccess.ts';
	import { reviewState, waitingForOtherReview } from '#lib/trips/reviewState.ts';
	import type { BookingReviews, ReviewInput } from '#lib/trips/types.ts';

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

	async function wasCalledOff(id: string) {
		try {
			return isCalledOff((await getBooking(id)).status);
		} catch (error) {
			console.warn('Could not check the booking', error);
			return false;
		}
	}

	async function load() {
		failed = false;
		try {
			const found = await getBookingReviews(bookingId);
			if (reviewState(found) === 'not_yet' && (await wasCalledOff(bookingId))) {
				await goto(resolve('/trips/[id]', { id: bookingId }), { replace: true });
				return;
			}
			reviews = found;
		} catch (error) {
			failure = error;
			failed = true;
		}
	}

	async function send(input: ReviewInput) {
		await createReview({ bookingId, ...input });
		await load();
	}

	onMount(() => {
		void load();
	});
</script>

<PageShell
	title="Review"
	heading={reviews?.canReview ? 'Your review' : 'Reviews for this stay'}
	narrow
>
	{#if failed}
		<ProblemScreen error={failure} onretry={load} />
	{:else if !reviews}
		<div class="bg-state-fill" aria-busy="true">
			<Skeleton height="180px" radius="var(--bg-radius-card)" />
		</div>
	{:else}
		{#if !reviews.canReview}<p class="meta">{reviews.listingTitle}</p>{/if}
		{#if reviews.canReview}
			<p class="meta">{reviews.listingTitle} · open until {closesOn}</p>
			<ReviewSteps
				role={reviews.role}
				subjectName={reviews.subjectName}
				placeName={reviews.listingTitle}
				onsend={send}
			/>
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
				<p class="meta">{waitingForOtherReview(reviews.subjectName, reviews.windowClosesAt)}</p>
			{/if}
		{:else if reviews.theirs}
			<section class="card">
				<h2>{reviews.subjectName} wrote</h2>
				<ReviewCard review={reviews.theirs} />
			</section>
		{:else}
			<p class="meta">
				{reviews.windowClosesAt ? 'Reviews are closed.' : 'Reviews open after checkout.'}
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
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
	}
</style>
