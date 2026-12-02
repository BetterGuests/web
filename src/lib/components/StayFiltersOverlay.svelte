<script lang="ts">
	import Button from '#lib/brand/components/Button.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import StayFiltersPanel from '#lib/components/StayFiltersPanel.svelte';
	import { DEFAULT_FILTERS } from '#lib/stays/stayFilters.ts';
	import type { Stay, StayFilters } from '#lib/stays/types.ts';

	interface Props {
		open: boolean;
		filters: StayFilters;
		stays: readonly Stay[];
		count: number;
	}

	let { open = $bindable(), filters, stays, count }: Props = $props();

	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}
</script>

<Modal bind:open title="Filters" sheet>
	<StayFiltersPanel {filters} {stays} />
	{#snippet footer()}
		<div class="actions">
			<button type="button" class="clear-all" onclick={clearFilters}>Clear all</button>
			<Button
				onclick={() => {
					open = false;
				}}
			>
				Show {count}
				{count === 1 ? 'stay' : 'stays'}
			</Button>
		</div>
	{/snippet}
</Modal>

<style>
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.clear-all {
		height: 48px;
		padding: 0 16px;
		margin-left: -16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.clear-all:hover {
		background: var(--bg-sunken);
	}
	.clear-all:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
