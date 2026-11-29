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
	<Avatar name={conversation.counterpartyName} src={conversation.counterpartyAvatarUrl} size="md" />
{/if}

<style>
	.stack {
		position: relative;
		flex: 0 0 auto;
		width: 60px;
		height: 60px;
	}
	.cover {
		display: block;
		width: 52px;
		height: 52px;
		border-radius: 14px;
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
		width: 30px;
		height: 30px;
		font-size: 14px;
	}
</style>
