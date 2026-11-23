<script>
	import { openAuthFromLink } from '#lib/authOverlay.svelte.js';
	import { Button, RowSkeleton, StayRow, StayTile } from '#lib/brand/index.js';
	import { invalidateAll } from '$app/navigation';
	import Stamp from '#lib/Stamp.svelte';
	import MoreMenu from '#lib/MoreMenu.svelte';
	import { fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import Icon from '#lib/Icon.svelte';
	import { motionMs } from '#lib/motion.js';
	import SearchBar from '#lib/SearchBar.svelte';
	import SearchSheet from '#lib/SearchSheet.svelte';
	import { createSearch } from '#lib/search.svelte.js';
	import LazyRow from '#lib/LazyRow.svelte';
	import { groupByFrequentCity } from '#lib/cities.js';
	import { legalFooterLinks } from '#lib/legal.js';
	import { openCookieSettings } from '#lib/consent.svelte.js';
	import { SAMPLE_NIGHTS, formatUsd } from '#lib/stays.js';

	const search = createSearch();

	let searchForm = $state();
	let compact = $state(false);
	let mobile = $state(false);
	const expanded = $derived(compact && !mobile && search.state.open !== null);
	const sheetOpen = $derived(mobile && search.state.open !== null);

	$effect(() => {
		const query = matchMedia('(max-width: 720px)');
		mobile = query.matches;
		const update = (event) => (mobile = event.matches);
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	$effect(() => {
		document.body.style.overflow = sheetOpen ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});

	$effect(() => {
		if (!searchForm) return;
		const observer = new IntersectionObserver(([entry]) => {
			compact = !entry.isIntersecting;
		});
		observer.observe(searchForm);
		return () => observer.disconnect();
	});

	function closeOnOutsideClick(event) {
		if (!event.target.isConnected) return;
		if (!event.target.closest('[data-search-host]')) search.closePanel();
	}

	function closeOnEscape(event) {
		if (event.key === 'Escape') search.closePanel();
	}

	/** @param {import('#lib/stays.js').Stay} stay */
	const priceLine = (stay) =>
		stay.total === null
			? stay.bedsLabel
			: `${stay.bedsLabel} · ${formatUsd(stay.total)} for ${SAMPLE_NIGHTS} nights`;

	/** @param {import('#lib/stays.js').Stay} stay */
	const savingLine = (stay) =>
		stay.total === null || stay.totalWas === null || stay.totalWas <= stay.total
			? undefined
			: `Save ~${formatUsd(stay.totalWas - stay.total)} booking direct`;

	/** @param {import('#lib/stays.js').Stay} stay */
	const cardOf = (stay) => ({
		id: stay.id,
		location: stay.location,
		title: stay.title,
		imageUrl: stay.photos[0],
		meta: priceLine(stay),
		note: savingLine(stay),
		rating: stay.rating,
		reviewCount: stay.reviewCount,
		badge: stay.badge
	});

	/** @param {{ kind: string, name: string }} group */
	const rowTitle = (group) => `${group.kind === 'city' ? 'Stays in' : 'Getaways in'} ${group.name}`;
	/** @param {{ name: string }} group */
	const rowHref = (group) => `/map?where=${encodeURIComponent(group.name)}`;
	/** @param {{ name: string }} group */
	const rowLabel = (group) => `See all stays in ${group.name}`;

	const LOADING_ROWS = [0, 1];

	let { data } = $props();

	let status = $state('loading');
	/** @type {ReturnType<typeof groupByFrequentCity<ReturnType<typeof cardOf>>>} */
	let cityGroups = $state([]);

	$effect(() => {
		const pending = data.stays;
		let current = true;
		status = 'loading';
		pending.then(
			(stays) => {
				if (!current) return;
				cityGroups = groupByFrequentCity(stays.map(cardOf));
				status = 'ready';
			},
			() => {
				if (current) status = 'failed';
			}
		);
		return () => (current = false);
	});

	const footerLinks = [
		{ href: '/how-it-works', label: 'How verification works' },
		{ href: '/host', label: 'For hosts' },
		{ href: '/trust', label: 'Trust and safety' },
		{ href: '/help', label: 'Help' },
		...legalFooterLinks
	];
</script>

<svelte:window onpointerdown={closeOnOutsideClick} onkeydown={closeOnEscape} />

<svelte:head>
	<title>Better Guests · Stay where you’re already trusted</title>
	<meta
		name="description"
		content="Every guest verified, every host vetted. Find a stay, or list your place."
	/>
</svelte:head>

<div class="page">
	{#if sheetOpen}
		<SearchSheet {search} />
	{/if}
	{#if compact && expanded}
		<div class="scrim" aria-hidden="true" transition:fade={{ duration: motionMs(260), easing: cubicOut }}></div>
	{/if}
	<div class="site-bar" class:visible={compact} class:expanded inert={!compact}>
		<div class="site-row">
			<a class="brand dark" href="/">
				<Stamp size={30} color="var(--bg-accent)" />
				<span class="wordmark">Better Guests</span>
			</a>
			{#if mobile}
				<button type="button" class="start-search" onclick={() => search.openPanel('where')}>
					<Icon name="search" size={18} />
					<span>Start your search</span>
				</button>
			{:else if !expanded}
				<div
					class="mini-search"
					role="group"
					aria-label="Edit search"
					data-search-host
					in:fade={{ duration: motionMs(260), delay: motionMs(80), easing: cubicOut }}
				>
					<button type="button" class="mini-seg strong" onclick={() => search.openPanel('where')}>
						{search.state.where || 'Anywhere'}
					</button>
					<span class="rule"></span>
					<button type="button" class="mini-seg strong" onclick={() => search.openPanel('when')}>
						{search.whenText || 'Anytime'}
					</button>
					<span class="rule"></span>
					<button type="button" class="mini-seg muted" onclick={() => search.openPanel('who')}>
						{search.whoText || 'Add guests'}
					</button>
					<a class="leather dot" href="/map" aria-label="Search stays"><Icon name="search" size={16} /></a>
				</div>
			{/if}
			<div class="row-actions">
				<a class="sign-in" href="/sign-in" onclick={openAuthFromLink}>Log in</a>
				<span class="more-desktop"><MoreMenu ghost /></span>
			</div>
		</div>
		{#if expanded}
			<div class="xhost" out:fade={{ duration: motionMs(140) }}>
				<SearchBar {search} />
			</div>
		{/if}
	</div>

	<div class="top">
	<div class="bar">
		<a class="brand" href="/">
			<Stamp size={32} color="var(--bg-accent)" />
			<span class="wordmark">Better Guests</span>
		</a>
		<nav class="actions" aria-label="Account">
			<a class="pill outline" href="/host">For hosts</a>
			<a class="pill secondary" href="/sign-in" onclick={openAuthFromLink}>Log in</a>
			<span class="more-desktop"><MoreMenu ghost /></span>
		</nav>
	</div>

	<header class="hero">
		<div class="headline">
			<span class="label on-photo">Every guest verified · every host vetted</span>
			<h1 class="serif">Stay where you’re<br /><em>already</em> trusted.</h1>

			{#if mobile}
				<button
					type="button"
					class="start-search"
					bind:this={searchForm}
					onclick={() => search.openPanel('where')}
				>
					<Icon name="search" size={18} />
					<span>Start your search</span>
				</button>
			{:else}
				<SearchBar {search} bind:element={searchForm} showPanel={!compact} />
			{/if}
		</div>
	</header>
	</div>

	<main class="sections">
		{#if status === 'loading'}
			<div class="loading" role="status" aria-busy="true">
				<span class="sr-only">Loading stays</span>
				{#each LOADING_ROWS as row (row)}
					<div class="getaways"><RowSkeleton /></div>
				{/each}
			</div>
		{:else if status === 'failed'}
			<div class="getaways failed" role="alert">
				<p>We couldn’t load stays right now.</p>
				<button type="button" class="retry" onclick={() => invalidateAll()}>Try again</button>
			</div>
		{:else}
			{#each cityGroups as group, groupIndex (group.name)}
				<div class="getaways">
					<StayRow title={rowTitle(group)} href={rowHref(group)} label={rowLabel(group)}>
						<LazyRow eager={groupIndex === 0}>
							<ul class="bg-stay-list">
								{#each group.items as stay, index (stay.id)}
									<li class="bg-stay-item">
										<StayTile
											href={`/stays/${stay.id}`}
											title={stay.title}
											imageUrl={stay.imageUrl}
											meta={stay.meta}
											note={stay.note}
											rating={stay.rating}
											reviewCount={stay.reviewCount}
											badge={stay.badge}
											loading={groupIndex === 0 && index < 4 ? 'eager' : 'lazy'}
										/>
									</li>
								{/each}
							</ul>
						</LazyRow>
					</StayRow>
				</div>
			{/each}
		{/if}

		<section class="trust" aria-label="Verification">
			<div class="tile seal-tile">
				<Stamp size={200} />
			</div>
			<div class="tile ink-tile">
				<h2 class="serif">Verified once.<br /><em>Welcome</em> everywhere.</h2>
				<Button href="/how-it-works" variant="accent">How verification works</Button>
			</div>
			<div class="tile photo-tile">
				<div class="glass note">
					<span class="note-label">What hosts see</span>
					<span class="serif note-value">ID matched · 6 stays · ★ 5.0</span>
				</div>
			</div>
		</section>
	</main>

	<footer class="footer">
		<a class="brand" href="/">
			<Stamp size={32} color="var(--bg-accent)" />
			<span class="wordmark">Better Guests</span>
		</a>
		<nav aria-label="Footer">
			{#each footerLinks as link (link.href)}
				<a href={link.href}>{link.label}</a>
			{/each}
			<button type="button" class="cookie-settings" onclick={openCookieSettings}>
				Cookie settings
			</button>
		</nav>
	</footer>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}

	:global(:root) {
		--shadow-1: 0 0 0 1px rgba(0, 0, 0, 0.02), 0 2px 4px rgba(0, 0, 0, 0.16);
		--shadow-2:
			0 0 0 1px rgba(0, 0, 0, 0.02), 0 2px 6px rgba(0, 0, 0, 0.04), 0 4px 8px rgba(0, 0, 0, 0.1);
		--shadow-3: 0 0 0 1px rgba(0, 0, 0, 0.02), 0 8px 24px rgba(0, 0, 0, 0.1);
		--shadow-4:
			0 0 0 1px rgba(0, 0, 0, 0.02), 0 4px 8px rgba(0, 0, 0, 0.08), 0 12px 30px rgba(0, 0, 0, 0.18);
		--shadow-5:
			0 0 0 1px rgba(0, 0, 0, 0.02), 0 6px 8px rgba(0, 0, 0, 0.08), 0 16px 56px rgba(0, 0, 0, 0.18);
		--shadow-high: 0 8px 28px rgba(0, 0, 0, 0.28);
		--shadow-primary: 0 6px 20px rgba(0, 0, 0, 0.2);
		--shadow-secondary: 0 6px 16px rgba(0, 0, 0, 0.12);
		--shadow-tertiary: 0 2px 4px rgba(0, 0, 0, 0.18);
	}

	a {
		color: inherit;
	}

	.page {
		display: flex;
		flex-direction: column;
		gap: 96px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px;
	}

	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
	}

	.label {
		color: var(--bg-ink-2);
		font-size: 15px;
		font-weight: 500;
	}
	.label.on-photo {
		color: rgba(255, 255, 255, 0.85);
		text-align: center;
	}

	.glass {
		background: rgba(255, 255, 255, 0.58);
		backdrop-filter: blur(22px) saturate(1.5);
		-webkit-backdrop-filter: blur(22px) saturate(1.5);
		border: 1px solid rgba(255, 255, 255, 0.6);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.7),
			var(--shadow-4);
		color: #1f1b16;
	}
	.pill.outline {
		border: 1px solid var(--bg-hairline);
		background: transparent;
		color: var(--bg-ink);
	}
	.pill.secondary {
		border: 1px solid var(--bg-hairline);
		background: var(--bg-card);
		color: var(--bg-ink);
	}
	.hero {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		z-index: 10;
		width: 100%;
		height: fit-content;
		padding: clamp(96px, 14vw, 160px) clamp(20px, 4vw, 56px);
		border-radius: var(--bg-radius-sheet);
		background:
			linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.55)),
			url('/photos/hero.jpg') center / cover;
	}

	.top {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}
	.top .bar {
		padding: 4px clamp(4px, 2vw, 24px) 0;
	}
	.bar {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--bg-ink);
		text-decoration: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.wordmark {
		font-family: var(--bg-sans);
		font-weight: 700;
		letter-spacing: -0.04em;
		text-transform: lowercase;
		color: var(--bg-accent);
		font-size: 28px;
	}
	.actions {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 10px;
	}
	.pill {
		display: flex;
		align-items: center;
		height: 46px;
		padding: 0 20px;
		border-radius: var(--bg-radius-pill);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		user-select: none;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.pill:focus-visible,
	.brand:focus-visible,
	.footer a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}

	.scrim {
		position: fixed;
		inset: 0;
		z-index: 19;
		background: rgba(31, 27, 22, 0.4);
	}
	.site-bar {
		position: fixed;
		top: 0;
		right: 0;
		left: 0;
		z-index: 20;
		box-sizing: border-box;
		padding: 12px clamp(16px, 3vw, 40px);
		background: var(--bg-ground);
		box-shadow: 0 1px 0 var(--bg-hairline);
		opacity: 0;
		pointer-events: none;
		translate: 0 -100%;
		transition:
			opacity 360ms cubic-bezier(0.2, 0.8, 0.2, 1),
			translate 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			padding 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.site-bar.visible {
		opacity: 1;
		pointer-events: auto;
		translate: 0 0;
	}
	.site-bar.expanded {
		padding-bottom: 20px;
		box-shadow: 0 12px 32px -12px rgba(31, 27, 22, 0.3);
	}
	.site-row {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 16px;
	}
	.site-row .brand {
		justify-self: start;
	}
	.site-row .row-actions {
		grid-column: 3;
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.more-desktop {
		display: flex;
	}
	.brand.dark {
		color: var(--bg-ink);
	}
	.site-bar .wordmark {
		font-size: 26px;
	}
	.sign-in {
		display: flex;
		align-items: center;
		height: 46px;
		padding: 0 22px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
	}
	.sign-in:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.mini-search {
		display: flex;
		grid-column: 2;
		align-items: center;
		gap: 4px;
		box-sizing: border-box;
		height: 56px;
		padding: 0 8px 0 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 14px;
		white-space: nowrap;
	}
	.start-search {
		display: flex;
		grid-column: 1;
		align-items: center;
		justify-content: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		height: 56px;
		padding: 0 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
	}
	.start-search:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.mini-seg {
		max-width: 200px;
		height: 44px;
		padding: 0 16px;
		overflow: hidden;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: inherit;
		font: inherit;
		text-overflow: ellipsis;
		cursor: pointer;
	}
	.mini-seg:focus-visible,
	.dot:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.strong {
		font-weight: 500;
	}
	.muted {
		color: var(--bg-ink-3);
	}
	.rule {
		width: 1px;
		height: 22px;
		background: var(--bg-hairline);
	}
	.dot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
	}
	.dot:global(.leather) {
		color: #ffffff;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		outline-offset: -4px;
	}

	.xhost {
		margin-top: 12px;
	}
	.headline {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		justify-content: center;
		gap: 32px;
		width: 100%;
		max-width: 980px;
	}
	h1 {
		margin: 0;
		color: #ffffff;
		font-size: clamp(52px, 7vw, 104px);
		line-height: 0.95;
		text-align: center;
	}
	h1 em,
	h2 em {
		font-style: italic;
	}

	:global(.leather) {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 24px;
		user-select: none;
		white-space: nowrap;
		min-width: 0;
		overflow: hidden;
		border: 1px solid rgba(255, 205, 170, 0.18);
		border-radius: var(--bg-radius-pill);
		background: radial-gradient(120% 160% at 30% 0%, #5a3a31 0%, #432921 55%, #331e19 100%);
		color: #ffffff;
		font: inherit;
		font-size: 17px;
		font-weight: 500;
		cursor: pointer;
		outline: 1.5px dashed rgba(236, 190, 160, 0.3);
		outline-offset: -6px;
		box-shadow:
			inset 0 1px 0 rgba(255, 214, 186, 0.2),
			inset 0 -2px 6px rgba(0, 0, 0, 0.35),
			var(--shadow-1);
		transition:
			background var(--bg-hover-time) var(--bg-hover-ease),
			outline-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	:global(.leather)::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: url('/leather-grain.jpg');
		background-size: 220px 220px;
		mix-blend-mode: overlay;
		opacity: 0.12;
		pointer-events: none;
	}
	:global(.leather:hover) {
		color: #ffffff;
		outline-color: rgba(246, 206, 170, 0.45);
		background: radial-gradient(120% 160% at 30% 0%, #6a463a 0%, #4c2e25 55%, #3a221c 100%);
	}
	:global(.leather:focus-visible) {
		outline: 2px solid #f7e8a8;
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.leather:active) {
			translate: 0 1px;
		}
	}
	.sections {
		--section-gap: 48px;
		display: flex;
		flex-direction: column;
		gap: var(--section-gap);
	}
	.getaways,
	.trust,
	.footer {
		box-sizing: border-box;
		width: 100%;
		max-width: 1360px;
		margin: 0 auto;
		padding-inline: clamp(4px, 2vw, 24px);
	}

	.getaways {
		--gutter: clamp(4px, 2vw, 24px);
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: var(--section-gap);
	}
	.failed {
		display: flex;
		align-items: center;
		gap: 16px;
		font-size: 15px;
	}
	.failed p {
		margin: 0;
	}
	.retry {
		height: 40px;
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
	.retry:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	h2 {
		margin: 0;
		font-size: clamp(36px, 4vw, 56px);
		line-height: 1;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}

	.trust {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 20px;
	}
	.tile {
		box-sizing: border-box;
		min-height: 300px;
		border-radius: var(--bg-radius-card);
	}
	.seal-tile {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-sunken);
	}
	.ink-tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 28px;
		padding: 48px 32px;
		background: var(--bg-ink);
		color: var(--bg-ground);
		text-align: center;
	}
	.ink-tile h2 {
		font-size: clamp(40px, 4vw, 60px);
	}
	.ink-tile h2 em {
		color: var(--bg-sand);
	}
	.photo-tile {
		position: relative;
		overflow: hidden;
		background:
			linear-gradient(180deg, rgba(31, 27, 22, 0), rgba(31, 27, 22, 0.3)),
			url('/photos/host-view.jpg') center / cover;
	}
	.note {
		position: absolute;
		right: 16px;
		bottom: 16px;
		left: 16px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px 20px;
		border-radius: 22px;
	}
	.note-label {
		color: #3b352d;
		font-size: 13px;
	}
	.note-value {
		font-size: 24px;
		line-height: 1.1;
	}

	.footer {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
		padding-top: 40px;
		padding-bottom: 48px;
		border-top: 1px solid var(--bg-hairline);
	}
	.footer nav {
		display: flex;
		flex-wrap: wrap;
		gap: 28px;
		font-size: 14px;
	}
	.cookie-settings {
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
	}
	.cookie-settings:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.footer a {
		user-select: none;
		white-space: nowrap;
		text-decoration: none;
		transition: color var(--bg-hover-time) var(--bg-hover-ease);
	}

	@media (hover: hover) {
		.pill.outline:hover {
			background: var(--bg-sunken);
		}
		.pill.secondary:hover {
			background: var(--bg-sunken);
			border-color: var(--bg-ink-3);
		}
		.footer a:hover {
			color: var(--bg-ink-2);
		}
	}

	@media (max-width: 720px) {
		.page {
			gap: 64px;
		}
		.sections {
			--section-gap: 36px;
		}
		.hero {
			padding-block: 96px;
		}
		.site-row {
			grid-template-columns: 1fr;
		}
		.site-row .brand,
		.site-row .row-actions {
			display: none;
		}
		.more-desktop {
			display: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.xhost {
			transform-origin: 50% 0;
			animation: bg-panel-in var(--spring-smooth-time) var(--spring-smooth) both;
		}
		.sign-in {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.sign-in:active {
			transform: scale(0.94);
			transition-duration: 80ms;
		}
	}

	.mini-seg {
		transition: background-color 220ms var(--ease-out), border-color 220ms var(--ease-out), color 220ms var(--ease-out), box-shadow 220ms var(--ease-out);
	}
	.sign-in {
		transition:
			transform var(--spring-bouncy-time) var(--spring-bouncy),
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out);
	}
	@media (hover: hover) {
		.mini-seg:hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
		.sign-in:hover {
			background: var(--bg-sunken);
			border-color: var(--bg-ink-3);
		}
	}
</style>
