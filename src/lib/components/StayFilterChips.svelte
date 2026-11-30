<script lang="ts">
	import { FILTER_AMENITIES, STAY_TYPES, toggledAmenity } from '#lib/stays/stayFilters.ts';
	import type { StayFilters, StayTypeFilter } from '#lib/stays/types.ts';

	interface Props {
		filters: StayFilters;
	}

	let { filters }: Props = $props();

	const TYPE_CHIPS = STAY_TYPES.filter((type) => type !== 'Any');

	function toggleType(type: StayTypeFilter) {
		filters.type = filters.type === type ? 'Any' : type;
	}
</script>

<div class="chips" role="group" aria-label="Quick filters">
	{#each FILTER_AMENITIES as option (option.key)}
		<button
			type="button"
			aria-pressed={filters.amenities.includes(option.key)}
			onclick={() => {
				filters.amenities = toggledAmenity(filters.amenities, option.key);
			}}
		>
			{option.label}
		</button>
	{/each}
	{#each TYPE_CHIPS as type (type)}
		<button
			type="button"
			aria-pressed={filters.type === type}
			onclick={() => {
				toggleType(type);
			}}
		>
			{type}
		</button>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		gap: 8px;
		padding: 0 12px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}
	.chips::-webkit-scrollbar {
		display: none;
	}
	button {
		flex: 0 0 auto;
		height: 40px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	button[aria-pressed='true'] {
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 2px var(--bg-ink);
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
	}
</style>
