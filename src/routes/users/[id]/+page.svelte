<script lang="ts">
	import { dependOn } from '#lib/ui/dependOn.ts';
	import '#lib/brand/components/stay-row.css';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { Avatar, ListingCardSkeleton, Segmented, Skeleton, StayTile } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReviewRow from '#lib/components/ReviewRow.svelte';
	import ReviewCardsSkeleton from '#lib/components/skeletons/ReviewCardsSkeleton.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import StayFiltersOverlay from '#lib/components/StayFiltersOverlay.svelte';
	import type { ProfileView } from '#lib/stays/profileView.ts';
	import type { Review } from '#lib/trips/types.ts';
	import { DEFAULT_FILTERS, countActiveFilters, matchesFilters } from '#lib/stays/stayFilters.ts';
	import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';

	const PUBLIC_TABS = [
		{ value: 'listings', label: 'Listings' },
		{ value: 'reviews', label: 'Reviews' }
	];
	const COPIED_NOTICE_MS = 2000;
	const LISTINGS_PAGE_SIZE = 10;
	const LISTINGS_PREFETCH_MARGIN = '480px';

	let { data }: PageProps = $props();

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else window.location.assign('/');
	}

	let publicTab = $state('listings');
	let copied = $state(false);
	const ACCENT_STATUS_TINT = '#ea580c';

	let cover = $state<HTMLElement>();
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;
	const filters = $state({ ...DEFAULT_FILTERS });
	let filtersOpen = $state(false);
	let listingsLimit = $state(LISTINGS_PAGE_SIZE);
	let moreSentinel = $state<HTMLElement>();

	let profile = $state<ProfileView | null>(null);
	let settled = $state(false);
	let reviews = $state<Review[] | null>(null);

	$effect(() => {
		let current = true;
		profile = null;
		settled = false;
		reviews = null;
		void data.profile.then((loaded) => {
			if (!current) return;
			profile = loaded;
			settled = true;
		});
		void data.reviews.then((loaded) => {
			if (current) reviews = loaded;
		});
		return () => {
			current = false;
		};
	});

	const stays = $derived(profile?.stays ?? []);
	const hosts = $derived(stays.length > 0);
	const guestReviews = $derived(profile?.guestReviews ?? { count: 0, average: 0, reviews: [] });
	const section = $derived(hosts ? publicTab : 'reviews');
	const filtered = $derived(stays.filter((stay) => matchesFilters(stay, filters)));
	const shown = $derived(filtered.slice(0, listingsLimit));
	const hasMore = $derived(listingsLimit < filtered.length);
	const activeFilterCount = $derived(countActiveFilters(filters));

	$effect(() => {
		const anchor = page.url.hash.slice(1);
		if (PUBLIC_TABS.some((tab) => tab.value === anchor)) publicTab = anchor;
	});

	$effect(() => {
		dependOn(filtered);
		untrack(() => {
			listingsLimit = LISTINGS_PAGE_SIZE;
		});
	});

	$effect(() => {
		const sentinel = moreSentinel;
		if (!sentinel) return;
		dependOn(listingsLimit);
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) listingsLimit += LISTINGS_PAGE_SIZE;
			},
			{ rootMargin: `0px 0px ${LISTINGS_PREFETCH_MARGIN} 0px` }
		);
		observer.observe(sentinel);
		return () => {
			observer.disconnect();
		};
	});

	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}

	async function share() {
		if (!profile) return;
		const url = window.location.href;
		try {
			if (typeof navigator.share === 'function') {
				await navigator.share({ title: profile.name, url });
				return;
			}
			await navigator.clipboard.writeText(url);
			copied = true;
			clearTimeout(copiedTimer);
			copiedTimer = setTimeout(() => (copied = false), COPIED_NOTICE_MS);
		} catch {
			copied = false;
		}
	}
</script>

<svelte:head>
	<title>{profile ? `${profile.name} · ` : ''}Better Guests</title>
</svelte:head>

<div class="page" {@attach swipeDismiss({ ondismiss: goBack, page: true })}>
	<span class="toolbar-ground" aria-hidden="true"></span>
	<SiteBarSlot placement="fixed" overlay clearOver={cover} statusTint={ACCENT_STATUS_TINT} />

	<main class="content">
		<section class="hero" aria-label={profile?.name ?? 'Profile'} aria-busy={!settled}>
			<div class="cover" bind:this={cover}></div>
			<div class="id">
				{#if profile}
					<span class="ring"
						><Avatar name={profile.name} src={profile.avatarUrl || undefined} size="lg" /></span
					>
					<div class="who">
						<h1 class="serif name">
							<span class="name-text">{profile.name}</span>
							{#if profile.verifiedLabel}
								<span class="verified-badge" role="img" aria-label={profile.verifiedLabel}>
									<Stamp size={28} color="var(--bg-bubble-sent)" />
									<span class="verified-tip" aria-hidden="true">{profile.verifiedLabel}</span>
								</span>
							{/if}
						</h1>
						{#if profile.meta}<span class="meta">{profile.meta}</span>{/if}
					</div>
				{:else if !settled}
					<span class="ring" aria-hidden="true"
						><span class="face"><Skeleton height="100%" radius="999px" /></span></span
					>
					<div class="who" role="status" aria-busy="true" aria-label="Loading profile">
						<Skeleton width="180px" height="24px" radius="8px" />
						<Skeleton width="130px" height="13px" radius="6px" />
					</div>
				{/if}
			</div>

			<div class="bar" class:solo={section !== 'listings'}>
				<div class="bar-left">
					{#if section === 'listings'}
						<button
							type="button"
							class="round"
							aria-label="Filters{activeFilterCount ? `, ${activeFilterCount} active` : ''}"
							onclick={() => {
								filtersOpen = true;
							}}
						>
							<Icon name="sliders" size={20} />
							<span class="filter-label" aria-hidden="true">Filters</span>
							{#if activeFilterCount}
								<span class="filter-badge" aria-hidden="true">{activeFilterCount}</span>
							{/if}
						</button>
					{/if}
				</div>
				<div class="bar-mid">
					{#if !settled}
						<span class="tabs-skeleton" aria-hidden="true"
							><Skeleton width="100%" height="44px" radius="999px" /></span
						>
					{:else if hosts}
						<Segmented
							options={PUBLIC_TABS}
							bind:value={publicTab}
							label="Profile sections"
							fullWidth={false}
						/>
					{/if}
				</div>
				<div class="bar-right">
					<button
						type="button"
						class="round share"
						aria-label={copied ? 'Link copied' : 'Share profile'}
						disabled={!profile}
						onclick={() => {
							void share();
						}}
					>
						<Icon name={copied ? 'check' : 'share'} size={20} />
						<span class="share-label">{copied ? 'Copied' : 'Share'}</span>
					</button>
				</div>
			</div>
		</section>

		<div
			id="profile-panel"
			class="public"
			role={hosts ? 'tabpanel' : undefined}
			aria-label={hosts ? PUBLIC_TABS.find((tab) => tab.value === section)?.label : undefined}
		>
			{#if !settled}
				<ul class="listings" role="status" aria-busy="true" aria-label="Loading listings">
					{#each [0, 1, 2, 3, 4, 5, 6, 7] as tile (tile)}
						<li class="listing"><ListingCardSkeleton /></li>
					{/each}
				</ul>
			{:else if !profile}
				<ProfileEmpty image="/icons/guests.png" title="We could not find that profile." />
			{:else if section === 'listings'}
				{#if filtered.length === 0}
					<ProfileEmpty
						image="/icons/oak-leaf.png"
						title="No listings match"
						actionLabel="Clear filters"
						onaction={clearFilters}
					/>
				{:else}
					<ul class="listings">
						{#each shown as stay, index (stay.id)}
							{@const fields = tileFields(stay, guestDiscountPercent(stay.id))}
							<li class="listing">
								<StayTile
									href={`/stays/${stay.id}`}
									title={stay.title}
									imageUrl={fields.imageUrl}
									images={fields.images}
									meta={fields.meta}
									price={fields.price}
									was={fields.was}
									saving={fields.saving}
									discount={fields.discount}
									favorite={isSaved(stay.id)}
									onfavoritetoggle={(celebrate: () => void) =>
										toggleSavedStay(stay.id, { onsaved: celebrate, image: fields.imageUrl })}
									rating={fields.rating}
									reviewCount={fields.reviewCount}
									isNew={fields.isNew}
									badge={fields.badge}
									loading={index < 4 ? 'eager' : 'lazy'}
								/>
							</li>
						{/each}
					</ul>
					{#if hasMore}
						<div bind:this={moreSentinel} class="more" aria-hidden="true"></div>
					{/if}
				{/if}
				<StayFiltersOverlay bind:open={filtersOpen} {filters} {stays} count={filtered.length} />
			{:else if reviews === null}
				<ReviewCardsSkeleton />
			{:else if reviews.length === 0 && guestReviews.count === 0}
				<ProfileEmpty image="/icons/guests.png" title="No reviews yet" />
			{:else}
				<div class="reviews">
					{#if reviews.length > 0}
						<section>
							<h2>About their places</h2>
							<ReviewRow {reviews} label="Reviews of {profile.name}’s places" showListing />
						</section>
					{/if}
					{#if guestReviews.count > 0}
						<section>
							<h2>From hosts · ★ {guestReviews.average.toFixed(1)}</h2>
							<ReviewRow
								reviews={guestReviews.reviews}
								label="Reviews of {profile.name} from hosts"
							/>
						</section>
					{/if}
				</div>
			{/if}
		</div>

		{#if profile && hosts}
			<div class="report-host">
				{#key profile.key}
					<ReportButton target="host" label="Report this host" name={profile.name} places={stays} />
				{/key}
			</div>
		{/if}
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.page {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 100dvh;
		overflow-x: clip;
		background: var(--bg-ground);
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 28px;
		box-sizing: border-box;
		width: 100%;
		padding: 8px var(--bg-page-x) 64px;
	}
	.cover::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 120px;
		background: linear-gradient(180deg, rgba(31, 27, 22, 0.4), rgba(31, 27, 22, 0));
		pointer-events: none;
	}
	@media (max-width: 720px) {
		.cover::before {
			background: linear-gradient(180deg, var(--bg-accent), transparent);
		}
	}
	.serif {
		margin: 0;
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	.hero {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.cover {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		margin: -8px 0 0;
		height: 300px;
		overflow: hidden;
		border-radius: 0 0 24px 24px;
		background-color: var(--bg-accent);
	}
	.face {
		display: block;
		width: 96px;
		height: 96px;
	}
	.tabs-skeleton {
		display: block;
		width: 200px;
	}
	.id {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 16px;
		margin: -35px 0 0 0;
	}
	.ring {
		display: flex;
		flex: 0 0 auto;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
	}
	.who {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		padding-top: 12px;
	}
	.name {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
		overflow-wrap: anywhere;
		font-size: 24px;
		line-height: 1.15;
	}
	.verified-badge {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		border-radius: var(--bg-radius-pill);
		cursor: default;
	}
	.verified-badge:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.verified-tip {
		position: absolute;
		top: calc(100% + 10px);
		left: 50%;
		z-index: 5;
		padding: 6px 12px;
		border-radius: 10px;
		background: var(--bg-bubble-sent);
		color: #ffffff;
		font-family: var(--bg-sans);
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
		opacity: 0;
		translate: -50% -4px;
		transition:
			opacity var(--bg-hover-time) var(--bg-hover-ease),
			translate var(--bg-hover-time) var(--bg-hover-ease);
	}
	.verified-tip::before {
		content: '';
		position: absolute;
		top: -4px;
		left: 50%;
		width: 10px;
		height: 10px;
		border-radius: 2px;
		background: var(--bg-bubble-sent);
		translate: -50% 0;
		transform: rotate(45deg);
	}
	.verified-badge:hover .verified-tip,
	.verified-badge:focus-visible .verified-tip {
		opacity: 1;
		translate: -50% 0;
	}
	.meta {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 12px;
	}
	.bar-left {
		display: flex;
		grid-column: 1;
		justify-content: flex-start;
	}
	.bar-left .round {
		position: relative;
	}
	.filter-badge {
		position: absolute;
		top: -2px;
		right: -2px;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		box-sizing: border-box;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		font-size: 11px;
		font-weight: 600;
		line-height: 18px;
		text-align: center;
	}
	.bar-mid {
		grid-column: 2;
	}
	.bar-right {
		display: flex;
		grid-column: 3;
		justify-content: flex-end;
		gap: 10px;
	}
	.round {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 52px;
		height: 52px;
		padding: 0;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.share-label,
	.filter-label {
		display: none;
	}
	@media (min-width: 641px) {
		.round.share {
			gap: 8px;
			width: auto;
			padding: 0 22px;
			font-size: 16px;
			font-weight: 500;
		}
		.share-label {
			display: inline;
		}
	}
	.round:hover {
		background: var(--bg-sunken);
	}
	.round:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (max-width: 640px) {
		.cover {
			width: calc(100% + 2 * var(--bg-page-x));
			height: calc(150px + env(safe-area-inset-top));
			margin: -8px calc(-1 * var(--bg-page-x)) 0;
			border-radius: 0;
		}
		.id {
			gap: 12px;
			margin: -27px 0 0 -4px;
		}
		.face {
			width: 80px;
			height: 80px;
		}
		.tabs-skeleton {
			width: 100%;
		}
		.ring :global(.bg-avatar) {
			width: 80px;
			height: 80px;
			font-size: 34px;
		}
		.who {
			flex: 1 1 0;
		}
		.name {
			flex-wrap: nowrap;
			gap: 8px;
			font-size: 24px;
			font-weight: 600;
			letter-spacing: -0.03em;
		}
		.name-text {
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.meta {
			font-size: 13px;
		}
		.content {
			gap: 20px;
		}
		.bar {
			gap: 20px 8px;
			grid-template-columns: 1fr auto;
			grid-template-areas:
				'left right'
				'mid mid';
		}
		.bar-left {
			grid-area: left;
		}
		.bar-right {
			grid-area: right;
		}
		.bar .round {
			position: relative;
			width: 40px;
			height: 40px;
			font-size: 15px;
			font-weight: 600;
		}
		.bar .round::after {
			content: '';
			position: absolute;
			inset: -3px;
		}
		.bar .bar-left .round,
		.bar.solo .round.share {
			gap: 8px;
			width: 100%;
		}
		.filter-label,
		.bar.solo .share-label {
			display: inline;
		}
		.bar .filter-badge {
			position: static;
		}
		.bar.solo .bar-left {
			display: none;
		}
		.bar.solo .bar-right {
			grid-column: 1 / -1;
			grid-row: 1;
		}
		.bar.solo .round.share {
			flex: 1;
		}
		.bar-mid {
			grid-area: mid;
			display: flex;
			justify-content: center;
			margin-inline: calc(-1 * var(--bg-page-x));
		}
		.bar-mid:empty {
			display: none;
		}
		.bar-mid :global(.bg-segmented) {
			display: grid;
			gap: 0;
			width: 100%;
			padding: 0;
			border-radius: 0;
			box-shadow: inset 0 -1px 0 var(--bg-hairline);
		}
		.bar-mid :global(.bg-segmented .thumb) {
			top: auto;
			height: 2px;
			bottom: 0;
			border-radius: 0;
			background: var(--bg-ink);
		}
		.bar-mid :global(.bg-segmented button) {
			border-radius: 0;
			background: transparent;
			color: var(--bg-ink-2);
		}
		.bar-mid :global(.bg-segmented button.selected) {
			background: transparent;
			color: var(--bg-ink);
			font-weight: 600;
		}
		.bar-mid :global(.bg-segmented:not(.has-thumb) button.selected) {
			box-shadow: inset 0 -2px 0 var(--bg-ink);
		}
		.bar-mid :global(.bg-segmented button:focus-visible) {
			outline: 2px solid var(--bg-focus);
			outline-offset: -4px;
		}
		.public {
			--bg-state-min-height: 0;
		}
	}
	.public {
		scroll-margin-top: 96px;
	}
	.more {
		height: 1px;
	}
	.listings {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--stay-column), 1fr));
		gap: 20px var(--stay-column-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.listing {
		min-width: 0;
	}
	.reviews,
	.reviews section {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.reviews {
		gap: 28px;
	}
	.reviews section {
		gap: 10px;
	}
	.reviews h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	.report-host {
		display: flex;
		justify-content: center;
		padding: 24px 0 48px;
	}
</style>
