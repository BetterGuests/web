<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { readProfileDetails } from '#lib/auth/profileDetails.ts';
	import { loadVerificationFor, verification } from '#lib/auth/verificationState.svelte.ts';
	import { getOwnProfile } from '#lib/api/publicProfile.ts';
	import { resolve } from '$app/paths';
	import { Avatar, Button } from '#lib/brand/index.ts';
	import { PLEDGE_THANKS } from '#lib/content/pledge.ts';
	import { reviewPledge } from '#lib/ui/pledge.svelte.ts';
	import ProfilePhotoCropper from '#lib/components/ProfilePhotoCropper.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileReviews from '#lib/components/ProfileReviews.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import Stamp from '#lib/components/Stamp.svelte';
	import { tripsHref, wishlistsHref } from '#lib/stays/wishlistRoutes.ts';
	import { profileAnchor } from '#lib/ui/profileAnchor.ts';
	import { openSettings } from '#lib/ui/settingsOverlay.svelte.ts';
	import ProfileSkeleton from '#lib/components/skeletons/ProfileSkeleton.svelte';

	const COPIED_NOTICE_MS = 2000;
	const HINT_KEY = 'bg.hint.profile-details';

	const ctx = useClerkContext();
	const user = $derived(ctx.user);
	const ready = $derived(ctx.auth.userId !== undefined && ctx.auth.userId !== null && !!user);

	let copied = $state(false);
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
	const hasAbout = $derived(details.bio !== '' || details.work !== '' || details.lives !== '');
	const showHint = $derived(!hasAbout && !hintDismissed);

	$effect(() => {
		try {
			hintDismissed = localStorage.getItem(HINT_KEY) === '1';
		} catch {
			hintDismissed = true;
		}
	});

	$effect(() => {
		const id = ctx.auth.userId;
		if (id) {
			loadVerificationFor(id);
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
		const hash = page.url.hash;
		const anchor = profileAnchor(hash);
		if (anchor?.go === 'trips' || anchor?.go === 'wishlists') {
			const destination = anchor.go === 'trips' ? tripsHref() : wishlistsHref();
			untrack(() => void goto(destination, { replace: true }));
			return;
		}
		if (!ready || !hash) return;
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

<div class="page still">
	<span class="toolbar-ground" aria-hidden="true"></span>
	<SiteBarSlot />

	<main class="content">
		{#if !ready}
			<ProfileSkeleton />
		{:else if user}
			<section class="hero" aria-label="You">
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
									<Stamp size={28} color="var(--bg-trust)" />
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
					<div class="bar-right">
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

			<ProfilePhotoCropper bind:open={photoOpen} />

			<section class="pledge" aria-label={PLEDGE_THANKS.title}>
				<span class="pledge-mark" aria-hidden="true"><Icon name="heart" size={22} /></span>
				<div class="pledge-words">
					<h2 class="pledge-title">{PLEDGE_THANKS.title}</h2>
					<p class="pledge-message">{PLEDGE_THANKS.message}</p>
				</div>
				<div class="pledge-actions">
					<Button
						variant="ghost"
						size="sm"
						onclick={() => {
							reviewPledge('guest');
						}}
					>
						Guest pledge
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onclick={() => {
							reviewPledge('host');
						}}
					>
						Host pledge
					</Button>
				</div>
			</section>

			<div id="profile-panel" class="public">
				<ProfileReviews />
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
	.pledge {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
		padding: 16px 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	.pledge-mark {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	.pledge-words {
		flex: 1 1 240px;
		min-width: 0;
	}
	.pledge-title {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
	}
	.pledge-message {
		margin: 2px 0 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.4;
	}
	.pledge-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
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
	.avatar-edit:hover .edit-chip,
	.avatar-edit:focus-visible .edit-chip {
		opacity: 1;
	}
	.ring {
		position: relative;
	}
	.avatar-edit {
		position: absolute;
		inset: 0;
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
		margin: 0;
	}
	.ring {
		display: flex;
		flex: 0 0 auto;
		border-radius: var(--bg-radius-pill);
	}
	.who {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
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
		grid-template-columns: 1fr auto;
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
		corner-shape: var(--bg-corner);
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
		min-height: 32px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.hint-act:hover {
		background: color-mix(in srgb, currentColor 14%, transparent);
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
			translate: 0 -6px;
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
		.id {
			gap: 12px;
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
			grid-template-areas: 'left right';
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

	.public {
		scroll-margin-top: 96px;
	}
</style>
