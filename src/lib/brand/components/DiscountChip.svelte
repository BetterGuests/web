<script lang="ts">
	interface Props {
		label: string;
		clearOfSave?: boolean;
	}

	let { label, clearOfSave = false }: Props = $props();
</script>

<span class="discount" class:clear-of-save={clearOfSave}>{label}</span>

<style>
	.discount {
		position: absolute;
		top: 12px;
		right: 12px;
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		height: 24px;
		padding: 0 9px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: var(--bg-ink);
		font-size: 11px;
		font-weight: 600;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.clear-of-save {
		right: 46px;
	}
</style>
