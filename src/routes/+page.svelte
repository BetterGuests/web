<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { Button, RowSkeleton, StayRow, StayTile } from '#lib/brand/index.ts';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import type { Stay } from '#lib/stays/types.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { createSearch } from '#lib/stays/search.svelte.ts';
	import ProfileStaysRow from '#lib/components/ProfileStaysRow.svelte';
	import LazyRow from '#lib/components/LazyRow.svelte';
	import { groupByPlace, type PlaceGroup } from '#lib/stays/placeGroups.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';
	import type { GuideId } from '#lib/content/guides.ts';
	import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';

	const DESCRIPTION = 'Every guest verified, every host vetted. Find a stay, or list your place.';

	const search = createSearch();

	let heroVideo = $state<HTMLVideoElement>();

	const HERO_PLAYBACK_RATE = 0.8;
	const HERO_LOOP_SECONDS = 30;
	const HERO_STATUS_TINT = '#1f1b16';

	const loopHeroVideo = () => {
		if (heroVideo && heroVideo.currentTime >= HERO_LOOP_SECONDS) heroVideo.currentTime = 0;
	};

	$effect(() => {
		if (heroVideo) heroVideo.playbackRate = HERO_PLAYBACK_RATE;
	});
	let trustRow = $state<HTMLElement>();
	let trustMore = $state(false);
	let trustPassed = $state(false);

	const updateTrustMore = () => {
		if (!trustRow) return;
		trustPassed = trustRow.scrollLeft > 4;
		trustMore = trustRow.scrollLeft + trustRow.clientWidth < trustRow.scrollWidth - 4;
	};
	const scrollTrust = (direction: 1 | -1) => {
		const card = trustRow?.querySelector<HTMLElement>('.trust-card');
		if (!trustRow || !card) return;
		trustRow.scrollBy({ left: direction * (card.offsetWidth + 20), behavior: 'smooth' });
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

	const cardOf = (stay: Stay) => ({
		id: stay.id,
		location: stay.location,
		title: stay.title,
		...tileFields(stay, guestDiscountPercent(stay.id))
	});

	const rowTitle = (group: { title: string }) => group.title;
	const rowHref = (group: { href: string }) => group.href;
	const rowLabel = (group: { title: string }) => `See all: ${group.title}`;

	const LOADING_ROWS = [0, 1];

	let { data }: PageProps = $props();

	let status = $state<'loading' | 'ready' | 'failed'>('loading');
	let featured = $state<Stay[]>([]);
	let cityGroups = $state<PlaceGroup<ReturnType<typeof cardOf>>[]>([]);

	$effect(() => {
		const pending = data.stays;
		let current = true;
		status = 'loading';
		void pending.then(
			(stays) => {
				if (!current) return;
				cityGroups = groupByPlace(stays).map((group) => ({
					...group,
					items: group.items.map(cardOf)
				}));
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

	$effect(() => {
		let current = true;
		void data.featured.then((loaded) => {
			if (current) featured = loaded;
		});
		return () => {
			current = false;
		};
	});

	interface TrustCard {
		art: string;
		title: string;
		guide?: GuideId;
		action?: string;
		href?: string;
	}

	const trustCards: readonly TrustCard[] = [
		{
			art: '/icons/verified-shield.png',
			title: 'One ID check, good for a year',
			guide: 'verification',
			action: 'ID verification'
		},
		{ art: '/icons/deal-tag.webp', title: 'Better guests pay less' },
		{ art: '/icons/money-bag.webp', title: 'Guests pay no service fee' },
		{ art: '/icons/document.webp', title: 'House rules up front, before you book' },
		{
			art: '/icons/binoculars.png',
			title: 'Browse stays with your AI',
			action: 'Set up',
			href: '/ai'
		}
	];
</script>

<svelte:head>
	<title>Better Guests</title>
	<meta name="description" content={DESCRIPTION} />
	<meta property="og:title" content="Better Guests" />
	<meta property="og:description" content={DESCRIPTION} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{page.url.origin}/" />
	<meta property="og:image" content="{page.url.origin}/social-banner.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Better Guests" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<SiteBarSlot {search} placement="fixed" overlay statusTint={HERO_STATUS_TINT} />

<div class="page home">
	<span class="toolbar-ground" aria-hidden="true"></span>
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
					ontimeupdate={loopHeroVideo}
					playsinline
					preload="metadata"
				></video>
			</div>
			<div class="headline">
				<h1 class="serif">Better guests<br /> Get rewarded here</h1>
			</div>
		</header>
	</div>

	<main class="sections">
		{#if status === 'loading'}
			<div class="loading bg-state-fill" role="status" aria-busy="true">
				<span class="sr-only">Loading stays</span>
				{#each LOADING_ROWS as row (row)}
					<div class="getaways"><RowSkeleton /></div>
				{/each}
			</div>
		{:else if status === 'failed'}
			<ProblemScreen onretry={refreshAll} />
		{:else if cityGroups.length === 0}
			<StateScreen
				title="No stays yet"
				actionLabel="Check again"
				onaction={() => refreshAll()}
				href={resolve('/onboarding/step-1-join')}
				hrefLabel="List your place"
			/>
		{:else}
			{#if featured.length > 0}
				<div class="getaways">
					<ProfileStaysRow id="featured" title="Featured stays" stays={featured} />
				</div>
			{/if}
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
											discount={stay.discount}
											favorite={isSaved(stay.id)}
											onfavoritetoggle={(celebrate: () => void) =>
												toggleSavedStay(stay.id, { onsaved: celebrate, image: stay.imageUrl })}
											rating={stay.rating}
											reviewCount={stay.reviewCount}
											isNew={stay.isNew}
											badge={stay.badge}
											loading={groupIndex === 0 && index < 4 ? 'eager' : 'lazy'}
										/>
									</li>
								{/each}
							</ul>
						</LazyRow>
					</StayRow>
				</div>
				{#if groupIndex === 0}
					<div class="trust-frame">
						<section
							class="trust"
							aria-label="Verification"
							bind:this={trustRow}
							onscroll={updateTrustMore}
						>
							{#each trustCards as card (card.title)}
								<article class="trust-card">
									<img
										class="trust-art"
										src={card.art}
										alt=""
										width="80"
										height="80"
										loading="lazy"
									/>
									<div class="trust-text">
										<h2 class="trust-title">{card.title}</h2>
									</div>
									{#if card.action && card.href}
										<Button variant="secondary" size="sm" href={card.href}>{card.action}</Button>
									{:else if card.action}
										<Button
											variant="secondary"
											size="sm"
											onclick={() => {
												openHowItWorks(card.guide);
											}}>{card.action}</Button
										>
									{/if}
								</article>
							{/each}
						</section>
						{#if trustPassed}
							<span class="trust-fade start" aria-hidden="true"></span>
							<button
								type="button"
								class="trust-arrow previous"
								aria-label="Previous"
								onclick={() => {
									scrollTrust(-1);
								}}
							>
								<Icon name="chevron" size={20} />
							</button>
						{/if}
						{#if trustMore}
							<span class="trust-fade end" aria-hidden="true"></span>
							<button
								type="button"
								class="trust-arrow next"
								aria-label="Next"
								onclick={() => {
									scrollTrust(1);
								}}
							>
								<Icon name="chevron" size={20} />
							</button>
						{/if}
					</div>
				{/if}
			{/each}
		{/if}
	</main>

	<Footer />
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

	.page {
		--page-padding: var(--bg-page-x);
		--footer-bleed: var(--page-padding);
		--footer-bleed-bottom: -16px;
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		gap: 48px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px var(--page-padding);
	}
	@media (min-width: 721px) {
		.page {
			padding-top: 0;
		}
		.top .hero {
			justify-content: center;
			min-height: 360px;
			max-height: 33.333vh;
			padding-top: 104px;
			border-radius: 0 0 24px 24px;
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
		position: relative;
		z-index: 1;
		--gutter: 0px;
		--bleed: var(--page-padding);
		--content-start: var(--page-padding);
	}
	.getaways :global(.bg-stay-list) {
		margin-inline: calc(-1 * var(--bleed));
		padding-inline: var(--bleed);
		scroll-padding-inline: var(--content-start);
	}
	h2 {
		margin: 0;
		font-size: clamp(36px, 4vw, 56px);
		line-height: 1;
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
	@media (hover: hover) and (pointer: fine) {
		.trust {
			pointer-events: none;
		}
		.trust > * {
			pointer-events: auto;
		}
	}
	.trust::-webkit-scrollbar {
		display: none;
	}
	.trust-card {
		display: grid;
		flex: 0 0 min(540px, 100%);
		grid-template-columns: 80px minmax(0, 1fr) auto;
		grid-template-areas: 'art text button';
		align-items: center;
		gap: 16px;
		box-sizing: border-box;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		scroll-snap-align: start;
	}
	.trust-fade {
		position: absolute;
		top: -48px;
		bottom: -48px;
		z-index: 1;
		width: calc(var(--page-padding) + clamp(32px, 10vw, 160px));
		background: linear-gradient(var(--fade-to), var(--bg-ground), transparent);
		-webkit-backdrop-filter: blur(6px);
		backdrop-filter: blur(6px);
		-webkit-mask-image:
			linear-gradient(var(--fade-to), #000 25%, transparent),
			linear-gradient(transparent, #000 48px calc(100% - 48px), transparent);
		mask-image:
			linear-gradient(var(--fade-to), #000 25%, transparent),
			linear-gradient(transparent, #000 48px calc(100% - 48px), transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		pointer-events: none;
	}
	.trust-fade.start {
		--fade-to: to right;
		left: calc(-1 * var(--page-padding));
	}
	.trust-fade.end {
		--fade-to: to left;
		right: calc(-1 * var(--page-padding));
	}
	.trust-arrow {
		position: absolute;
		top: 50%;
		z-index: 2;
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
	.trust-arrow.next {
		right: clamp(4px, 2vw, 24px);
	}
	.trust-arrow.previous {
		left: clamp(4px, 2vw, 24px);
		rotate: 180deg;
	}
	.trust-arrow:hover {
		background: var(--bg-sunken);
	}
	.trust-arrow:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.trust-art {
		grid-area: art;
		align-self: center;
		width: 80px;
		height: 80px;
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

	@media (max-width: 720px) {
		:global(html:has(.site-bar.over-photo):has(.page.home)),
		:global(html:has(.site-bar.over-photo):has(.page.home) body) {
			background-color: #1f1b16;
		}
		.page {
			gap: 28px;
			background: var(--bg-ground);
		}
		.sections {
			--section-gap: 36px;
		}
		.hero {
			justify-content: center;
			width: calc(100% + 32px);
			min-height: min(60svh, 640px);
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
		.hero-media::after {
			background:
				linear-gradient(180deg, #1f1b16 0, rgba(31, 27, 22, 0) 140px),
				linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.6));
		}
		.trust-card {
			flex: 0 0 min(86%, 420px);
			grid-template-columns: minmax(0, 1fr) 64px;
			grid-template-rows: 1fr auto;
			grid-template-areas:
				'text art'
				'button art';
			align-items: stretch;
			gap: 12px;
		}
		.trust-arrow {
			display: none;
		}
		.trust-art {
			width: 64px;
			height: 64px;
		}
		.trust-title {
			letter-spacing: -0.01em;
		}
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: var(--section-gap);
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
</style>
