<script lang="ts">
	import '#lib/stays/message-chip.css';
	import Icon from '#lib/components/Icon.svelte';
	import { iconFor } from '#lib/stays/autoMessageIdeas.ts';
	import { triggerLabel, type AutoMessageDraft } from '#lib/stays/autoMessages.ts';
	import { segmentsOf, toChipText } from '#lib/stays/messageChips.ts';

	interface Props {
		message: AutoMessageDraft;
		status: 'On' | 'Off';
		onclick: () => void;
	}

	let { message, status, onclick }: Props = $props();

	const words = $derived(segmentsOf(toChipText(message.body)));
</script>

<button type="button" class="card" aria-haspopup="dialog" {onclick}>
	<span class="top">
		<span class="badge"><Icon name={iconFor(message)} size={18} /></span>
		<span class="flags">
			{#if message.private}
				<span>Private</span>
			{/if}
			<span class="status" class:on={status === 'On'}>{status}</span>
		</span>
	</span>
	<span class="name">{message.name}</span>
	<span class="when">{triggerLabel(message.trigger)}</span>
	<span class="words">
		{#each words as segment, index (index)}{#if segment.kind === 'text'}{segment.text}{:else}<span
					class="bg-detail-chip"
					><Icon name={segment.detail.icon} size={14} />{segment.detail.label}</span
				>{/if}{/each}
	</span>
</button>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 6px;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		min-height: 200px;
		padding: var(--bg-card-pad);
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.card:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.badge {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.flags {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.status {
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-weight: 600;
	}
	.status.on {
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.name {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.when {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.words {
		display: -webkit-box;
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.9;
		overflow-wrap: anywhere;
		white-space: pre-line;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
</style>
