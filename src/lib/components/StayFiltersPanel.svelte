<script lang="ts">
	import Button from '#lib/brand/components/Button.svelte';
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import {
		DEFAULT_FILTERS,
		DEFAULT_MAX_NIGHTLY,
		FILTER_AMENITIES,
		STAY_TYPES,
		toggledAmenity
	} from '#lib/stays/stayFilters.ts';
	import { nightlyPrice } from '#lib/stays/stayPricing.ts';
	import type { Stay, StayFilters } from '#lib/stays/types.ts';

	interface Props {
		filters: StayFilters;
		stays: readonly Stay[];
		count: number;
		onclose: () => void;
	}

	let { filters, stays, count, onclose }: Props = $props();

	const TITLE_HIDDEN_AFTER = 44;
	let titleScrolledAway = $state(false);

	const PRICE_STEP = 50;
	const MAX_GUESTS = 12;
	const HISTOGRAM_BINS = DEFAULT_MAX_NIGHTLY / PRICE_STEP;

	const histogram = $derived.by(() => {
		const counts = Array.from({ length: HISTOGRAM_BINS }, () => 0);
		for (const stay of stays) {
			const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(nightlyPrice(stay) / PRICE_STEP));
			counts[bin] = (counts[bin] ?? 0) + 1;
		}
		const peak = Math.max(1, ...counts);
		return counts.map((value, index) => ({
			height: value ? Math.max(12, (value / peak) * 100) : 4,
			inRange:
				index * PRICE_STEP >= filters.minNightly && (index + 1) * PRICE_STEP <= filters.maxNightly
		}));
	});

	function setMin(value: number) {
		filters.minNightly = Math.min(value, filters.maxNightly - PRICE_STEP);
	}
	function setMax(value: number) {
		filters.maxNightly = Math.max(value, filters.minNightly + PRICE_STEP);
	}
	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}
	function toggleAmenity(amenity: string) {
		filters.amenities = toggledAmenity(filters.amenities, amenity);
	}
</script>

<section class="filter-panel" aria-labelledby="filters-title">
	<header class="dialog-head" class:scrolled={titleScrolledAway}>
		<span class="dialog-title" aria-hidden="true">Filters</span>
		<div class="dismiss">
			<CloseButton tone="bare" label="Close filters" onclick={onclose} />
		</div>
	</header>

	<div
		class="dialog-body"
		onscroll={(event) => {
			titleScrolledAway = event.currentTarget.scrollTop > TITLE_HIDDEN_AFTER;
		}}
	>
		<h2 id="filters-title" class="page-title">Filters</h2>
		<section class="group" style:--i={0} aria-labelledby="recommended-title">
			<h3 id="recommended-title" class="group-title">Stay options</h3>
			<div class="tiles">
				{#each FILTER_AMENITIES as option (option.key)}
					<button
						type="button"
						class="tile"
						aria-pressed={filters.amenities.includes(option.key)}
						onclick={() => {
							toggleAmenity(option.key);
						}}
					>
						<span class="tile-art">
							{#if option.image}
								<img src={option.image} alt="" width="72" height="72" />
							{/if}
						</span>
						<span class="tile-label">{option.label}</span>
					</button>
				{/each}
			</div>
		</section>

		<section class="group" style:--i={1} aria-labelledby="type-title">
			<h3 id="type-title" class="group-title">Type of place</h3>
			<div class="segmented" role="group" aria-label="Type of place">
				{#each STAY_TYPES as option (option)}
					<button
						type="button"
						aria-pressed={filters.type === option}
						onclick={() => (filters.type = option)}
					>
						{option === 'Unique stay' ? 'Unique' : option}
					</button>
				{/each}
			</div>
		</section>

		<section class="group" style:--i={2} aria-labelledby="price-title">
			<h3 id="price-title" class="group-title">Price per night</h3>
			<div class="chart" aria-hidden="true">
				{#each histogram as bar, index (index)}
					<span class="hist-bar" class:in-range={bar.inRange} style:height="{bar.height}%"></span>
				{/each}
			</div>
			<div class="range">
				<span class="range-track"></span>
				<span
					class="range-fill"
					style:left="{(filters.minNightly / DEFAULT_MAX_NIGHTLY) * 100}%"
					style:right="{100 - (filters.maxNightly / DEFAULT_MAX_NIGHTLY) * 100}%"
				></span>
				<input
					type="range"
					aria-label="Minimum nightly price"
					min="0"
					max={DEFAULT_MAX_NIGHTLY}
					step={PRICE_STEP}
					value={filters.minNightly}
					oninput={(event) => {
						setMin(event.currentTarget.valueAsNumber);
					}}
				/>
				<input
					type="range"
					aria-label="Maximum nightly price"
					min="0"
					max={DEFAULT_MAX_NIGHTLY}
					step={PRICE_STEP}
					value={filters.maxNightly}
					oninput={(event) => {
						setMax(event.currentTarget.valueAsNumber);
					}}
				/>
			</div>
			<div class="price-boxes">
				<label class="price-box">
					<span class="price-box-label">Minimum</span>
					<span class="price-field">
						<span aria-hidden="true">$</span>
						<input
							type="number"
							inputmode="numeric"
							min="0"
							max={DEFAULT_MAX_NIGHTLY}
							step={PRICE_STEP}
							value={filters.minNightly}
							onchange={(event) => {
								setMin(event.currentTarget.valueAsNumber || 0);
							}}
						/>
					</span>
				</label>
				<label class="price-box end">
					<span class="price-box-label">Maximum</span>
					<span class="price-field">
						<span aria-hidden="true">$</span>
						<input
							type="number"
							inputmode="numeric"
							min="0"
							max={DEFAULT_MAX_NIGHTLY}
							step={PRICE_STEP}
							value={filters.maxNightly}
							onchange={(event) => {
								setMax(event.currentTarget.valueAsNumber || DEFAULT_MAX_NIGHTLY);
							}}
						/>
					</span>
				</label>
			</div>
		</section>

		<section class="group" style:--i={3} aria-labelledby="guests-title">
			<h3 id="guests-title" class="group-title">Guests</h3>
			<div class="stepper">
				<span class="stepper-label"><Icon name="guests" size={20} /> At least</span>
				<div class="stepper-controls">
					<button
						type="button"
						aria-label="Fewer guests"
						disabled={filters.guests <= 1}
						onclick={() => (filters.guests -= 1)}>−</button
					>
					<span class="stepper-value" aria-live="polite">{filters.guests}</span>
					<button
						type="button"
						aria-label="More guests"
						disabled={filters.guests >= MAX_GUESTS}
						onclick={() => (filters.guests += 1)}>+</button
					>
				</div>
			</div>
		</section>
	</div>

	<footer class="dialog-foot">
		<button type="button" class="clear-all" onclick={clearFilters}>Clear all</button>
		<Button onclick={onclose}>
			Show {count}
			{count === 1 ? 'stay' : 'stays'}
		</Button>
	</footer>
</section>

<style>
	.filter-panel {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		background: var(--bg-card);
		color: var(--bg-ink);
		overflow: hidden;
	}
	.dialog-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64px;
		padding: 0 64px;
		flex-shrink: 0;
		transition: box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	.dialog-head.scrolled {
		box-shadow: 0 1px 0 var(--bg-hairline);
	}
	.dismiss {
		position: absolute;
		top: 10px;
		right: 16px;
	}
	.dialog-title {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
		letter-spacing: -0.03em;
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity var(--bg-hover-time) var(--bg-hover-ease),
			transform var(--bg-hover-time) var(--bg-hover-ease);
	}
	.scrolled .dialog-title {
		opacity: 1;
		transform: none;
	}
	.page-title {
		margin: 0;
		padding-top: 4px;
		font-family: var(--bg-sans);
		font-size: 28px;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.04em;
	}
	.dialog-body {
		flex: 1;
		padding: 0 32px;
		overflow-x: hidden;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	.dialog-body::-webkit-scrollbar {
		width: 4px;
	}
	.dialog-body::-webkit-scrollbar-track,
	.dialog-body::-webkit-scrollbar-button {
		display: none;
	}
	.dialog-body::-webkit-scrollbar-thumb {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.group {
		padding: 28px 0;
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.group:first-of-type {
		box-shadow: none;
	}
	.group-title {
		margin: 0 0 20px;
		font-family: var(--bg-sans);
		font-size: 16px;
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		cursor: pointer;
	}
	.tile-art {
		display: grid;
		place-items: center;
		width: 100%;
		aspect-ratio: 1 / 0.95;
		border-radius: var(--bg-radius-input);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		transition:
			box-shadow var(--bg-hover-time) var(--bg-hover-ease),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.tile-art img {
		width: 72px;
		height: 72px;
		object-fit: contain;
	}
	.tile:hover .tile-art {
		background: var(--bg-sunken);
	}
	.tile[aria-pressed='true'] .tile-art {
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 2px var(--bg-primary);
	}
	.tile:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-input);
	}
	.tile-label {
		font-size: 14px;
		font-weight: 500;
		text-align: center;
	}
	.segmented {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
	}
	.segmented button {
		height: 48px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.segmented button:hover {
		background: var(--bg-sunken);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.chart {
		display: flex;
		align-items: flex-end;
		gap: 3px;
		height: 72px;
		padding: 0 14px;
	}
	.hist-bar {
		flex: 1;
		border-radius: 3px 3px 0 0;
		background: var(--bg-clear);
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.hist-bar.in-range {
		background: var(--bg-accent);
	}
	.range {
		position: relative;
		height: 28px;
		margin: -13px 0 24px;
	}
	.range-track,
	.range-fill {
		position: absolute;
		top: 13px;
		height: 2px;
		border-radius: var(--bg-radius-pill);
	}
	.range-track {
		left: 0;
		right: 0;
		background: var(--bg-clear);
	}
	.range-fill {
		background: var(--bg-accent);
	}
	.range input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 28px;
		margin: 0;
		background: transparent;
		pointer-events: none;
		-webkit-appearance: none;
		appearance: none;
	}
	.range input::-webkit-slider-runnable-track {
		background: transparent;
	}
	.range input::-moz-range-track {
		background: transparent;
	}
	.range input::-webkit-slider-thumb {
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px var(--bg-secondary-border-hover),
			var(--bg-shadow-raised);
		pointer-events: auto;
		cursor: grab;
		-webkit-appearance: none;
		appearance: none;
	}
	.range input::-moz-range-thumb {
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px var(--bg-secondary-border-hover),
			var(--bg-shadow-raised);
		pointer-events: auto;
		cursor: grab;
	}
	.range input:focus-visible::-webkit-slider-thumb {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.range input:focus-visible::-moz-range-thumb {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.price-boxes {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}
	.price-box {
		display: flex;
		flex: 0 1 168px;
		flex-direction: column;
		min-width: 0;
		gap: 8px;
	}
	.price-box.end {
		align-items: flex-end;
	}
	.price-box-label {
		color: var(--bg-ink-2);
		font-size: 15px;
		font-weight: 500;
	}
	.price-field {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		box-sizing: border-box;
		width: 100%;
		height: 56px;
		padding: 0 20px;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		font-size: 16px;
		font-variant-numeric: tabular-nums;
	}
	.price-field input {
		width: 100%;
		text-align: left;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.price-field input::-webkit-inner-spin-button,
	.price-field input::-webkit-outer-spin-button {
		display: none;
	}
	.price-field:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.price-field input:focus {
		outline: none;
	}
	.stepper {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.stepper-label {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 16px;
	}
	.stepper-controls {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.stepper-controls button {
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		color: var(--bg-ink);
		font: inherit;
		font-size: 20px;
		line-height: 1;
		cursor: pointer;
	}
	.stepper-controls button:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.stepper-value {
		min-width: 24px;
		font-size: 16px;
		font-weight: 500;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.dialog-foot {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		padding: 16px 32px;
		background: var(--bg-card);
		box-shadow:
			0 -1px 0 var(--bg-hairline),
			0 -8px 24px -4px rgba(31, 27, 22, 0.16);
	}
	.clear-all {
		height: 56px;
		margin-left: -16px;
		padding: 0 16px;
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
	.segmented button:focus-visible,
	.stepper-controls button:focus-visible,
	.clear-all:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (max-width: 720px) {
		.dismiss {
			right: 12px;
		}
		.dialog-body {
			padding: 0 20px;
		}
		.tiles {
			display: flex;
			margin: 0 -20px;
			padding: 2px 20px 4px;
			overflow-x: auto;
			scroll-snap-type: x proximity;
			scroll-padding: 0 20px;
			scrollbar-width: none;
		}
		.tiles::-webkit-scrollbar {
			display: none;
		}
		.tile {
			flex: 0 0 140px;
			scroll-snap-align: start;
		}
		.dialog-foot {
			padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
		}
		.segmented button {
			font-size: 13px;
		}
	}
	@keyframes group-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.group {
			animation: group-in 420ms var(--bg-card-ease) both;
			animation-delay: calc(140ms + var(--i, 0) * 60ms);
		}
	}
</style>
