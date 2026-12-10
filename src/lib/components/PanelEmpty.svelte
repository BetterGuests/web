<script lang="ts">
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		image: string;
		message: string;
		actionLabel?: string;
		onaction?: () => void;
	}

	let { image, message, actionLabel, onaction }: Props = $props();
</script>

<div class="empty">
	<img class="art" src={image} alt="" width="96" height="96" draggable="false" />
	<p>{message}</p>
	{#if actionLabel}
		<Button variant="secondary" size="md" onclick={onaction}>{actionLabel}</Button>
	{/if}
</div>

<style>
	.empty {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		box-sizing: border-box;
		min-height: 220px;
		padding: 24px 16px;
		text-align: center;
	}
	.art {
		width: 96px;
		height: 96px;
		object-fit: contain;
		mix-blend-mode: multiply;
		user-select: none;
	}
	p {
		margin: 0;
		max-width: 28ch;
		color: var(--bg-ink-2);
		font-family: var(--bg-sans);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .art {
			mix-blend-mode: normal;
		}
	}
	:global(:root[data-theme='dark']) .art {
		mix-blend-mode: normal;
	}
</style>
