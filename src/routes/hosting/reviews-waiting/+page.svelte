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
	import { Button } from '#lib/brand/index.ts';

	let { data }: PageProps = $props();

	let reviewedIds = $state<string[]>([]);
	let outcome = $state('');

	const queue = $derived(reviewQueue(data.items, reviewedIds));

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
</script>

{#if data.error}
	<ProblemScreen
		error={data.error}
		onretry={refreshAll}
		backHref="/hosting"
		barTitle="Task photos"
	/>
{:else}
	<QueuePage title={queue.title} backHref="/hosting">
		<p class="status" role="status">{outcome}</p>
		{#if queue.state === 'waiting'}
			<p class="lede">{queue.summary}</p>
			<ul class="row">
				{#each queue.items as item (item.id)}
					<li class="entry">
						<PhotoReviewCard
							submissionId={item.id}
							label={item.taskLabel}
							meta={photoMeta(item, when(item.createdAt))}
							photoUrl={item.photoUrl}
							onreviewed={(decision: ReviewDecision) => {
								reviewed(item, decision);
							}}
						/>
						<a
							class="stay-link"
							href={resolve('/hosting/reservations/[bookingId]', { bookingId: item.bookingId })}
							>See the whole stay</a
						>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="lede">No photos are waiting for you.</p>
		{/if}
		<div class="next">
			<Button variant="secondary" size="md" href={resolve('/hosting/payouts')}>Payouts</Button>
		</div>
	</QueuePage>
{/if}

<style>
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.status {
		margin: 0;
		color: var(--bg-ink);
		font-size: 14px;
	}
	.status:empty {
		display: none;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(360px, 85%);
		align-items: start;
		gap: 16px;
		margin: 0;
		padding: 4px 0 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
	}
	.entry {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.stay-link {
		align-self: flex-start;
		padding: 0 4px;
		color: var(--bg-ink-2);
		font-size: 13px;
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
	.next {
		align-self: flex-start;
	}
</style>
