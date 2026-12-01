<script lang="ts">
	import Button from '#lib/brand/components/Button.svelte';
	import { fade } from 'svelte/transition';
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import { shareInterest } from '#lib/api/emailPreferences.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SearchPanel from '#lib/components/SearchPanel.svelte';
	import { recordSearch } from '#lib/stays/recentSearches.ts';
	import { wherePlaceholder } from '#lib/stays/smartSearch.ts';
	import { describesTrip, smartSearchFlag } from '#lib/stays/smartSearchFlag.svelte.ts';
	import { smartSearch } from '#lib/stays/smartSearch.svelte.ts';
	import type { Search, SearchPanel as PanelName } from '#lib/stays/types.ts';
	import { morph } from '#lib/ui/morph.ts';
	import { motionMs } from '#lib/ui/motion.ts';

	interface Props {
		search: Search;
		open: boolean;
		from: () => HTMLElement | undefined;
		onclosed?: () => void;
		onsearch?: (event: SubmitEvent) => void;
	}

	interface Section {
		key: PanelName;
		label: string;
		title: string;
	}

	const CARD_RADIUS_PX = 20;
	const SETTLE_DELAY_MS = 260;
	const SETTLE_MS = 240;
	const LEAVE_MS = 140;

	let { search, open, from, onclosed, onsearch }: Props = $props();

	const SECTIONS: [Section, ...Section[]] = [
		{ key: 'where', label: 'Where', title: 'Where?' },
		{ key: 'when', label: 'When', title: 'When’s your trip?' },
		{ key: 'who', label: 'Who', title: 'Who’s coming?' }
	];

	const criteria = $derived(search.state);
	let lastPanel: PanelName = 'where';
	const panel = $derived.by(() => {
		if (criteria.open) lastPanel = criteria.open;
		return lastPanel;
	});
	const active = $derived(SECTIONS.find((section) => section.key === panel) ?? SECTIONS[0]);

	let tabNodes = $state<Partial<Record<PanelName, HTMLButtonElement>>>({});
	let slider = $state({ left: 0, width: 0, visible: false, travel: false });
	let lastOpen: PanelName | null = null;
	let scroller = $state<HTMLDivElement>();
	let whereInput = $state<HTMLInputElement>();
	let canScrollMore = $state(false);

	function dependOn(...values: unknown[]): number {
		return values.length;
	}

	function measureScroll() {
		if (!scroller) {
			canScrollMore = false;
			return;
		}
		canScrollMore = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 4;
	}

	function scrollMore() {
		scroller?.scrollBy({ top: scroller.clientHeight * 0.85, behavior: 'smooth' });
	}

	$effect(() => {
		dependOn(criteria.open, criteria.where);
		const frame = requestAnimationFrame(measureScroll);
		return () => {
			cancelAnimationFrame(frame);
		};
	});

	$effect(() => {
		if (criteria.open === 'where') whereInput?.focus();
	});

	$effect(() => {
		const node = tabNodes[panel];
		if (!open) {
			lastOpen = null;
			return;
		}
		if (!node) {
			slider.visible = false;
			return;
		}
		slider = {
			left: node.offsetLeft,
			width: node.offsetWidth,
			visible: true,
			travel: lastOpen !== null
		};
		lastOpen = panel;
	});

	function submitSearch(event: SubmitEvent) {
		if (!describesTrip(criteria.where)) {
			recordSearch({ where: criteria.where, when: search.whenText });
			void shareInterest({ place: criteria.where });
		}
		onsearch?.(event);
	}
</script>

{#if open}
	<form
		class="sheet"
		aria-label="Search stays"
		method="GET"
		action="/map"
		data-search-host
		onsubmit={submitSearch}
	>
		<span
			class="veil"
			aria-hidden="true"
			in:fade|global={{ delay: motionMs(SETTLE_DELAY_MS), duration: motionMs(SETTLE_MS) }}
			out:fade|global={{ duration: motionMs(LEAVE_MS) }}
		></span>
		{#if active.key !== 'where'}
			<input type="hidden" name="where" value={criteria.where} />
		{/if}
		<input type="hidden" name="dates" value={search.whenText} />
		<input type="hidden" name="guests" value={search.whoText} />

		<div
			class="tabs"
			role="tablist"
			aria-label="Search sections"
			in:fade|global={{ delay: motionMs(SETTLE_DELAY_MS), duration: motionMs(SETTLE_MS) }}
			out:fade|global={{ duration: motionMs(LEAVE_MS) }}
		>
			<span
				class="slider"
				class:visible={slider.visible}
				class:travel={slider.travel}
				style:left="{slider.left}px"
				style:width="{slider.width}px"
				aria-hidden="true"
			></span>
			{#each SECTIONS as section (section.key)}
				<button
					type="button"
					role="tab"
					class="tab"
					class:on={panel === section.key}
					aria-selected={panel === section.key}
					bind:this={tabNodes[section.key]}
					onclick={() => {
						search.openPanel(section.key);
					}}
				>
					{#if panel === section.key}<Icon name="search" size="lh" />{/if}
					{section.label}
				</button>
			{/each}
		</div>

		<section
			class="card morph"
			aria-label={active.title}
			transition:morph|global={{ from, radius: CARD_RADIUS_PX }}
			onoutroend={onclosed}
		>
			<span class="morph-skin" aria-hidden="true"></span>
			<div class="morph-body">
				<header class="card-head">
					{#if active.key === 'where'}
						<input
							class="where-input"
							name="where"
							placeholder={wherePlaceholder(smartSearchFlag.on)}
							aria-label="Search locations"
							autocomplete="off"
							enterkeyhint="search"
							bind:value={criteria.where}
							bind:this={whereInput}
						/>
					{:else}
						<h2>{active.title}</h2>
					{/if}
					<CloseButton
						label="Close search"
						onclick={() => {
							search.closePanel();
						}}
					/>
				</header>
				<div
					class="scroll"
					class:fixed={active.key === 'when'}
					class:aligned={active.key !== 'where'}
					bind:this={scroller}
					onscroll={measureScroll}
				>
					<SearchPanel {search} embedded section={active.key} />
				</div>
				{#if canScrollMore}
					<button type="button" class="more" aria-label="Show more" onclick={scrollMore}>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg
						>
					</button>
				{/if}
			</div>
		</section>

		<footer
			class="foot"
			in:fade|global={{ delay: motionMs(SETTLE_DELAY_MS), duration: motionMs(SETTLE_MS) }}
			out:fade|global={{ duration: motionMs(LEAVE_MS) }}
		>
			<button
				type="button"
				class="clear"
				onclick={() => {
					search.clearAll();
				}}>Clear all</button
			>
			<Button type="submit" size="md" class="go" loading={smartSearch.busy}>
				{#snippet leading()}<Icon name="search" size="lh" />{/snippet}
				Search
			</Button>
		</footer>
	</form>
{/if}

<style>
	:global(:root[data-keyboard-open]) .sheet {
		top: var(--viewport-top);
		bottom: auto;
		height: var(--viewport-height);
	}
	:global(:root[data-keyboard-open]) .veil {
		bottom: -100lvh;
	}
	:global(:root[data-keyboard-open]) .foot {
		display: none;
	}
	:global(:root[data-keyboard-open]) .card {
		margin-bottom: 12px;
	}
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		color: var(--bg-ink);
	}
	.veil {
		position: absolute;
		inset: 0;
		background-color: var(--bg-ground);
	}
	.tabs {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		margin: calc(env(safe-area-inset-top) + 12px) 12px 12px;
		padding: 3px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
		box-shadow:
			inset 0 0 0 1px var(--bg-hairline),
			var(--bg-shadow-raised);
	}
	.tabs,
	.card,
	.foot {
		position: relative;
		z-index: 1;
	}
	.tab {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 50px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
	}
	.tab {
		position: relative;
		z-index: 1;
	}
	.tab.on {
		color: var(--bg-ink);
	}
	.slider {
		position: absolute;
		top: 3px;
		bottom: 3px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		opacity: 0;
		pointer-events: none;
		scale: 0.92;
	}
	.slider.visible {
		opacity: 1;
		scale: 1;
	}
	.card {
		position: relative;
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		box-sizing: border-box;
		min-height: 0;
		margin: 0 12px;
		--morph-rest-radius: 20px;
		--morph-surface: var(--bg-card);
	}
	.card .morph-skin {
		box-shadow: var(--bg-shadow-raised);
	}
	.card .morph-body {
		flex: 1 1 auto;
		min-height: 0;
	}
	.card-head {
		display: flex;
		flex: none;
		align-items: center;
		gap: 8px;
		min-height: 60px;
		box-sizing: border-box;
		padding: 8px 12px 0 20px;
	}
	.card-head h2 {
		flex: 1;
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.where-input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 17px;
		outline: 0;
	}
	.where-input::placeholder {
		color: var(--bg-ink-3);
	}
	.scroll {
		--sheet-inset: 12px;
		flex: 1 1 auto;
		padding: 8px var(--sheet-inset);
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: none;
	}
	.scroll.aligned {
		--sheet-inset: 20px;
	}
	.scroll::-webkit-scrollbar {
		display: none;
	}
	.scroll.fixed {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.more {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		height: 32px;
		margin: 0;
		border: 0;
		border-top: 1px solid var(--bg-hairline);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.foot {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
	}
	.clear {
		height: 48px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.slider {
			transition:
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
		.slider.travel {
			transition:
				left var(--spring-smooth-time) var(--spring-smooth),
				width var(--spring-smooth-time) var(--spring-smooth),
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
	}
</style>
