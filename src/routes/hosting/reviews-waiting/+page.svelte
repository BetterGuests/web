<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import PhotoReviewCard from '#lib/components/PhotoReviewCard.svelte';
	import QueuePage from '#lib/components/QueuePage.svelte';
	import { photoMeta } from '#lib/cashback/photoMeta.ts';
	import { reviewOutcome, reviewQueue } from '#lib/cashback/reviewQueue.ts';
	import type { PageProps } from './$types';
	import type { PendingSubmission, ReviewDecision } from '#lib/cashback/types.ts';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { queueOrder } from '#lib/trips/swipe.ts';

	let { data }: PageProps = $props();

	let reviewedIds = $state<string[]>([]);
	let outcome = $state('');
	let skipped = $state<string[]>([]);

	const queue = $derived(reviewQueue(data.items, reviewedIds));
	const current = $derived(
		queue.state === 'waiting' ? queueOrder(queue.items, skipped)[0] : undefined
	);

	function when(iso: string) {
		const date = new Date(iso);
		return Number.isNaN(date.getTime())
			? ''
			: date.toLocaleString('en-US', {
					month: 'short',
					day: 'numeric',
					hour: 'numeric',
					minute: '2-digit'
				});
	}

	function reviewed(item: PendingSubmission, decision: ReviewDecision) {
		reviewedIds = [...reviewedIds, item.id];
		outcome = reviewOutcome(item.taskLabel, decision);
	}

	function skip(id: string) {
		skipped = [...skipped.filter((other) => other !== id), id];
	}
</script>

{#if data.error}
	<ProblemScreen
		error={data.error}
		onretry={refreshAll}
		backHref="/hosting"
		barTitle="Chore photos"
	/>
{:else}
	<QueuePage title={queue.title} backHref="/hosting">
		<p class="status" role="status">{outcome}</p>
		{#if queue.state === 'waiting' && current}
			<p class="lede">{queue.summary}</p>
			{#key current.id}
				<PhotoReviewCard
					submissionId={current.id}
					label={current.taskLabel}
					meta={photoMeta(current, when(current.createdAt))}
					photoUrl={current.photoUrl}
					onreviewed={(decision: ReviewDecision) => {
						reviewed(current, decision);
					}}
					onskip={queue.items.length > 1
						? () => {
								skip(current.id);
							}
						: undefined}
				/>
				<a
					class="stay-link"
					href={resolve('/hosting/reservations/[bookingId]', { bookingId: current.bookingId })}
					>See the reservation</a
				>
			{/key}
		{:else}
			<ProfileEmpty
				image="/icons/cash-stack.webp"
				title="No photos waiting"
				message="New chore photos from your guests show up here."
				actionLabel="Payouts"
				href={resolve('/hosting/payouts')}
			/>
		{/if}
	</QueuePage>
{/if}

<style>
	.lede,
	.status {
		margin: 0;
		font-size: 15px;
		line-height: 1.45;
		text-align: center;
		text-wrap: pretty;
	}
	.lede {
		color: var(--bg-ink-2);
	}
	.status {
		color: var(--bg-ink);
	}
	.status:empty {
		display: none;
	}
	.stay-link {
		align-self: center;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-decoration: none;
	}
	.stay-link:hover {
		text-decoration: underline;
	}
	.stay-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		border-radius: 4px;
	}
</style>
