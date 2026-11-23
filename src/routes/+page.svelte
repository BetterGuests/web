<script lang="ts">
	import { Button, RowSkeleton, StayRow, StayTile } from '#lib/brand/index.ts';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import type { PageProps } from './$types';
	import type { Stay } from '#lib/stays/types.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { createSearch } from '#lib/stays/search.svelte.ts';
	import LazyRow from '#lib/components/LazyRow.svelte';
	import { groupByMacroRegion } from '#lib/stays/macroRegions.ts';
	import type { MacroRegionGroup } from '#lib/stays/types.ts';
	import { legalFooterLinks } from '#lib/content/legal.ts';
	import { openCookieSettings } from '#lib/content/consent.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';

	const search = createSearch();

	let mobile = $state(false);
	let heroVideo = $state<HTMLVideoElement>();

	const HERO_PLAYBACK_RATE = 0.8;

	$effect(() => {
		if (heroVideo) heroVideo.playbackRate = HERO_PLAYBACK_RATE;
	});
	let trustRow = $state<HTMLElement>();
	let trustMore = $state(false);

	const updateTrustMore = () => {
		if (!trustRow) return;
		trustMore = trustRow.scrollLeft + trustRow.clientWidth < trustRow.scrollWidth - 4;
	};
	const scrollTrust = () => {
		const card = trustRow?.querySelector<HTMLElement>('.trust-card');
		if (!trustRow || !card) return;
		trustRow.scrollBy({ left: card.offsetWidth + 20, behavior: 'smooth' });
	};

	$effect(() => {
		if (!trustRow) return;
		updateTrustMore();
		const observer = new ResizeObserver(updateTrustMore);
		observer.observe(trustRow);
		return () => {
			observer.disconnect();
		};
	});

	$effect(() => {
		const query = matchMedia('(max-width: 720px)');
		mobile = query.matches;
		const update = (event: MediaQueryListEvent) => {
			mobile = event.matches;
		};
		query.addEventListener('change', update);
		return () => {
			query.removeEventListener('change', update);
		};
	});

	const cardOf = (stay: Stay) => ({
		id: stay.id,
		location: stay.location,
		title: stay.title,
		...tileFields(stay)
	});

	const rowTitle = (group: { title: string }) => group.title;
	const rowHref = (group: { name: string }) => `/map?where=${encodeURIComponent(group.name)}`;
	const rowLabel = (group: { name: string }) => `See all stays in ${group.name}`;

	const LOADING_ROWS = [0, 1];

	let { data }: PageProps = $props();

	let status = $state<'loading' | 'ready' | 'failed'>('loading');
	let cityGroups = $state<MacroRegionGroup<ReturnType<typeof cardOf>>[]>([]);

	$effect(() => {
		const pending = data.stays;
		let current = true;
		status = 'loading';
		void pending.then(
			(stays) => {
				if (!current) return;
				cityGroups = groupByMacroRegion(stays.map(cardOf));
				status = 'ready';
			},
			() => {
				if (current) status = 'failed';
			}
		);
		return () => {
			current = false;
		};
	});

	interface FooterLink {
		href: ResolvedPathname;
		label: string;
	}
	const legalSlugLink = (link: { href: string; label: string }): FooterLink => ({
		href: resolve('/[slug]', { slug: link.href.slice(1) }),
		label: link.label
	});
	const footerColumns = [
		{
			title: 'Company',
			links: [
				legalSlugLink({ href: '/trust', label: 'Trust and safety' }),
				legalSlugLink({ href: '/how-it-works', label: 'How verification works' }),
				legalSlugLink({ href: '/help', label: 'Help' })
			]
		},
		{
			title: 'Guests',
			links: [
				{ href: resolve('/map'), label: 'Stays' },
				{ href: resolve('/[slug]', { slug: 'trips' }), label: 'Trips' },
				{ href: resolve('/account'), label: 'Account' }
			]
		},
		{
			title: 'Hosts',
			links: [legalSlugLink({ href: '/host', label: 'For hosts' })]
		},
		{
			title: 'Legal',
			links: legalFooterLinks.map(legalSlugLink)
		}
	];
	const trustCards = [
		{
			art: '/icons/verified-shield.png',
			title: 'Verified once. Welcome everywhere.',
			href: '/how-it-works',
			action: 'How it works'
		},
		{
			art: '/icons/guests.png',
			title: 'What hosts see',
			detail: 'ID matched · 6 stays · ★ 5.0',
			href: '/host',
			action: 'For hosts'
		},
		{
			art: '/icons/key-tag.png',
			title: 'Every host vetted',
			detail: 'Checked before they can list.',
			href: '/trust',
			action: 'Trust and safety'
		}
	];
	const copyrightYear = new Date().getFullYear();
</script>

<svelte:head>
	<title>Better Guests · Stay where you’re already trusted</title>
	<meta
		name="description"
		content="Every guest verified, every host vetted. Find a stay, or list your place."
	/>
</svelte:head>

<SiteBar {search} placement={mobile ? 'fixed' : 'sticky'} overlay />

<div class="page">
	<div class="top">
		<header class="hero">
			<div class="hero-media" aria-hidden="true">
				<video
					bind:this={heroVideo}
					class="hero-video"
					src="/videos/hero.mp4"
					poster="/photos/hero.jpg"
					autoplay
					muted
					loop
					playsinline
					preload="metadata"
				></video>
			</div>
			<div class="headline">
				<h1 class="serif">Get <em>rewarded</em> for<br /> being a better guest</h1>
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
			<StateScreen
				role="alert"
				title="We couldn’t load stays"
				message="Something went wrong on our side, not yours. Give it a moment and try again."
				actionLabel="Try again"
				onaction={() => refreshAll()}
			/>
		{:else if cityGroups.length === 0}
			<StateScreen
				title="No stays yet"
				message="There are no listings to show right now. Check back soon, or list your own place."
				actionLabel="Check again"
				onaction={() => refreshAll()}
				href="/host"
				hrefLabel="List your place"
			/>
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
											images={stay.images}
											meta={stay.meta}
											price={stay.price}
											was={stay.was}
											saving={stay.saving}
											favorite={isSaved(stay.id)}
											onfavoritetoggle={(celebrate: () => void) =>
												toggleSavedStay(stay.id, { onsaved: celebrate, image: stay.imageUrl })}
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

		<div class="trust-frame">
			<section
				class="trust"
				aria-label="Verification"
				bind:this={trustRow}
				onscroll={updateTrustMore}
			>
				{#each trustCards as card (card.title)}
					<article class="trust-card">
						<img class="trust-art" src={card.art} alt="" width="96" height="96" loading="lazy" />
						<div class="trust-text">
							<h2 class="trust-title">{card.title}</h2>
							{#if card.detail}<p class="trust-detail">{card.detail}</p>{/if}
						</div>
						<Button href={card.href} variant="secondary" size="sm">{card.action}</Button>
					</article>
				{/each}
			</section>
			{#if trustMore}
				<button type="button" class="trust-next" aria-label="Next" onclick={scrollTrust}>
					<Icon name="chevron" size={20} />
				</button>
			{/if}
		</div>
	</main>

	<footer class="footer">
		<div class="footer-top">
			<a class="footer-logo" href={resolve('/')} aria-label="Better Guests">
				<Stamp size={44} color="var(--bg-ink)" />
			</a>
			<div class="footer-columns">
				{#each footerColumns as column (column.title)}
					<nav class="footer-column" aria-label={column.title}>
						<h2>{column.title}</h2>
						{#each column.links as link (link.href)}
							<a href={link.href}>{link.label}</a>
						{/each}
						{#if column.title === 'Company'}
							<a href="mailto:support@better-guests.com">Contact</a>
						{/if}
						{#if column.title === 'Legal'}
							<button type="button" class="cookie-settings" onclick={openCookieSettings}>
								Cookie settings
							</button>
						{/if}
					</nav>
				{/each}
			</div>
		</div>
		<div class="footer-bottom">
			<div class="footer-meta">
				<span>Stay where you’re already trusted</span>
				<span>© {copyrightYear} Better Guests</span>
			</div>
		</div>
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
		--page-padding: var(--bg-page-x);
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		gap: 48px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px var(--page-padding);
	}
	@media (min-width: 721px) {
		.top .hero {
			justify-content: center;
			max-height: 33.333vh;
		}
		h1 {
			font-size: clamp(30px, min(4.4vw, 6.2vh), 56px);
		}
		.headline {
			gap: 12px;
		}
	}

	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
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
		padding: 64px 24px 64px 24px;
		border-radius: 24px;
		background:
			linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.55)),
			url('/photos/hero.jpg') center / cover;
	}

	.hero-media {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
	}
	.hero-video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.hero-media::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.6));
	}
	.headline {
		position: relative;
		z-index: 1;
		user-select: none;
		-webkit-user-select: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.hero-video {
			display: none;
		}
	}

	.top {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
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
		font-size: clamp(44px, 6vw, 88px);
		line-height: 0.95;
		text-align: center;
	}
	h1 em {
		font-style: italic;
	}

	.sections {
		--section-gap: 48px;
		display: flex;
		flex-direction: column;
		gap: var(--section-gap);
	}
	.getaways,
	.trust-frame {
		box-sizing: border-box;
		width: 100%;
	}

	.getaways {
		--gutter: 0px;
		--bleed: var(--page-padding);
		--content-start: var(--page-padding);
	}
	.getaways :global(.bg-stay-list) {
		margin-inline: calc(-1 * var(--bleed));
		padding-inline: var(--bleed);
		scroll-padding-inline: var(--content-start);
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: var(--section-gap);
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

	.trust-frame {
		position: relative;
	}
	.trust {
		--trust-shadow-room: 96px;
		display: flex;
		gap: 20px;
		padding: var(--trust-shadow-room) var(--page-padding);
		margin: calc(-1 * var(--trust-shadow-room)) calc(-1 * var(--page-padding));
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--page-padding);
		scrollbar-width: none;
	}
	.trust {
		pointer-events: none;
	}
	.trust > * {
		pointer-events: auto;
	}
	.trust::-webkit-scrollbar {
		display: none;
	}
	.trust-card {
		display: grid;
		flex: 1 0 max(340px, calc((100% - 40px) / 3));
		grid-template-columns: 72px minmax(0, 1fr);
		grid-template-rows: 1fr auto;
		grid-template-areas:
			'art text'
			'. button';
		align-items: center;
		gap: 16px 20px;
		box-sizing: border-box;
		padding: 16px 24px 24px;
		border-radius: 24px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		scroll-snap-align: start;
	}
	.trust-next {
		position: absolute;
		top: 50%;
		right: clamp(4px, 2vw, 24px);
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		cursor: pointer;
		translate: 0 -50%;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.trust-next:hover {
		background: var(--bg-sunken);
	}
	.trust-next:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.trust-art {
		grid-area: art;
		width: 72px;
		height: 72px;
		object-fit: contain;
	}
	.trust-text {
		grid-area: text;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.trust-card > :global(.bg-button) {
		grid-area: button;
		justify-self: start;
	}
	@media (prefers-reduced-motion: no-preference) {
		.trust-card {
			transition:
				box-shadow 360ms var(--bg-card-ease),
				translate 360ms var(--bg-card-ease);
		}
	}
	@media (hover: hover) {
		.trust-card:hover {
			box-shadow: var(--bg-shadow-floating);
			translate: 0 -4px;
		}
	}
	.trust-title {
		margin: 0;
		font-size: 17px;
		font-weight: 500;
		line-height: 1.25;
		text-wrap: balance;
	}
	.trust-detail {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.4;
	}

	.footer {
		box-sizing: border-box;
		width: 100%;
		background: var(--bg-sunken);
		border-radius: 24px;
		font-size: 17px;
	}
	.footer-top {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
		gap: 32px;
		padding: 64px clamp(24px, 5vw, 70px) 120px;
	}
	.footer-logo {
		display: inline-flex;
		align-self: start;
		width: fit-content;
		margin-top: -4px;
	}
	.footer-columns {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 24px clamp(24px, 5vw, 80px);
	}
	.footer-column {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
	}
	.footer-column h2 {
		margin: 0 0 8px;
		font-family: var(--bg-sans);
		font-size: 17px;
		font-weight: 500;
		color: var(--bg-ink);
	}
	.footer-bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 40px clamp(24px, 5vw, 70px) 32px;
		border-top: 1px solid var(--bg-hairline);
		color: var(--bg-ink-2);
	}
	.footer-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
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
	.footer-column a,
	.cookie-settings {
		color: var(--bg-ink-2);
	}
	.footer a {
		user-select: none;
		text-decoration: none;
		transition: color var(--bg-hover-time) var(--bg-hover-ease);
	}

	@media (hover: hover) {
		.footer-column a:hover,
		.cookie-settings:hover {
			color: var(--bg-ink);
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
			justify-content: center;
			width: calc(100% + 32px);
			min-height: min(78svh, 640px);
			margin: -16px -16px 0;
			padding: 120px 24px 64px;
			border-radius: 0;
			background:
				linear-gradient(
					180deg,
					rgba(31, 27, 22, 0.55) 0%,
					rgba(31, 27, 22, 0.25) 35%,
					rgba(31, 27, 22, 0.55) 100%
				),
				url('/photos/hero.jpg') center / cover;
		}
		.trust-card {
			flex: 0 0 min(86%, 420px);
			grid-template-columns: minmax(0, 1fr) 112px;
			grid-template-rows: 1fr auto;
			grid-template-areas:
				'text art'
				'button art';
			gap: 16px 12px;
			padding: 24px;
			border-radius: 28px;
		}
		.trust-next {
			display: none;
		}
		.trust-art {
			align-self: center;
			justify-self: end;
			width: 112px;
			height: 112px;
		}
		.trust-title {
			font-size: 19px;
			font-weight: 600;
			letter-spacing: -0.01em;
		}
		.footer-top {
			grid-template-columns: 1fr;
			gap: 40px;
			padding: 24px 24px 56px;
		}
		.footer-columns {
			grid-template-columns: 1fr;
			gap: 40px;
		}
		.footer-bottom {
			padding: 32px 24px;
		}
	}
</style>
