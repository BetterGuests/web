<script>
	import Icon from '#lib/Icon.svelte';
	import SearchPanel from '#lib/SearchPanel.svelte';

	let { search } = $props();

	const SECTIONS = [
		{ key: 'where', label: 'Where', title: 'Where?', empty: "I'm flexible" },
		{ key: 'when', label: 'When', title: 'When’s your trip?', empty: 'Add dates' },
		{ key: 'who', label: 'Who', title: 'Who’s coming?', empty: 'Add guests' }
	];

	const state = $derived(search.state);

	let scroller = $state();
	let whereInput = $state();
	let canScrollMore = $state(false);

	function measureScroll() {
		if (!scroller) return (canScrollMore = false);
		canScrollMore = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 4;
	}

	function scrollMore() {
		scroller.scrollBy({ top: scroller.clientHeight * 0.85, behavior: 'smooth' });
	}

	$effect(() => {
		state.open;
		state.where;
		state.dateMode;
		const frame = requestAnimationFrame(measureScroll);
		return () => cancelAnimationFrame(frame);
	});

	function clearWhere() {
		state.where = '';
		whereInput?.focus();
	}

	function valueFor(key, empty) {
		if (key === 'where') return state.where || empty;
		if (key === 'when') return search.whenText || empty;
		return search.whoText || empty;
	}
</script>

<form class="sheet" aria-label="Search stays" method="GET" action="/map" data-search-host>
	<input type="hidden" name="dates" value={search.whenText} />
	<input type="hidden" name="guests" value={search.whoText} />

	<header class="top">
		<button type="button" class="close" aria-label="Close search" onclick={() => search.closePanel()}>
			<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
		</button>
	</header>

	<div class="cards">
		{#each SECTIONS as section (section.key)}
			{#if state.open === section.key}
				<section class="card open" aria-label={section.title}>
					<h2>{section.title}</h2>
					{#if section.key === 'where'}
						<label class="field">
							<Icon name="search" size={20} />
							<span class="sr">Search destinations</span>
							<input
								name="where"
								placeholder="Search destinations"
								autocomplete="off"
								bind:value={state.where}
								bind:this={whereInput}
								onkeydown={search.advanceFromWhere}
							/>
							{#if state.where}
								<button type="button" class="field-clear" aria-label="Clear search" onclick={clearWhere}>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
								</button>
							{/if}
						</label>
					{/if}
					<div
						class="scroll"
						class:fixed={section.key === 'when' && state.dateMode === 'dates'}
						bind:this={scroller}
						onscroll={measureScroll}
					>
						<SearchPanel {search} embedded section={section.key} />
					</div>
					{#if canScrollMore}
						<button type="button" class="more" aria-label="Show more" onclick={scrollMore}>
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
						</button>
					{/if}
				</section>
			{:else}
				<button type="button" class="card closed" onclick={() => search.openPanel(section.key)}>
					<span class="closed-label">{section.label}</span>
					<span class="closed-value">{valueFor(section.key, section.empty)}</span>
				</button>
			{/if}
		{/each}
	</div>

	<footer class="foot">
		<button type="button" class="clear" onclick={() => search.clearAll()}>Clear all</button>
		<button type="submit" class="leather go">
			<Icon name="search" size={18} />
			Search
		</button>
	</footer>
</form>

<style>
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.top {
		display: flex;
		flex: none;
		justify-content: flex-end;
		padding: 16px 16px 12px;
	}
	.close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		border: 0;
		border-radius: 50%;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.cards {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 12px;
		min-height: 0;
		padding: 0 16px;
	}
	.card {
		display: flex;
		box-sizing: border-box;
		width: 100%;
		border-radius: 28px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.card.open {
		position: relative;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 16px;
		min-height: 0;
		padding: 16px 16px 8px;
		border-radius: 28px;
	}
	.card.closed {
		flex: none;
		align-items: center;
		justify-content: space-between;
		padding: 0 16px;
		height: 56px;
		border: 0;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	h2 {
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.field {
		display: flex;
		flex: none;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		height: 56px;
		padding: 0 18px;
		border: 1px solid var(--bg-hairline);
		border-radius: 16px;
	}
	.field input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		outline: 0;
	}
	.field-clear {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.field-clear:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.scroll {
		flex: 1 1 auto;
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
	.closed-label {
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.closed-value {
		font-size: 15px;
		font-weight: 500;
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
		.sheet {
			animation: bg-sheet-in var(--spring-smooth-time) var(--spring-smooth) both;
		}
		.card.closed {
			transition: background-color 220ms var(--ease-out);
		}
		.card.open {
			animation: bg-row-in 360ms var(--ease-out) both;
		}
	}
</style>
