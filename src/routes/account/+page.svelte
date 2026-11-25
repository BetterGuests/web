<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { useClerkContext } from 'svelte-clerk/client';
	import { openAuth } from '#lib/auth/authOverlay.svelte.ts';
	import { readProfileDetails } from '#lib/auth/profileDetails.ts';
	import { loadVerificationFor, verification } from '#lib/auth/verificationState.svelte.ts';
	import { Avatar, Button, Segmented } from '#lib/brand/index.ts';
	import BannerCropper from '#lib/components/BannerCropper.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ProfileStaysRow from '#lib/components/ProfileStaysRow.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import WishlistGrid from '#lib/components/WishlistGrid.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import { savedStayIds } from '#lib/stays/savedStays.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { loadViewedStays, viewedStays } from '#lib/stays/viewedStays.svelte.ts';
	import { loadWishlists, wishlists } from '#lib/stays/wishlists.svelte.ts';
	import { banner, clearBanner, loadBanner, saveBanner } from '#lib/ui/banner.svelte.ts';
	import { openSettings } from '#lib/ui/settingsOverlay.svelte.ts';

	const PUBLIC_TABS = [
		{ value: 'wishlists', label: 'Wishlists' },
		{ value: 'trips', label: 'Trips' },
		{ value: 'listings', label: 'Listings' },
		{ value: 'reviews', label: 'Reviews' }
	];
	const WISHLIST_ANCHORS = ['saved', 'viewed', 'wishlists'];
	const COPIED_NOTICE_MS = 2000;
	const HINT_KEY = 'bg.hint.profile-details';

	let { data }: PageProps = $props();

	const ctx = useClerkContext();
	const user = $derived(ctx.user);
	const signedOut = $derived(ctx.auth.userId === null);
	const ready = $derived(ctx.auth.userId !== undefined && ctx.auth.userId !== null && !!user);

	let stays = $state<Stay[]>([]);
	let staysLoaded = $state(false);
	let publicTab = $state('wishlists');
	let copied = $state(false);
	let bannerOpen = $state(false);
	let hintDismissed = $state(true);
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;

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
	const staysById = $derived(new Map(stays.map((stay) => [stay.id, stay])));
	const savedStays = $derived(
		savedStayIds(wishlists.items).flatMap((id) => staysById.get(id) ?? [])
	);
	const viewedList = $derived(viewedStays.ids.flatMap((id) => staysById.get(id) ?? []));
	const coverSrc = $derived(banner.src || (viewedList[0]?.photos[0] ?? savedStays[0]?.photos[0]));
	const stayRowsLoading = $derived(!staysLoaded || !wishlists.loaded || !viewedStays.loaded);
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
		if (signedOut) {
			untrack(() => {
				openAuth();
			});
		}
	});

	$effect(() => {
		const id = ctx.auth.userId;
		if (id) {
			loadVerificationFor(id);
			void loadBanner(id);
		}
	});

	$effect(() => {
		const anchor = page.url.hash.slice(1);
		if (anchor === 'trips') {
			publicTab = 'trips';
		} else if (WISHLIST_ANCHORS.includes(anchor)) {
			publicTab = 'wishlists';
		} else if (anchor === 'listings' || anchor === 'reviews') {
			publicTab = anchor;
		}
		if (!ready || !anchor) return;
		void tick().then(() => {
			document.getElementById('profile-panel')?.scrollIntoView({ block: 'start' });
		});
	});

	function dismissHint() {
		hintDismissed = true;
		try {
			localStorage.setItem(HINT_KEY, '1');
		} catch {
			return;
		}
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
	<title>{fullName} · Better Guests</title>
</svelte:head>

<div class="page">
	<SiteBar back />

	<main class="content">
		{#if signedOut}
			<h1 class="serif">Log in to see <em>your profile.</em></h1>
			<p class="lead" role="status">You need to be logged in to see your profile.</p>
			<Button
				onclick={() => {
					openAuth();
				}}>Log in or sign up</Button
			>
		{:else if !ready}
			<div class="skeleton" role="status" aria-label="Loading your profile">
				<span class="bone banner"></span>
				<span class="bone line wide"></span>
				<span class="bone line"></span>
			</div>
		{:else if user}
			<section class="hero" aria-label="You">
				<button
					type="button"
					class="cover"
					aria-label="Change your banner"
					style:background-image={coverSrc ? `url("${coverSrc}")` : undefined}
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
							aria-label="Change your photo"
							onclick={() => {
								openSettings('profile');
							}}
						>
							<span class="edit-chip" aria-hidden="true"><Icon name="pencil" size={18} /></span>
						</button>
					</span>
					<div class="who">
						<h1 class="serif name">
							<span class="name-text">{fullName}</span>
							{#if verified}
								<span class="verified-badge" role="img" aria-label="ID verified">
									<Stamp size={28} color="var(--bg-verified-ink)" />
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
								<span class="hint-text">Tell hosts and guests a little about you.</span>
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

			<BannerCropper
				bind:open={bannerOpen}
				hasBanner={banner.src !== ''}
				onsave={saveBanner}
				onremove={clearBanner}
			/>

			<div
				id="profile-panel"
				class="public"
				role="tabpanel"
				aria-label={PUBLIC_TABS.find((tab) => tab.value === publicTab)?.label}
			>
				{#if publicTab === 'listings'}
					<ProfileEmpty
						image="/icons/house.webp"
						title="No listings yet"
						message="Places you host will show up here for guests to book."
						actionLabel="List your place"
						href="/host"
					/>
				{:else if publicTab === 'reviews'}
					<ProfileEmpty
						image="/icons/guests.png"
						title="No reviews yet"
						message="Every review here comes from a verified stay."
					/>
				{:else if publicTab === 'wishlists'}
					<div class="private">
						<WishlistGrid {stays} loading={!staysLoaded} />
						<ProfileStaysRow
							id="viewed"
							title="Recently viewed"
							stays={viewedList}
							loading={stayRowsLoading}
							emptyImage="/icons/binoculars.png"
							emptyTitle="No stays viewed yet"
							emptyText="Stays you open will show up here so you can find them again."
						/>
					</div>
				{:else}
					<ProfileEmpty
						image="/icons/leather-suitcase.png"
						title="No upcoming trips"
						message="When you book a stay, your dates, door code and host live here."
						actionLabel="See all trips"
						href={resolve('/trips')}
					/>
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
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 28px;
		box-sizing: border-box;
		width: 100%;
		padding: 8px var(--bg-page-x) 64px;
	}
	.serif {
		margin: 0;
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	h1.serif:not(.name) {
		font-size: 36px;
		line-height: 1;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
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
		height: 220px;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 32px;
		cursor: pointer;
		background-color: var(--bg-sand);
		background-image: linear-gradient(
			135deg,
			var(--bg-sand),
			color-mix(in srgb, var(--bg-accent) 38%, var(--bg-sand))
		);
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
		-webkit-backdrop-filter: blur(12px);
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
		-webkit-backdrop-filter: blur(14px);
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
	.avatar-edit:focus-visible {
		background: color-mix(in srgb, var(--bg-ground) 30%, transparent);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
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
	@media (hover: none) {
		.avatar-edit .edit-chip {
			opacity: 1;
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
		width: max-content;
		max-width: min(420px, calc(100vw - 2 * var(--bg-page-x)));
		padding: 12px 12px 12px 18px;
		border-radius: 18px;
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
	.hint-text {
		min-width: 0;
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
	}
	.round {
		width: 52px;
		padding: 0;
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
		.cover {
			height: 160px;
			border-radius: 24px;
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
			font-size: 18px;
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
			gap: 56px 12px;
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
		.bar-mid {
			grid-area: mid;
			display: flex;
			justify-content: center;
		}
		.bar-left {
			grid-area: left;
		}
		.bar-right {
			grid-area: right;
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
		height: 220px;
		border-radius: 32px;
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
