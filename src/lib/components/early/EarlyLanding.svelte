<script lang="ts">
	import { resolve } from '$app/paths';
	import OtterMotion from '#lib/brand/components/OtterMotion.svelte';
	import { Button, TextField } from '#lib/brand/index.ts';
	import EarlyBento from '#lib/components/early/EarlyBento.svelte';
	import FloatingHouse from '#lib/components/early/FloatingHouse.svelte';
	import Questions from '#lib/components/early/Questions.svelte';
	import { scrollTrail } from '#lib/components/early/scrollTrail.ts';
	import ShareActions from '#lib/components/early/ShareActions.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import {
		FAQ,
		GUEST_REASONS,
		HOST_REASONS,
		IMPORT_PROVIDERS,
		PILLARS,
		STEPS
	} from '#lib/content/hostLanding.ts';

	interface Props {
		signedIn: boolean;
		listMessage: string;
		wrongPassword: boolean;
		onstart: () => void;
		onsignout: () => void;
	}

	let { signedIn, listMessage, wrongPassword, onstart, onsignout }: Props = $props();

	// svelte-ignore state_referenced_locally
	let unlocking = $state(wrongPassword);
	let password = $state('');
	let unlockForm = $state<HTMLFormElement>();
	let heroVideo = $state<HTMLVideoElement>();

	const HERO_PLAYBACK_RATE = 0.8;
	const HERO_LOOP_SECONDS = 30;

	const loopHeroVideo = () => {
		if (heroVideo && heroVideo.currentTime >= HERO_LOOP_SECONDS) heroVideo.currentTime = 0;
	};

	$effect(() => {
		if (heroVideo) heroVideo.playbackRate = HERO_PLAYBACK_RATE;
	});

	$effect(() => {
		if (wrongPassword) unlockForm?.scrollIntoView({ block: 'center' });
	});

	const TRAIL =
		'M500 0 C500 60 250 40 250 125 C250 250 750 250 750 375 C750 500 250 500 250 625 C250 750 750 750 750 875 C750 950 500 940 500 1000';

	let trailProgress = $state<number | null>(null);
	const followTrail = scrollTrail((progress) => (trailProgress = progress));
	const reached = (index: number) =>
		trailProgress === null || trailProgress >= (index + 0.3) / STEPS.length;

	const sectionLinks = [
		{ label: 'Why Better Guests', href: '#why' },
		{ label: 'How it works', href: '#how' },
		{ label: 'Questions', href: '#faq' }
	];
</script>

{#snippet reasonList(reasons: typeof HOST_REASONS)}
	<ul class="reasons">
		{#each reasons as reason (reason.title)}
			<li>
				<svg class="reason-icon" viewBox="0 0 48 48" aria-hidden="true">
					{#each reason.icon as d (d)}
						<path {d} />
					{/each}
				</svg>
				<div class="reason-copy">
					<h3>{reason.title}</h3>
					<p>{reason.text}</p>
				</div>
			</li>
		{/each}
	</ul>
{/snippet}

<SiteBarSlot gate={{ links: sectionLinks, signedIn, onstart, onsignout }} />

<div class="landing">
	<main>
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
			<div class="hero-otter">
				<OtterMotion motion="wave" size="100%" />
			</div>
			<div class="hero-copy">
				{#if signedIn}
					<h1>You’re on the list</h1>
					<div role="status">
						<p class="hero-lead">{listMessage}</p>
					</div>
					<div class="actions">
						<Button variant="leather" size="lg" href={resolve('/play')}>Play while you wait</Button>
					</div>
					<ShareActions />
				{:else}
					<p class="badge"><span>New</span>Early access is open</p>
					<h1>For good hosts, and better guests</h1>
					<p class="hero-lead">
						Guests get a discount up front in exchange for no refunds. Hosts get extra bookings from
						better guests.
					</p>
					<div class="actions">
						<Button variant="leather" size="lg" onclick={onstart}>Create your account</Button>
					</div>
				{/if}
			</div>
		</header>

		<section id="why" class="pillars" aria-label="What you control">
			<ul class="pillar-row">
				{#each PILLARS as pillar (pillar.title)}
					<li class="pillar">
						<img src={pillar.art} alt="" width="72" height="72" loading="lazy" />
						<h3>{pillar.title}</h3>
						<p>{pillar.text}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section class="intro" aria-labelledby="intro-title">
			<h2 id="intro-title">
				Get direct bookings. Keep your house rules. No refund policy. Hosts and better guests only.
			</h2>
		</section>

		<section class="block narrow" aria-labelledby="reasons-title">
			<h2 id="reasons-title">Why host on Better Guests?</h2>
			{@render reasonList(HOST_REASONS)}
		</section>

		<section class="block narrow" aria-labelledby="guest-reasons-title">
			<h2 id="guest-reasons-title">Why book on Better-Guests?</h2>
			{@render reasonList(GUEST_REASONS)}
		</section>

		<EarlyBento />

		<section class="block pms" aria-labelledby="pms-title">
			<div class="block-head">
				<h2 id="pms-title">Import your listings</h2>
				<p>Connect your PMS. No retyping. No PMS? No problem. We have our own.</p>
			</div>
			<ul class="providers">
				{#each IMPORT_PROVIDERS as provider (provider.id)}
					<li class="provider">
						<span class="provider-art" style:background={provider.fill}>
							<img src={provider.art} alt="" width="48" height="48" loading="lazy" />
						</span>
						<span class="provider-name">{provider.name}</span>
					</li>
				{/each}
			</ul>
		</section>

		<section id="how" class="block how" aria-labelledby="how-title">
			<h2 id="how-title">How it works</h2>
			<div class="lane" {@attach followTrail}>
				<svg
					class="path path-track"
					viewBox="0 0 1000 1000"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path d={TRAIL} />
				</svg>
				<svg
					class="path"
					style:clip-path="inset(0 0 {(1 - (trailProgress ?? 1)) * 100}% 0)"
					viewBox="0 0 1000 1000"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path d={TRAIL} />
				</svg>
				<ol class="step-list">
					{#each STEPS as step, index (step.title)}
						<li class="step" class:waiting={!reached(index)}>
							<img src={step.art} alt="" width="72" height="72" loading="lazy" />
							<h3>{step.title}</h3>
							<p>{step.text}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<section class="stand" aria-labelledby="stand-title">
			<div class="stand-copy">
				<h2 id="stand-title">Stop living in fear of bad reviews over nothing.</h2>
				<p>Reward good guests up front and breathe easy during their stay.</p>
				{#if !signedIn}
					<Button variant="leather" size="lg" onclick={onstart}>Create your account</Button>
				{/if}
			</div>
			<div class="stand-otter">
				<OtterMotion motion="surf" label="Otter surfing with a coffee" />
			</div>
		</section>

		<section id="faq" class="block narrow" aria-labelledby="faq-title">
			<div class="faq-head">
				<OtterMotion motion="wave" size="144px" />
				<h2 id="faq-title">Questions</h2>
			</div>
			<Questions questions={FAQ} />
		</section>

		<section class="invite" aria-labelledby="invite-title">
			<FloatingHouse size={180} lazy />
			<h2 id="invite-title">Invite a friend</h2>
			<ShareActions />
			{#if !signedIn}
				<Button variant="leather" size="lg" onclick={onstart}>Create your account</Button>
			{/if}
		</section>

		<div class="password">
			{#if unlocking}
				<form bind:this={unlockForm} class="unlock" method="POST" action={resolve('/early-access')}>
					<TextField
						label="Password"
						type="password"
						name="password"
						autocomplete="current-password"
						bind:value={password}
						error={wrongPassword ? 'That password is not right.' : ''}
						required
					/>
					<Button type="submit" variant="secondary" fullWidth>Enter the site</Button>
				</form>
			{:else}
				<Button variant="ghost" size="md" onclick={() => (unlocking = true)}>
					Have a password?
				</Button>
			{/if}
		</div>
	</main>

	<Footer />
</div>

<style>
	:global(body:has(.landing)) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.landing {
		--footer-bleed: var(--bg-page-x);
		--footer-bleed-bottom: -16px;
		display: flex;
		flex-direction: column;
		gap: 96px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px var(--bg-page-x);
	}
	.landing :global(:is(h1, h2, h3, img, svg, summary, strong, a, .badge)) {
		-webkit-user-select: none;
		user-select: none;
	}
	.landing :global(:is(img, svg)) {
		-webkit-user-drag: none;
	}
	main {
		display: flex;
		flex-direction: column;
		gap: 96px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1120px;
		margin-inline: auto;
	}
	h1,
	h2,
	h3,
	p {
		margin: 0;
	}
	h2 {
		font-size: clamp(32px, 5vw, 56px);
		font-weight: 500;
		letter-spacing: -0.055em;
		line-height: 1.05;
		text-wrap: balance;
	}
	h3 {
		font-size: 19px;
		font-weight: 600;
		line-height: 1.25;
	}
	p {
		color: var(--bg-ink-2);
		font-size: 17px;
		line-height: 1.55;
	}
	ul,
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.hero {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-height: min(70svh, 640px);
		padding: 40px 24px;
		border-radius: 24px;
		background:
			linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.55)),
			url('/photos/hero.jpg') center / cover;
		overflow: hidden;
	}
	.hero-media {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.hero-video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.hero-media::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgba(31, 27, 22, 0.35), rgba(31, 27, 22, 0.65));
	}
	@media (prefers-reduced-motion: reduce) {
		.hero-video {
			display: none;
		}
	}
	.hero-otter {
		position: absolute;
		top: 4px;
		left: 4px;
		z-index: 1;
		width: clamp(72px, 17vw, 200px);
		pointer-events: none;
	}
	@media (min-width: 721px) {
		.hero-otter {
			top: 8px;
			left: 12px;
		}
	}
	.hero-copy {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20px;
		max-width: 760px;
		color: #ffffff;
		text-align: center;
	}
	.hero-copy h1 {
		font-size: clamp(44px, 7vw, 88px);
		font-weight: 500;
		letter-spacing: -0.065em;
		line-height: 0.98;
		text-wrap: balance;
	}
	.hero-lead {
		color: #ffffff;
		font-size: clamp(17px, 2vw, 22px);
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 4px 14px 4px 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
	}
	.badge span {
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-accent);
		color: var(--bg-on-accent);
		font-size: 12px;
		font-weight: 600;
	}
	.actions {
		margin-top: 8px;
	}
	@media (min-width: 721px) {
		.hero {
			padding: 72px 56px;
		}
	}

	.intro {
		max-width: 760px;
		margin-inline: auto;
		text-align: center;
	}

	.pillar-row {
		display: flex;
		gap: 16px;
		margin-inline: calc(-1 * var(--bg-page-x));
		padding: 8px var(--bg-page-x) 24px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--bg-page-x);
		scrollbar-width: none;
	}
	.pillar-row::-webkit-scrollbar {
		display: none;
	}
	.pillar {
		display: flex;
		flex: 0 0 min(280px, 78%);
		flex-direction: column;
		gap: 12px;
		box-sizing: border-box;
		padding: 24px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		scroll-snap-align: start;
	}
	.pillar img {
		width: 72px;
		height: 72px;
		object-fit: contain;
	}
	@media (min-width: 900px) {
		.pillar-row {
			margin-inline: 0;
			padding-inline: 0;
			overflow: visible;
		}
		.pillar {
			flex: 1 1 0;
		}
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}
	.block.pms {
		margin-top: -16px;
	}
	.block.narrow {
		width: 100%;
		max-width: 800px;
		margin-inline: auto;
	}
	#reasons-title,
	#guest-reasons-title {
		text-align: center;
	}
	.reasons {
		padding-inline: 24px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.reasons li {
		display: flex;
		align-items: flex-start;
		gap: 16px;
		padding-block: 20px;
	}
	.reason-icon {
		flex: none;
		width: 32px;
		height: 32px;
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.reason-copy {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.reasons li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	.block-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		text-align: center;
	}
	.providers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 24px 32px;
	}
	.provider {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.provider-art {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		border-radius: var(--bg-radius-chip);
		corner-shape: var(--bg-corner);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		overflow: hidden;
	}
	.provider-art img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.provider-name {
		font-size: 17px;
		font-weight: 500;
	}
	.how h2 {
		text-align: center;
	}
	.lane {
		position: relative;
		width: 100%;
		max-width: 800px;
		margin-inline: auto;
	}
	.path {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--bg-accent);
		stroke-opacity: 0.7;
		stroke-width: 5;
		stroke-dasharray: 1 14;
		stroke-linecap: round;
		pointer-events: none;
	}
	.path path {
		vector-effect: non-scaling-stroke;
	}
	.path-track {
		stroke-opacity: 0.18;
	}
	.step-list {
		position: relative;
		display: grid;
		grid-auto-rows: 1fr;
		gap: 80px;
		padding-block: 40px;
	}
	.step {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		padding: 28px 24px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		text-align: center;
		justify-self: start;
		width: min(320px, 82%);
		transition:
			opacity 0.45s ease,
			transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.step:nth-child(even) {
		justify-self: end;
	}
	.step.waiting {
		opacity: 0;
		transform: translateY(32px) scale(0.96);
	}
	@media (min-width: 721px) {
		.step {
			justify-self: center;
			translate: -50% 0;
		}
		.step:nth-child(even) {
			justify-self: center;
			translate: 50% 0;
		}
	}
	.step img {
		width: 72px;
		height: 72px;
		margin-bottom: 8px;
		object-fit: contain;
	}
	.stand {
		display: flex;
		flex-direction: column;
		gap: 24px;
		box-sizing: border-box;
		padding: 40px 24px;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
		background: var(--bg-ink);
	}
	.stand-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 20px;
	}
	.stand-otter {
		align-self: center;
		width: 100%;
		max-width: 320px;
	}
	.stand h2 {
		color: var(--bg-on-primary);
	}
	.stand p {
		max-width: 640px;
		color: var(--bg-on-primary);
		opacity: 0.8;
	}
	@media (min-width: 721px) {
		.stand {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 32px;
			padding: 56px;
		}
		.stand-copy {
			flex: 1 1 0;
		}
		.stand-otter {
			flex: 0 1 360px;
			max-width: 360px;
		}
	}

	.invite {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		text-align: center;
	}
	.password {
		display: flex;
		justify-content: center;
		margin-top: -48px;
	}
	.unlock {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		max-width: 420px;
	}

	.landing :global(.footer-top) {
		padding-bottom: 64px;
	}
	@media (max-width: 720px) {
		.landing,
		main {
			gap: 64px;
		}
		.landing :global(.footer) {
			--stitch-bottom: 12px;
			padding-bottom: 0;
		}
		.landing :global(.footer-top) {
			padding-bottom: 40px;
		}
	}
</style>
