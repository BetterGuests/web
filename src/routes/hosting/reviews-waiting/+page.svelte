<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import PhotoReviewCard from '#lib/components/PhotoReviewCard.svelte';
	import { photoMeta } from '#lib/cashback/photoMeta.ts';
	import type { PageProps } from './$types';
	import type { PendingSubmission, ReviewDecision } from '#lib/cashback/types.ts';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button, TopBar } from '#lib/brand/index.ts';

	let { data }: PageProps = $props();

	let reviewedIds = $state<string[]>([]);
	let lastDecision = $state<{ label: string; decision: ReviewDecision } | null>(null);

	const items = $derived(data.items.filter((item) => !reviewedIds.includes(item.id)));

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
		lastDecision = { label: item.taskLabel, decision };
	}
</script>

<svelte:head>
	<title>Photos waiting · BetterGuests</title>
</svelte:head>

{#if data.error}
	<ProblemScreen
		error={data.error}
		onretry={refreshAll}
		backHref="/hosting"
		barTitle="Photos waiting"
	/>
{:else}
	<div class="screen">
		<TopBar backHref="/hosting" title="Photos waiting" />

		<main class="content">
			<h1 class="serif">Photos <em>waiting.</em></h1>
			<p class="status" role="status">
				{#if lastDecision}
					{lastDecision.label}: {lastDecision.decision === 'approve'
						? 'approved. Your guest earns cash back for it.'
						: 'rejected. Your guest will see your note.'}
				{/if}
			</p>
			{#if items.length}
				<p class="lede">
					{items.length}
					{items.length === 1 ? 'photo is' : 'photos are'} waiting. Approve the ones that look done so
					your guest gets their cash back.
				</p>
				{#each items as item (item.id)}
					<div class="entry">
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
					</div>
				{/each}
			{:else}
				<p class="lede">Nothing is waiting for you. Nice and tidy.</p>
			{/if}
			<Button variant="secondary" size="md" href={resolve('/hosting/payouts')}>Payouts</Button>
		</main>
	</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.screen {
		max-width: 560px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px max(24px, env(safe-area-inset-bottom));
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h1 {
		margin: 4px 0 0;
		font-size: 36px;
		line-height: 1;
	}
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
	.entry {
		display: flex;
		flex-direction: column;
		gap: 8px;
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
</style>
