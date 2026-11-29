<script lang="ts">
	import { fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { motionMs } from '#lib/ui/motion.ts';
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import { debounce } from '#lib/ui/debounce.ts';
	import { CITY_PLACES, artFor } from '#lib/stays/cityArt.ts';
	import { loadRecentSearches } from '#lib/stays/recentSearches.ts';
	import { FLEX_OPTIONS, GUEST_KINDS, STAY_LENGTHS } from '#lib/stays/search.svelte.ts';
	import { MONTH_TILES } from '#lib/stays/calendar.ts';
	import type { CityArt, Search, SearchPanel } from '#lib/stays/types.ts';

	const WHO_DELAY_MS = 500;
	const MAX_DROPDOWN_ITEMS = 6;
	const MAX_RECENTS = 4;
	const SEARCH_TYPED_ART: CityArt = {
		tint: 'coral',
		icon: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4.2-4.2'
	};

	interface Props {
		search: Search;
		embedded?: boolean;
		section?: SearchPanel | null;
		formId?: string;
	}

	let { search, embedded = false, section = null, formId }: Props = $props();

	let whoTimer: ReturnType<typeof setTimeout> | undefined;

	function openWhoSoon() {
		clearTimeout(whoTimer);
		whoTimer = setTimeout(() => {
			if (search.state.open === 'when') search.openPanel('who');
		}, WHO_DELAY_MS);
	}

	$effect(() => () => {
		clearTimeout(whoTimer);
	});

	const PLACES = CITY_PLACES;
	const recents = $state(loadRecentSearches());

	const criteria = $derived(search.state);
	const current = $derived(embedded ? section : criteria.open);
	let query = $state('');
	const commitQuery = debounce((value: string) => {
		query = value;
	});
	$effect(() => {
		commitQuery(criteria.where);
		return commitQuery.cancel;
	});
	const shownRecents = $derived(query ? [] : recents.slice(0, MAX_RECENTS));
	const visiblePlaces = $derived(
		(query
			? PLACES.filter((place) => place.value.toLowerCase().includes(query.toLowerCase()))
			: PLACES
		).slice(0, MAX_DROPDOWN_ITEMS - shownRecents.length)
	);
	const typedWhere = $derived(criteria.where.trim());
	const typedIsSuggestion = $derived(
		PLACES.some((place) => place.value.toLowerCase() === typedWhere.toLowerCase())
	);
	const offerTypedSearch = $derived(typedWhere !== '' && !typedIsSuggestion);
</script>

{#snippet tile(art: CityArt)}
	<span class="icon-tile {art.tint}">
		<svg
			width="30"
			height="30"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d={art.icon} pathLength="1" />
		</svg>
	</span>
{/snippet}

{#snippet body()}
	{#if current === 'where'}
		{#if offerTypedSearch}
			<ul class="places">
				<li style:--i={0}>
					<button type="submit" form={formId} class="place">
						{@render tile(SEARCH_TYPED_ART)}
						<span class="place-text">
							<span class="place-name">Search “{typedWhere}”</span>
							<span class="place-hint">See every stay that matches</span>
						</span>
					</button>
				</li>
			</ul>
		{/if}
		{#if shownRecents.length}
			<span class="suggested">Recent searches</span>
			<ul class="places">
				{#each shownRecents as recent, index (recent.where)}
					<li style:--i={index}>
						<button
							type="button"
							class="place"
							onclick={() => {
								search.pickPlace(recent.where);
							}}
						>
							{@render tile(artFor(recent.where))}
							<span class="place-text">
								<span class="place-name">{recent.where}</span>
								<span class="place-hint">{recent.when ? `From ${recent.when}` : 'Anytime'}</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		{#if visiblePlaces.length}
			<span class="suggested">Suggested destinations</span>
		{/if}
		{#if visiblePlaces.length || !offerTypedSearch}
			<ul class="places">
				{#each visiblePlaces as place, index (place.label)}
					<li style:--i={index}>
						<button
							type="button"
							class="place"
							class:on={!!criteria.where && criteria.where === place.value}
							onclick={() => {
								search.pickPlace(place.value);
							}}
						>
							{@render tile(place)}
							<span class="place-text">
								<span class="place-name">{place.label}</span>
							</span>
						</button>
					</li>
				{:else}
					<li class="empty">No matching cities</li>
				{/each}
			</ul>
		{/if}
	{:else if current === 'when'}
		<div class="seg" role="group" aria-label="Date mode">
			<button
				type="button"
				class:on={criteria.dateMode === 'dates'}
				aria-pressed={criteria.dateMode === 'dates'}
				onclick={() => (criteria.dateMode = 'dates')}>Dates</button
			>
			<button
				type="button"
				class:on={criteria.dateMode === 'flex'}
				aria-pressed={criteria.dateMode === 'flex'}
				onclick={() => (criteria.dateMode = 'flex')}>Flexible</button
			>
		</div>

		{#if criteria.dateMode === 'dates'}
			<RangeCalendar
				bind:start={criteria.start}
				bind:end={criteria.end}
				stacked={embedded}
				oncomplete={openWhoSoon}
			/>
			<div class="flex-row" class:chips-bar={embedded} role="group" aria-label="Date flexibility">
				{#each FLEX_OPTIONS as option (option.value)}
					<button
						type="button"
						class="chip"
						class:on={criteria.flex === option.value}
						aria-pressed={criteria.flex === option.value}
						onclick={() => (criteria.flex = option.value)}>{option.label}</button
					>
				{/each}
			</div>
		{:else}
			<div class="flexible">
				<div class="block">
					<span class="block-title">Stay for a</span>
					<div class="flex-row center">
						{#each STAY_LENGTHS as length (length.value)}
							<button
								type="button"
								class="chip"
								class:on={criteria.stayLength === length.value}
								aria-pressed={criteria.stayLength === length.value}
								onclick={() => (criteria.stayLength = length.value)}>{length.label}</button
							>
						{/each}
					</div>
				</div>
				<div class="block">
					<span class="block-title">Go any time in</span>
					<div class="month-tiles">
						{#each MONTH_TILES as tile (tile.index)}
							<button
								type="button"
								class="tile"
								class:on={criteria.anyMonths.includes(tile.index)}
								aria-pressed={criteria.anyMonths.includes(tile.index)}
								onclick={() => {
									search.toggleMonth(tile.index);
								}}
							>
								<svg
									width="22"
									height="22"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.7"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									><rect x="3.5" y="5" width="17" height="15" rx="3" /><path
										d="M3.5 10h17M8 3v4M16 3v4"
									/></svg
								>
								{tile.label}
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/if}
	{:else}
		<ul class="people">
			{#each GUEST_KINDS as kind, index (kind.key)}
				<li class="person" style:--i={index}>
					<div class="person-text">
						<span class="person-label">{kind.label}</span>
						<span class="person-hint">{kind.hint}</span>
					</div>
					<div class="stepper">
						<button
							type="button"
							class="round"
							aria-label={`Fewer ${kind.label.toLowerCase()}`}
							disabled={criteria.guests[kind.key] <= kind.min}
							onclick={() => {
								search.stepGuests(kind.key, -1);
							}}
						>
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								aria-hidden="true"><path d="M5 12h14" /></svg
							>
						</button>
						{#key criteria.guests[kind.key]}
							<span class="count" aria-live="polite">{criteria.guests[kind.key]}</span>
						{/key}
						<button
							type="button"
							class="round"
							aria-label={`More ${kind.label.toLowerCase()}`}
							onclick={() => {
								search.stepGuests(kind.key, 1);
							}}
						>
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg
							>
						</button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#if embedded}
	<div class="inner embedded">
		{@render body()}
	</div>
{:else if criteria.open}
	<div
		class="panel {criteria.open}"
		role="dialog"
		aria-label={`Choose ${criteria.open}`}
		out:fade={{ duration: motionMs(140) }}
	>
		{#key criteria.open}
			<div class="inner" in:fade={{ duration: motionMs(220), easing: cubicOut }}>
				{@render body()}
			</div>
		{/key}
	</div>
{/if}

<style>
	.panel {
		position: absolute;
		top: calc(100% + 12px);
		z-index: 30;
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
		max-width: calc(100vw - 32px);
		padding: 24px 16px;
		border-radius: 32px;
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.02),
			0 6px 16px rgba(0, 0, 0, 0.12),
			0 24px 48px -16px rgba(0, 0, 0, 0.22);
		color: var(--bg-ink);
		text-align: left;
	}
	.panel.where {
		left: 0;
		translate: 0 0;
		width: 440px;
	}
	.panel.where .places {
		padding: 0;
	}
	.panel.when {
		left: 50%;
		width: 760px;
		translate: -50% 0;
	}
	.panel.who {
		left: 100%;
		translate: -100% 0;
		width: 400px;
	}

	.suggested {
		flex: none;
		padding: 0 8px;
		color: var(--bg-ink-2);
		font-size: 17px;
		font-weight: 400;
	}
	.embedded .places {
		max-height: none;
		overflow: visible;
	}
	.places {
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-height: calc(6 * 72px + 5 * 4px);
		margin: 0;
		padding: 0 8px;
		overflow-y: auto;
		list-style: none;
		justify-items: start;
		overscroll-behavior: contain;
	}
	.empty {
		padding: 24px 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		text-align: center;
	}
	.place {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		display: flex;
		align-items: center;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		height: 72px;
		padding: 8px;
		border: 0;
		border-radius: 18px;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.place.on {
		background: var(--bg-sunken);
	}
	.icon-tile {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		border-radius: 14px;
	}
	.icon-tile.blue {
		background: #e8f0f8;
		color: #3f6fa6;
	}
	.icon-tile.coral {
		background: #fbece8;
		color: #d4543a;
	}
	.icon-tile.amber {
		background: #fbf1e3;
		color: #c98524;
	}
	.icon-tile.teal {
		background: #e3f3f1;
		color: #1f8a82;
	}
	.icon-tile.green {
		background: #e6f2e8;
		color: #2f7a3e;
	}
	.place-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.place-name {
		font-size: 16px;
		font-weight: 500;
	}
	.place-hint {
		color: var(--bg-ink-2);
		font-size: 15px;
	}

	.seg {
		display: flex;
		align-self: center;
		box-sizing: border-box;
		width: 320px;
		max-width: calc(100% - 48px);
		margin: 12px auto 16px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.panel .seg {
		margin: 0 auto;
	}
	.embedded .seg {
		margin-bottom: -10px;
	}
	.seg button {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		flex: 1;
		height: 40px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	.seg button.on {
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
	}

	.flex-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.flex-row.center {
		justify-content: center;
	}
	.chip {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		height: 44px;
		padding: 0 18px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}
	.chip.on {
		border-color: var(--bg-ink);
		box-shadow: inset 0 0 0 1px var(--bg-ink);
	}

	.flexible {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: 12px;
		align-items: center;
	}
	.block-title {
		font-size: 18px;
		font-weight: 500;
	}
	.month-tiles {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 10px;
		width: 100%;
	}
	.tile {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 88px;
		border: 1px solid var(--bg-hairline);
		border-radius: 20px;
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}
	.tile.on {
		border-color: var(--bg-ink);
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 1px var(--bg-ink);
	}

	.people {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.person {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.person:last-child {
		border-bottom: 0;
	}
	.panel .person:first-child {
		padding-top: 0;
	}
	.panel .person:last-child {
		padding-bottom: 0;
	}
	.person-text {
		display: flex;
		flex-direction: column;
	}
	.person-label {
		font-size: 16px;
		font-weight: 500;
	}
	.person-hint {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.count {
		width: 28px;
		font-size: 16px;
		font-weight: 500;
		text-align: center;
	}
	.round {
		transition:
			background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border: 1px solid var(--bg-hairline);
		border-radius: 50%;
		background: var(--bg-card);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.round:disabled {
		cursor: not-allowed;
		opacity: 0.35;
	}

	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (max-width: 800px) {
		.panel.where,
		.panel.when,
		.panel.who {
			left: 0;
			width: calc(100vw - 32px);
			translate: 0 0;
		}
		.month-tiles {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.panel {
			transform-origin: 50% 0;
			animation: bg-panel-in var(--spring-smooth-time) var(--spring-smooth) both;
		}
		.places li,
		.person {
			animation: bg-row-in 420ms var(--ease-out) both;
			animation-delay: calc(var(--i) * 45ms + 60ms);
		}
		.count {
			display: inline-block;
			animation: bg-bump var(--spring-bouncy-time) var(--spring-bouncy) both;
		}
		.icon-tile path {
			stroke-dasharray: 1 2;
			stroke-dashoffset: 0;
		}
		.place:hover .icon-tile path {
			animation: bg-draw-again 800ms cubic-bezier(0.33, 1, 0.68, 1) both;
		}
		.round:active:not(:disabled) {
			transform: scale(0.88);
			transition-duration: 80ms;
		}
		.round {
			transition-property: transform, background-color, border-color, opacity;
			transition-duration: var(--spring-bouncy-time), 180ms, 180ms, 180ms;
			transition-timing-function:
				var(--spring-bouncy), var(--ease-out), var(--ease-out), var(--ease-out);
		}
	}

	.place,
	.chip,
	.tile,
	.seg button {
		transition:
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out);
	}
	@media (hover: hover) {
		.place:hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
		.chip:hover,
		.tile:hover {
			border-color: var(--bg-ink);
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
		.round:hover:not(:disabled) {
			border-color: var(--bg-ink);
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
		.seg button:not(.on):hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
			color: var(--bg-ink);
		}
	}

	.inner {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.embedded {
		flex: 1 1 auto;
		min-height: 0;
	}
	.chips-bar {
		flex: none;
		flex-wrap: nowrap;
		margin: 0 -16px;
		padding: 16px 16px 8px;
		overflow-x: auto;
		border-top: 1px solid var(--bg-hairline);
		scrollbar-width: none;
	}
	.chips-bar::-webkit-scrollbar {
		display: none;
	}
	.chips-bar .chip {
		flex: none;
	}
</style>
