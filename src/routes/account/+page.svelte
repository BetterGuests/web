<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { useClerkContext } from 'svelte-clerk/client';
	import { readProfileDetails } from '#lib/auth/profileDetails.ts';
	import { loadVerificationFor, verification } from '#lib/auth/verificationState.svelte.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { getOwnProfile } from '#lib/api/publicProfile.ts';
	import { resolve } from '$app/paths';
	import { Avatar, Segmented, Skeleton } from '#lib/brand/index.ts';
	import PhotoCropper from '#lib/components/PhotoCropper.svelte';
	import ProfilePhotoCropper from '#lib/components/ProfilePhotoCropper.svelte';
	import HostDashboardWidget from '#lib/components/HostDashboardWidget.svelte';
	import HostListingsGrid from '#lib/components/HostListingsGrid.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ProfileReviews from '#lib/components/ProfileReviews.svelte';
	import ProfileStaysRow from '#lib/components/ProfileStaysRow.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import WishlistGrid from '#lib/components/WishlistGrid.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { notePmsImport, pmsImports } from '#lib/stays/pmsImports.svelte.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { loadViewedStays, viewedStays } from '#lib/stays/viewedStays.svelte.ts';
	import { tripsHref } from '#lib/stays/wishlistRoutes.ts';
	import { loadWishlists } from '#lib/stays/wishlists.svelte.ts';
	import { banner, clearBanner, loadBanner, saveBanner } from '#lib/ui/banner.svelte.ts';
	import { dependOn } from '#lib/ui/dependOn.ts';
	import { profileAnchor } from '#lib/ui/profileAnchor.ts';
	import { openSettings } from '#lib/ui/settingsOverlay.svelte.ts';

	const PUBLIC_TABS = [
		{ value: 'wishlists', label: 'Wishlists' },
		{ value: 'listings', label: 'Listings' },
		{ value: 'reviews', label: 'Reviews' }
	];
	const COPIED_NOTICE_MS = 2000;
	const HINT_KEY = 'bg.hint.profile-details';

	let { data }: PageProps = $props();

	const ctx = useClerkContext();
	const user = $derived(ctx.user);
	const ready = $derived(ctx.auth.userId !== undefined && ctx.auth.userId !== null && !!user);

	let stays = $state<Stay[]>([]);
	let staysLoaded = $state(false);
	let publicTab = $state('wishlists');
	let copied = $state(false);
	let cover = $state<HTMLElement>();
	let bannerOpen = $state(false);
	let hintDismissed = $state(true);
	let photoEditShown = $state(false);
	let photoOpen = $state(false);
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;
	let publicId = $state('');
	const publicHref = $derived(publicId ? resolve('/users/[id]', { id: publicId }) : undefined);

	const fullName = $derived.by(() => {
		const trimmed = user?.fullName?.trim();
		return trimmed?.length ? trimmed : 'Your profile';
	});
	const photoSrc = $derived(user?.hasImage ? user.imageUrl : undefined);
	const memberSince = $derived(
		user?.createdAt
			? user.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
			: ''
	);
	const details = $derived(readProfileDetails(user?.unsafeMetadata));
	const verified = $derived(verification.phase === 'verified');
	let hostListings = $state.raw<HostListing[] | null>(null);
	let listingsFailure = $state.raw<unknown>(null);
	let listingsAttempt = $state(0);
	const staysById = $derived(new Map(stays.map((stay) => [stay.id, stay])));
	const viewedList = $derived(viewedStays.ids.flatMap((id) => staysById.get(id) ?? []));
	const hasAbout = $derived(details.bio !== '' || details.work !== '' || details.lives !== '');
	const showHint = $derived(!hasAbout && !hintDismissed);

	$effect(() => {
		let current = true;
		void data.stays.then((loaded) => {
			if (!current) return;
			stays = loaded;
			staysLoaded = true;
		});
		return () => {
			current = false;
		};
	});

	$effect(() => {
		try {
			hintDismissed = localStorage.getItem(HINT_KEY) === '1';
		} catch {
			hintDismissed = true;
		}
	});

	$effect(() => {
		loadWishlists();
		loadViewedStays();
	});

	$effect(() => {
		const id = ctx.auth.userId;
		if (id) {
			loadVerificationFor(id);
			void loadBanner(id);
		}
	});

	$effect(() => {
		if (!ctx.auth.userId) return;
		let current = true;
		publicId = '';
		getOwnProfile().then(
			(own) => {
				if (current) publicId = own.id;
			},
			() => {
				if (current) publicId = '';
			}
		);
		return () => {
			current = false;
		};
	});

	$effect(() => {
		if (!ctx.auth.userId || publicTab !== 'listings') return;
		dependOn(pmsImports.count);
		dependOn(listingsAttempt);
		let current = true;
		listHostListings().then(
			(loaded) => {
				if (current) hostListings = loaded;
			},
			(error: unknown) => {
				if (current) listingsFailure = error;
			}
		);
		return () => {
			current = false;
		};
	});

	$effect(() => {
		const hash = page.url.hash;
		const anchor = profileAnchor(hash);
		if (anchor?.go === 'trips') {
			untrack(() => void goto(tripsHref(), { replace: true }));
			return;
		}
		if (anchor) publicTab = anchor.tab;
		if (!ready || !hash) return;
		void tick().then(() => {
			document.getElementById('profile-panel')?.scrollIntoView({ block: 'start' });
		});
	});

	function retryListings() {
		listingsFailure = null;
		listingsAttempt += 1;
	}

	function dropListings(ids: readonly string[]) {
		hostListings = hostListings?.filter((listing) => !ids.includes(listing.id)) ?? null;
	}

	function dismissHint() {
		hintDismissed = true;
		try {
			localStorage.setItem(HINT_KEY, '1');
		} catch {
			return;
		}
	}

	function editPhoto() {
		if (!photoEditShown && window.matchMedia('(hover: none)').matches) {
			photoEditShown = true;
			return;
		}
		photoEditShown = false;
		photoOpen = true;
	}

	function hidePhotoEditOutside(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest('.avatar-edit')) return;
		photoEditShown = false;
	}

	async function share() {
		if (!publicHref) return;
		try {
			await navigator.clipboard.writeText(new URL(publicHref, window.location.origin).href);
			copied = true;
			clearTimeout(copiedTimer);
			copiedTimer = setTimeout(() => (copied = false), COPIED_NOTICE_MS);
		} catch {
			return;
		}
	}
</script>

<svelte:window onclick={hidePhotoEditOutside} />

<svelte:head>
	<title>{fullName} · Better Guests</title>
</svelte:head>

<div class="page" class:still={publicTab === 'reviews'}>
	<span class="toolbar-ground" aria-hidden="true"></span>
	<SiteBar back placement="fixed" overlay clearOver={cover} />

	<main class="content">
		{#if !ready}
			<div class="skeleton" role="status" aria-label="Loading your profile">
				<span class="bone banner"></span>
				<span class="bone line wide"></span>
				<span class="bone line"></span>
			</div>
		{:else if user}
			<section class="hero" aria-label="You">
				<button
					bind:this={cover}
					type="button"
					class="cover"
					class:pictured={banner.src !== ''}
					aria-label="Change your banner"
					style:background-image={banner.src ? `url("${banner.src}")` : undefined}
					onclick={() => {
						bannerOpen = true;
					}}
				>
					<span class="cover-label" aria-hidden="true">Change banner</span>
				</button>
				<div class="id">
					<span class="ring">
						<Avatar name={fullName} src={photoSrc} size="lg" />
						<button
							type="button"
							class="avatar-edit"
							class:shown={photoEditShown}
							aria-label="Change your photo"
							onclick={editPhoto}
						>
							<span class="edit-chip" aria-hidden="true"><Icon name="pencil" size={18} /></span>
						</button>
					</span>
					<div class="who">
						<h1 class="serif name">
							<span class="name-text">{fullName}</span>
							{#if verified}
								<span class="verified-badge" role="img" aria-label="ID verified">
									<Stamp size={28} color="var(--bg-bubble-sent)" />
									<span class="verified-tip" aria-hidden="true">ID verified</span>
								</span>
							{/if}
						</h1>
						{#if memberSince}<span class="meta">Member since {memberSince}</span>{/if}
					</div>
				</div>

				{#if hasAbout}
					<div class="about">
						{#if details.bio}<p class="bio">{details.bio}</p>{/if}
						<ul class="facts">
							{#if details.work}
								<li><Icon name="briefcase" size={20} />{details.work}</li>
							{/if}
							{#if details.lives}
								<li><Icon name="pin" size={20} />Lives in {details.lives}</li>
							{/if}
						</ul>
					</div>
				{/if}

				<div class="bar">
					<div class="bar-left">
						<button
							type="button"
							class="pill"
							onclick={() => {
								openSettings('profile');
							}}>Edit profile</button
						>
						{#if showHint}
							<div class="hint" role="status">
								<span class="hint-caret" aria-hidden="true"></span>
								<button
									type="button"
									class="hint-act"
									onclick={() => {
										dismissHint();
										openSettings('profile');
									}}>Add details</button
								>
								<button
									type="button"
									class="hint-close"
									aria-label="Dismiss tip"
									onclick={dismissHint}
								>
									<Icon name="close" size={16} />
								</button>
							</div>
						{/if}
					</div>
					<div class="bar-mid">
						<Segmented
							options={PUBLIC_TABS}
							bind:value={publicTab}
							label="Profile sections"
							fullWidth={false}
						/>
					</div>
					<div class="bar-right">
						{#if publicHref}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a class="round share" href={publicHref} aria-label="View public profile">
								<Icon name="eye" size={20} />
								<span class="share-label">View public profile</span>
							</a>
						{/if}
						<button
							type="button"
							class="round share"
							aria-label={copied ? 'Link copied' : 'Share profile'}
							disabled={!publicHref}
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

			<PhotoCropper
				bind:open={bannerOpen}
				title="Change your banner"
				saveLabel="Save banner"
				saveFailure="We could not save that banner. Try again."
				aspect={4.4}
				outputWidth={1600}
				maxMegabytes={15}
				removal={banner.src
					? {
							label: 'Remove banner',
							title: 'Remove banner?',
							message: 'Your profile will have no banner.',
							failure: 'We could not remove that banner. Try again.'
						}
					: undefined}
				onsave={saveBanner}
				onremove={clearBanner}
			/>

			<ProfilePhotoCropper bind:open={photoOpen} />

			<div
				id="profile-panel"
				class="public"
				role="tabpanel"
				aria-label={PUBLIC_TABS.find((tab) => tab.value === publicTab)?.label}
			>
				{#if publicTab === 'listings'}
					<div class={hostListings?.length ? 'hosting' : 'first-listing'}>
						<div class="pms">
							<PmsPrompt framed onimported={notePmsImport} />
						</div>
						{#if hostListings === null && listingsFailure}
							<ProblemScreen error={listingsFailure} onretry={retryListings} />
						{:else if hostListings === null}
							<div role="status" aria-label="Loading your places">
								<Skeleton height="220px" radius="var(--bg-radius-card)" />
							</div>
						{:else if hostListings.length > 0}
							<HostListingsGrid listings={hostListings} ondeleted={dropListings} />
							<HostDashboardWidget listings={hostListings} />
						{:else}
							<ProfileEmpty
								image="/icons/house.webp"
								title="No listings yet"
								actionLabel="List your place"
								href="/hosting/new"
							/>
						{/if}
					</div>
				{:else if publicTab === 'reviews'}
					<ProfileReviews />
				{:else if publicTab === 'wishlists'}
					<div class="private">
						<WishlistGrid {stays} loading={!staysLoaded} />
						{#if viewedList.length > 0}
							<ProfileStaysRow id="viewed" title="Recently viewed" stays={viewedList} />
						{/if}
					</div>
				{/if}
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
		:global(html:has(.site-bar.over-photo):has(.cover)) {
			background: linear-gradient(var(--bg-ground), var(--bg-ground)) 0 120px / 100% 100% no-repeat
				var(--bg-accent);
		}
		:global(html:has(.site-bar.over-photo):has(.cover) body) {
			background-color: transparent;
		}
		:global(html:has(.site-bar.over-photo):has(.cover.pictured)) {
			background-color: #1f1b16;
		}
		.cover::before {
			background: linear-gradient(180deg, var(--bg-accent), transparent);
		}
		.cover.pictured::before {
			background: linear-gradient(180deg, #1f1b16, rgba(31, 27, 22, 0));
		}
	}
	.serif {
		margin: 0;
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	h1.serif:not(.name) {
		font-size: 36px;
		line-height: 1;
	}

	.hero {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.cover {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: -8px 0 0;
		height: 300px;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 0 0 24px 24px;
		cursor: pointer;
		background-color: var(--bg-accent);
		background-position: center;
		background-size: cover;
	}
	.edit-chip {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(12px);
		color: var(--bg-ink);
		opacity: 0;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.cover-label {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: grid;
		place-items: center;
		background: color-mix(in srgb, var(--bg-ground) 28%, transparent);
		backdrop-filter: blur(14px);
		color: #ffffff;
		font-size: 17px;
		font-weight: 500;
		opacity: 0;
		transition: opacity 260ms var(--bg-card-ease);
	}
	.cover:hover .cover-label,
	.cover:focus-visible .cover-label {
		opacity: 1;
	}
	.avatar-edit:hover .edit-chip,
	.avatar-edit:focus-visible .edit-chip {
		opacity: 1;
	}
	.ring {
		position: relative;
	}
	.avatar-edit {
		position: absolute;
		inset: 4px;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			backdrop-filter var(--bg-hover-time) var(--bg-hover-ease);
	}
	.avatar-edit:hover,
	.avatar-edit:focus-visible,
	.avatar-edit.shown {
		background: rgba(21, 18, 15, 0.32);
		-webkit-backdrop-filter: blur(6px);
		backdrop-filter: blur(6px);
	}
	.avatar-edit .edit-chip {
		background: transparent;
		backdrop-filter: none;
		color: #ffffff;
	}
	.avatar-edit:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.cover:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.avatar-edit.shown .edit-chip {
		opacity: 1;
	}
	@media (hover: none) {
		.avatar-edit:hover:not(.shown) {
			background: transparent;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
		.avatar-edit:hover:not(.shown) .edit-chip {
			opacity: 0;
		}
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
		background: var(--bg-bubble-sent);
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
	.about {
		display: flex;
		flex-direction: column;
		gap: 12px;
		max-width: 640px;
		padding-inline: 4px;
	}
	.bio {
		margin: 0;
		font-size: 18px;
		line-height: 1.4;
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 20px;
		margin: 0;
		padding: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		list-style: none;
	}
	.facts li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 12px;
	}
	.bar-left {
		position: relative;
		justify-self: start;
	}
	.hint {
		position: absolute;
		top: calc(100% + 14px);
		left: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: max-content;
		max-width: min(420px, calc(100vw - 2 * var(--bg-page-x)));
		padding: 12px 12px 12px 18px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-on-primary);
		font-size: 15px;
		line-height: 1.35;
	}
	.hint-caret {
		position: absolute;
		top: -6px;
		left: 48px;
		width: 14px;
		height: 14px;
		border-radius: 3px;
		background: var(--bg-primary);
		transform: rotate(45deg);
	}
	.hint-act {
		flex: 0 0 auto;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.hint-close {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: color-mix(in srgb, var(--bg-on-primary) 16%, transparent);
		color: inherit;
		cursor: pointer;
	}
	.hint-act:focus-visible,
	.hint-close:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.hint {
			animation: hint-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
	}
	@keyframes hint-in {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	.bar-right {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
	.pill,
	.round {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 52px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.pill {
		padding: 0 28px;
		text-decoration: none;
	}
	.round {
		width: 52px;
		padding: 0;
	}
	a.round {
		text-decoration: none;
	}
	.share-label {
		display: none;
	}
	@media (min-width: 641px) {
		.round.share {
			gap: 8px;
			width: auto;
			padding: 0 22px;
		}
		.share-label {
			display: inline;
		}
	}
	.pill:hover,
	.round:hover {
		background: var(--bg-sunken);
	}
	.pill:focus-visible,
	.round:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (max-width: 640px) {
		.cover,
		.skeleton .bone.banner {
			width: calc(100% + 2 * var(--bg-page-x));
			height: calc(150px + env(safe-area-inset-top));
			margin: -8px calc(-1 * var(--bg-page-x)) 0;
			border-radius: 0;
		}
		.id {
			gap: 12px;
			margin: -27px 0 0 -4px;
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
		.about {
			padding-inline: 0;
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
			justify-self: stretch;
		}
		.bar-left .pill {
			width: 100%;
		}
		.bar .pill,
		.bar .round {
			position: relative;
			height: 40px;
			font-size: 15px;
			font-weight: 600;
		}
		.bar .round {
			width: 40px;
		}
		.bar .pill::after,
		.bar .round::after {
			content: '';
			position: absolute;
			inset: -3px;
		}
		.bar-right {
			gap: 8px;
		}
		.bar-mid {
			grid-area: mid;
			display: flex;
			justify-content: center;
			margin-inline: calc(-1 * var(--bg-page-x));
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
		.bar-left {
			grid-area: left;
		}
		.bar-right {
			grid-area: right;
		}
	}

	@media (max-width: 720px) {
		:global(body:has(.dock)) .page {
			min-height: calc(100svh - 92px - env(safe-area-inset-bottom));
		}
		:global(html:has(.page.still)) {
			overflow: hidden;
			overscroll-behavior: none;
		}
		:global(body:has(.page.still)) {
			padding-bottom: 0;
		}
		:global(body) .page.still {
			height: 100dvh;
			min-height: 0;
			overflow: hidden;
		}
		.still .content {
			flex: 1;
			min-height: 0;
			padding-bottom: 0;
		}
		.still .hero {
			flex: 0 0 auto;
		}
		.still .public {
			flex: 1;
			min-height: 0;
			overflow-y: auto;
			overscroll-behavior: contain;
			padding-bottom: calc(92px + env(safe-area-inset-bottom));
		}
		.public :global(.empty) {
			padding-block: 12px;
		}
		.public :global(.empty .art) {
			width: clamp(88px, 16svh, 160px);
			height: clamp(88px, 16svh, 160px);
		}
	}

	.private {
		display: flex;
		flex-direction: column;
		gap: 40px;
	}
	.public {
		scroll-margin-top: 96px;
	}
	.hosting {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 32px;
	}
	@media (min-width: 900px) {
		.hosting {
			grid-template-columns: minmax(0, 1fr) minmax(360px, 38%);
		}
	}
	.pms {
		grid-column: 1 / -1;
	}
	.first-listing {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.skeleton {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.bone {
		display: block;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
	}
	.bone.banner {
		width: 100%;
		height: 300px;
		margin: -8px 0 0;
		border-radius: 0 0 24px 24px;
		background-image: none;
	}
	.bone.line {
		width: 30%;
		height: 16px;
	}
	.bone.line.wide {
		width: 50%;
		height: 32px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.bone {
			animation: pulse 1.4s ease-in-out infinite;
		}
	}
	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}
</style>
