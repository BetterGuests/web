<script lang="ts">
	import { getConversationGuestReviews } from '#lib/api/reviews.ts';
	import { Avatar, Button, Skeleton } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { ReviewList } from '#lib/trips/types.ts';

	interface Props {
		open: boolean;
		conversationId: string;
		name: string;
		avatarUrl?: string;
	}

	let { open = $bindable(false), conversationId, name, avatarUrl }: Props = $props();

	let found = $state.raw<ReviewList | null>(null);
	let failed = $state(false);

	async function load(wanted: string) {
		failed = false;
		try {
			const list = await getConversationGuestReviews(wanted);
			if (wanted === conversationId) found = list;
		} catch {
			if (wanted === conversationId) failed = true;
		}
	}

	$effect(() => {
		if (open) void load(conversationId);
	});
</script>

<Modal bind:open title="Guest profile" narrow>
	<div class="profile">
		<header>
			<Avatar {name} src={avatarUrl} size="lg" />
			<h3>{name}</h3>
			{#if found && found.count > 0}
				<p class="rating">
					★ {found.average.toFixed(1)} · {found.count}
					{found.count === 1 ? 'host review' : 'host reviews'}
				</p>
			{/if}
		</header>
		{#if found}
			{#if found.reviews.length === 0}
				<p class="note">No reviews from hosts yet.</p>
			{:else}
				<ul aria-label="What hosts say about {name}">
					{#each found.reviews as review (review.id)}
						<li><ReviewCard {review} /></li>
					{/each}
				</ul>
			{/if}
		{:else if failed}
			<div class="problem" role="alert">
				<p class="note">We could not load the reviews.</p>
				<Button variant="secondary" size="md" onclick={() => void load(conversationId)}>
					Try again
				</Button>
			</div>
		{:else}
			<div aria-busy="true" aria-label="Loading reviews">
				<Skeleton width="100%" height="96px" radius="12px" />
			</div>
		{/if}
	</div>
</Modal>

<style>
	.profile {
		display: flex;
		flex-direction: column;
		gap: 28px;
	}
	header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		text-align: center;
	}
	h3 {
		margin: 0;
		font-size: 24px;
		font-weight: 500;
		letter-spacing: -0.04em;
		overflow-wrap: anywhere;
	}
	.rating,
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.note {
		text-align: center;
	}
	.problem {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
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
