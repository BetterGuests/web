<script lang="ts">
	import type { Conversation } from '#lib/api/messages.ts';
	import { Avatar } from '#lib/brand/index.ts';
	import { stayCover } from '#lib/messages/stayCovers.svelte.ts';

	let { conversation }: { conversation: Conversation } = $props();

	const cover = $derived(stayCover(conversation.listingId));
</script>

{#if cover}
	<span class="stack" aria-hidden="true">
		<img class="cover" src={cover.url} alt="" draggable="false" />
		<span class="face">
			<Avatar
				name={conversation.counterpartyName}
				src={conversation.counterpartyAvatarUrl}
				size="sm"
			/>
		</span>
	</span>
{:else}
	<span class="stack solo" aria-hidden="true">
		<Avatar
			name={conversation.counterpartyName}
			src={conversation.counterpartyAvatarUrl}
			size="sm"
		/>
	</span>
{/if}

<style>
	.stack {
		position: relative;
		flex: 0 0 auto;
		width: 52px;
		height: 52px;
	}
	.solo {
		display: grid;
		place-items: center;
	}
	.cover {
		display: block;
		width: 44px;
		height: 44px;
		border-radius: 10px;
		object-fit: cover;
		background: var(--bg-sunken);
	}
	.face {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		border-radius: var(--bg-radius-pill);
		box-shadow: 0 0 0 2px var(--row-surface, var(--bg-card));
	}
	.face :global(.bg-avatar) {
		width: 28px;
		height: 28px;
		font-size: 13px;
	}
</style>
