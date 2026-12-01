<script lang="ts">
	import {
		DEFAULT_FILTERS,
		FILTER_AMENITIES,
		STAY_TYPES,
		amenityLabel,
		toggledAmenity
	} from '#lib/stays/stayFilters.ts';
	import { formatUsd } from '#lib/stays/stayPricing.ts';
	import { smartSearchFlag } from '#lib/stays/smartSearchFlag.svelte.ts';
	import type { StayFilters, StayTypeFilter } from '#lib/stays/types.ts';

	interface Props {
		filters: StayFilters;
	}

	let { filters }: Props = $props();

	const TYPE_CHIPS = STAY_TYPES.filter((type) => type !== 'Any');

	const extraAmenities = $derived(
		filters.amenities.filter((key) => !FILTER_AMENITIES.some((option) => option.key === key))
	);
	const priceLabel = $derived.by(() => {
		const { minNightly, maxNightly } = filters;
		const hasMax = maxNightly < DEFAULT_FILTERS.maxNightly;
		if (minNightly && hasMax) return `${formatUsd(minNightly)} – ${formatUsd(maxNightly)} a night`;
		if (hasMax) return `Under ${formatUsd(maxNightly)} a night`;
		return minNightly ? `Over ${formatUsd(minNightly)} a night` : '';
	});

	function clearPrice() {
		filters.minNightly = DEFAULT_FILTERS.minNightly;
		filters.maxNightly = DEFAULT_FILTERS.maxNightly;
	}

	function toggleType(type: StayTypeFilter) {
		filters.type = filters.type === type ? 'Any' : type;
	}
</script>

<div class="chips" role="group" aria-label="Quick filters">
	{#if smartSearchFlag.on && filters.guests > DEFAULT_FILTERS.guests}
		<button
			type="button"
			aria-pressed="true"
			onclick={() => {
				filters.guests = DEFAULT_FILTERS.guests;
			}}
		>
			{filters.guests}+ guests
		</button>
	{/if}
	{#if smartSearchFlag.on && priceLabel}
		<button type="button" aria-pressed="true" onclick={clearPrice}>{priceLabel}</button>
	{/if}
	{#if filters.propertyType !== 'Any'}
		<button
			type="button"
			aria-pressed="true"
			onclick={() => {
				filters.propertyType = 'Any';
			}}
		>
			{filters.propertyType}
		</button>
	{/if}
	{#each extraAmenities as key (key)}
		<button
			type="button"
			aria-pressed="true"
			onclick={() => {
				filters.amenities = toggledAmenity(filters.amenities, key);
			}}
		>
			{amenityLabel(key)}
		</button>
	{/each}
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
