<script lang="ts">
	import type { ProofLine } from '#lib/stays/siteBookings.ts';

	let { lines }: { lines: readonly ProofLine[] } = $props();
</script>

<dl>
	{#each lines as line (line.label)}
		<div>
			<dt>{line.label}</dt>
			<dd>{line.value}</dd>
		</div>
	{/each}
</dl>

<style>
	dl {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		font-size: 15px;
		line-height: 1.4;
	}
	div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	dt {
		flex-shrink: 0;
		color: var(--bg-ink-2);
	}
	dd {
		min-width: 0;
		margin: 0;
		text-align: right;
		overflow-wrap: anywhere;
	}
</style>
