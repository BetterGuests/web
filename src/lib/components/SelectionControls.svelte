<script lang="ts">
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		active: boolean;
		count: number;
		total: number;
		ontoggle: () => void;
		onall: () => void;
		ondelete: () => void;
		idleLabel?: string;
	}

	let { active, count, total, ontoggle, onall, ondelete, idleLabel = 'Select' }: Props = $props();
</script>

<div class="controls">
	{#if active}
		<Button variant="ghost" size="sm" onclick={onall}>
			{count === total ? 'Clear' : 'Select all'}
		</Button>
		<Button variant="danger" size="sm" disabled={count === 0} onclick={ondelete}>
			{count ? `Delete ${count}` : 'Delete'}
		</Button>
	{/if}
	<Button variant="secondary" size="sm" aria-pressed={active} onclick={ontoggle}>
		{active ? 'Done' : idleLabel}
	</Button>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
