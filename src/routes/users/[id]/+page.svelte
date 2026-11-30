<script lang="ts">
	import { dependOn } from '#lib/ui/dependOn.ts';
	import '#lib/brand/components/stay-row.css';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { Avatar, Segmented, StayTile } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReviewRow from '#lib/components/ReviewRow.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import StayFiltersPanel from '#lib/components/StayFiltersPanel.svelte';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { motionMs } from '#lib/ui/motion.ts';
	import { DEFAULT_FILTERS, countActiveFilters, matchesFilters } from '#lib/stays/stayFilters.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';

	const PUBLIC_TABS = [
		{ value: 'listings', label: 'Listings' },
		{ value: 'reviews', label: 'Reviews' }
	];
	const COPIED_NOTICE_MS = 2000;
	const LISTINGS_PAGE_SIZE = 10;
	const LISTINGS_PREFETCH_MARGIN = '480px';

	let { data }: PageProps = $props();

	let publicTab = $state('listings');
	let copied = $state(false);
	let cover = $state<HTMLElement>();
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;
	const filters = $state({ ...DEFAULT_FILTERS });
	let filtersOpen = $state(false);
	let listingsLimit = $state(LISTINGS_PAGE_SIZE);
	let moreSentinel = $state<HTMLElement>();

	const profile = $derived(data.profile);
	const hosts = $derived(profile.stays.length > 0);
	const guestReviews = $derived(profile.guestReviews);
	const section = $derived(hosts ? publicTab : 'reviews');
	const filtered = $derived(profile.stays.filter((stay) => matchesFilters(stay, filters)));
	const shown = $derived(filtered.slice(0, listingsLimit));
	const hasMore = $derived(listingsLimit < filtered.length);
	const activeFilterCount = $derived(countActiveFilters(filters));
	const reviews = $derived(data.reviews);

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
		try {
			await navigator.clipboard.writeText(window.location.href);
			copied = true;
			clearTimeout(copiedTimer);
			copiedTimer = setTimeout(() => (copied = false), COPIED_NOTICE_MS);
		} catch {
			return;
		}
	}
</script>

<svelte:head>
	<title>{profile.name} · Better Guests</title>
</svelte:head>

<div class="page">
	<span class="toolbar-ground" aria-hidden="true"></span>
	<SiteBar back placement="fixed" overlay clearOver={cover} />

	<main class="content">
		<section class="hero" aria-label={profile.name}>
			<div class="cover" bind:this={cover}></div>
			<div class="id">
				<span class="ring"
					><Avatar name={profile.name} src={profile.avatarUrl || undefined} size="lg" /></span
				>
				<div class="who">
					<h1 class="serif name">
						<span class="name-text">{profile.name}</span>
						{#if profile.verifiedLabel}
							<span class="verified-badge" role="img" aria-label={profile.verifiedLabel}>
								<Stamp size={28} color="var(--bg-verified-ink)" />
								<span class="verified-tip" aria-hidden="true">{profile.verifiedLabel}</span>
							</span>
						{/if}
					</h1>
					{#if profile.meta}<span class="meta">{profile.meta}</span>{/if}
				</div>
			</div>

			<div class="bar">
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
							{#if activeFilterCount}
								<span class="filter-badge" aria-hidden="true">{activeFilterCount}</span>
							{/if}
						</button>
					{/if}
				</div>
				<div class="bar-mid">
					{#if hosts}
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
			{#if section === 'listings'}
				{#if filtered.length === 0}
					<ProfileEmpty
						image="/icons/oak-leaf.png"
						title="No listings match"
						message="Try loosening your filters."
						actionLabel="Clear filters"
						onaction={clearFilters}
					/>
				{:else}
					<ul class="listings">
						{#each shown as stay, index (stay.id)}
							{@const fields = tileFields(stay)}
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
				{#if filtersOpen}
					<div
						class="filters-scrim"
						role="presentation"
						transition:fade={{ duration: motionMs(240), easing: cubicOut }}
						onclick={() => {
							filtersOpen = false;
						}}
						onkeydown={(event) => {
							if (event.key === 'Escape') filtersOpen = false;
						}}
					>
						<div
							class="filters-sheet"
							role="presentation"
							in:fly={{ y: 24, duration: motionMs(380), easing: cubicOut }}
							out:fade={{ duration: motionMs(180) }}
							onclick={(event) => {
								event.stopPropagation();
							}}
							onkeydown={(event) => {
								event.stopPropagation();
							}}
						>
							<StayFiltersPanel
								{filters}
								stays={profile.stays}
								count={filtered.length}
								onclose={() => {
									filtersOpen = false;
								}}
							/>
						</div>
					</div>
				{/if}
			{:else if reviews.length === 0 && guestReviews.count === 0}
				<ProfileEmpty
					image="/icons/guests.png"
					title="No reviews yet"
					message="Every review here comes from a verified stay."
				/>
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

		{#if hosts}
			<div class="report-host">
				{#key profile.key}
					<ReportButton
						target="host"
						label="Report this host"
						name={profile.name}
						places={profile.stays}
					/>
				{/key}
			</div>
		{/if}
	</main>
</div>

<style>
	.filters-scrim {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: grid;
		place-items: center;
		background: rgba(31, 27, 22, 0.5);
	}
	.filters-sheet {
		width: min(780px, calc(100% - 32px));
		height: min(780px, calc(100dvh - 64px));
		border-radius: var(--bg-radius-card);
		overflow: hidden;
		box-shadow: var(--bg-shadow-floating);
	}
	@media (max-width: 700px) {
		.filters-scrim {
			place-items: end center;
		}
		.filters-sheet {
			width: 100%;
			height: 92dvh;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
	}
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
		:global(html:has(.site-bar.over-photo):has(.cover)),
		:global(html:has(.site-bar.over-photo):has(.cover) body) {
			background-color: var(--bg-accent);
		}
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
		background: var(--bg-verified-ink);
		color: #ffffff;
		font-family: var(--bg-sans);
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
		opacity: 0;
		transform: translate(-50%, -4px);
		transition:
			opacity var(--bg-hover-time) var(--bg-hover-ease),
			transform var(--bg-hover-time) var(--bg-hover-ease);
	}
	.verified-tip::before {
		content: '';
		position: absolute;
		top: -4px;
		left: 50%;
		width: 10px;
		height: 10px;
		border-radius: 2px;
		background: var(--bg-verified-ink);
		transform: translateX(-50%) rotate(45deg);
	}
	.verified-badge:hover .verified-tip,
	.verified-badge:focus-visible .verified-tip {
		opacity: 1;
		transform: translate(-50%, 0);
	}
	.meta {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 8px;
	}
	.bar-left {
		display: flex;
		grid-column: 1;
		justify-content: flex-end;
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
	.share-label {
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
			height: 220px;
			margin: -8px calc(-1 * var(--bg-page-x)) 0;
			border-radius: 0;
		}
		.id {
			gap: 12px;
			margin: -27px 0 0 0;
		}
		.ring :global(.bg-avatar) {
			width: 72px;
			height: 72px;
			font-size: 32px;
		}
		.who {
			flex: 1 1 auto;
		}
		.name {
			flex-wrap: nowrap;
			gap: 8px;
			font-size: 20px;
		}
		.name-text {
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.meta {
			font-size: 12px;
		}
		.content {
			gap: 56px;
		}
		.bar {
			grid-template-columns: 52px 1fr 52px;
			grid-template-areas: 'left mid right';
			gap: 12px;
		}
		.bar-left {
			grid-area: left;
			grid-column: auto;
			justify-content: flex-start;
		}
		.bar-mid {
			grid-area: mid;
			grid-column: auto;
			display: flex;
			justify-content: center;
		}
		.bar-right {
			grid-area: right;
			grid-column: auto;
		}
	}
	.public {
		scroll-margin-top: 96px;
	}
	.more {
		height: 1px;
	}
	.listings {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-start;
		gap: var(--stay-column-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.listing {
		flex: 0 0 var(--stay-column);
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
