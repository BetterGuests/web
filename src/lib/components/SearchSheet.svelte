<script lang="ts">
	import { shareInterest } from '#lib/api/emailPreferences.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SearchPanel from '#lib/components/SearchPanel.svelte';
	import { recordSearch } from '#lib/stays/recentSearches.ts';
	import type { Search, SearchPanel as PanelName } from '#lib/stays/types.ts';
	import { unfoldIn, unfoldOut, type Box } from '#lib/ui/unfold.ts';

	interface Props {
		search: Search;
		open: boolean;
		from: () => Box | undefined;
	}

	interface Section {
		key: PanelName;
		label: string;
		title: string;
	}

	let { search, open, from }: Props = $props();

	const SECTIONS: Section[] = [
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
	const active = $derived(SECTIONS.find((section) => section.key === panel));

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
		dependOn(criteria.open, criteria.where, criteria.dateMode);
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

	function rememberSearch() {
		recordSearch({ where: criteria.where, when: search.whenText });
		void shareInterest({ place: criteria.where });
	}
</script>

{#if open}
	<form
		class="sheet"
		aria-label="Search stays"
		method="GET"
		action="/map"
		data-search-host
		onsubmit={rememberSearch}
		in:unfoldIn={{ from }}
		out:unfoldOut={{ from }}
	>
		<input type="hidden" name="dates" value={search.whenText} />
		<input type="hidden" name="guests" value={search.whoText} />

		<div class="tabs" role="tablist" aria-label="Search sections">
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
					{#if panel === section.key}<Icon name="search" size={20} />{/if}
					{section.label}
				</button>
			{/each}
		</div>

		{#if active}
			<section class="card" aria-label={active.title}>
				<header class="card-head">
					{#if active.key === 'where'}
						<input
							class="where-input"
							name="where"
							placeholder="Search locations…"
							aria-label="Search locations"
							autocomplete="off"
							bind:value={criteria.where}
							bind:this={whereInput}
						/>
					{:else}
						<h2>{active.title}</h2>
					{/if}
					<button
						type="button"
						class="close"
						aria-label="Close search"
						onclick={() => {
							search.closePanel();
						}}
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg
						>
					</button>
				</header>
				<div
					class="scroll"
					class:fixed={active.key === 'when' && criteria.dateMode === 'dates'}
					bind:this={scroller}
					onscroll={measureScroll}
				>
					<SearchPanel {search} embedded section={active.key} />
				</div>
				{#if canScrollMore}
					<button type="button" class="more" aria-label="Show more" onclick={scrollMore}>
						<svg
							width="18"
							height="18"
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
			</section>
		{/if}

		<footer class="foot">
			<button
				type="button"
				class="clear"
				onclick={() => {
					search.clearAll();
				}}>Clear all</button
			>
			<button type="submit" class="leather go">
				<Icon name="search" size="lh" />
				Search
			</button>
		</footer>
	</form>
{/if}

<style>
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		background: color-mix(in srgb, var(--bg-ground) 68%, transparent);
		-webkit-backdrop-filter: blur(28px) saturate(1.4);
		backdrop-filter: blur(28px) saturate(1.4);
		color: var(--bg-ink);
	}
	.tabs {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		margin: 16px 16px 12px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.tab {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		justify-content: center;
		gap: 10px;
		height: 52px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 17px;
		font-weight: 500;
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
		top: 4px;
		bottom: 4px;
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
		margin: 0 16px;
		overflow: hidden;
		border-radius: 28px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.card-head {
		display: flex;
		flex: none;
		align-items: center;
		gap: 12px;
		min-height: 80px;
		box-sizing: border-box;
		padding: 0 20px 0 24px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.card-head h2 {
		flex: 1;
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.where-input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 24px;
		outline: 0;
	}
	.where-input::placeholder {
		color: var(--bg-ink-3);
	}
	.close {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.scroll {
		flex: 1 1 auto;
		padding: 8px 16px;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: none;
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
		height: 44px;
		margin: 0 -8px -4px;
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
		padding: 16px 24px calc(16px + env(safe-area-inset-bottom));
	}
	.clear {
		height: 48px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 17px;
		font-weight: 500;
		cursor: pointer;
	}
	.leather.go {
		height: 56px;
		padding: 0 28px;
		color: #ffffff;
		font-size: 17px;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.tabs,
		.card,
		.foot {
			opacity: var(--unfold, 1);
		}
		.tabs {
			translate: 0 calc((1 - var(--unfold, 1)) * -12px);
		}
		.card {
			translate: 0 calc((1 - var(--unfold, 1)) * -32px);
		}
		.foot {
			translate: 0 calc((1 - var(--unfold, 1)) * 24px);
		}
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
