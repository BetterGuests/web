<script lang="ts">
	import { triggerLabel, type AutoMessageDraft } from '#lib/stays/autoMessages.ts';

	interface Props {
		message: AutoMessageDraft;
		status: 'On' | 'Off' | 'Suggested';
		selected: boolean;
		onclick: () => void;
	}

	let { message, status, selected, onclick }: Props = $props();
</script>

<button
	type="button"
	class="card"
	class:selected
	class:suggested={status === 'Suggested'}
	aria-pressed={selected}
	{onclick}
>
	<span class="top">
		<span class="status" class:on={status === 'On'}>{status}</span>
		{#if message.private}
			<span>Private</span>
		{/if}
	</span>
	<span class="name">{message.name}</span>
	<span class="when">{triggerLabel(message.trigger)}</span>
	<span class="words">{message.body}</span>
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
		padding: 16px;
		border: 0;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.suggested {
		border: 1.5px dashed color-mix(in srgb, var(--bg-ink) 22%, transparent);
		background: none;
		box-shadow: none;
	}
	.selected {
		box-shadow: inset 0 0 0 2px var(--bg-ink);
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
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-line;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
</style>
