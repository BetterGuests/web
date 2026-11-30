<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button, TextField } from '#lib/brand/index.ts';
	import EarlyBento from '#lib/components/early/EarlyBento.svelte';
	import EarlyDetails from '#lib/components/early/EarlyDetails.svelte';
	import EarlyReviews from '#lib/components/early/EarlyReviews.svelte';
	import FloatingHouse from '#lib/components/early/FloatingHouse.svelte';
	import HeroReel from '#lib/components/early/HeroReel.svelte';
	import ShareActions from '#lib/components/early/ShareActions.svelte';
	import ShineWord from '#lib/components/early/ShineWord.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import {
		EXAMPLE_BACK_DOLLARS,
		EXAMPLE_PERCENT,
		EXAMPLE_STAY_DOLLARS
	} from '#lib/gate/savingExample.ts';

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

	$effect(() => {
		if (wrongPassword) unlockForm?.scrollIntoView({ block: 'center' });
	});

	const sectionLinks = [
		{ label: 'Features', href: '#features' },
		{ label: 'Reviews', href: '#reviews' },
		{ label: 'How to get in', href: '#how' },
		{ label: 'Questions', href: '#faq' }
	];

	const promises = [
		{
			art: '/icons/verified-shield.png',
			title: 'Know who’s coming.',
			detail: 'Guest ID verification built in.'
		},
		{
			art: '/icons/cash-stack.webp',
			title: 'An easier checkout.',
			detail: 'Guests can earn cash back for the kitchen, the beds and the trash.'
		},
		{
			art: '/icons/house.webp',
			title: 'Your home, your call.',
			detail: 'Only vetted guests. Make your own house rules.'
		}
	];
</script>

<SiteBar gate={{ links: sectionLinks, signedIn, onstart, onsignout }} />

<div class="landing">
	<main>
		<header class="hero">
			<FloatingHouse />
			{#if signedIn}
				<h1>You’re on the <ShineWord word="list" /></h1>
				<div role="status">
					<p class="lead">{listMessage}</p>
				</div>
				<p class="lead">Now bring someone. Send them the link.</p>
				<ShareActions />
			{:else}
				<p class="badge"><span>New</span>Early access is open</p>
				<h1>Better guests get <ShineWord word="rewarded" /></h1>
				<p class="lead">
					Guest ID verification built in. Get on the list now and bring the friends you travel with.
				</p>
				<div class="pledge">
					<p>
						<strong>{EXAMPLE_PERCENT}% off when you stay.*</strong> Only vetted guests. Make your own
						house rules.
					</p>
					<p><strong>Paid a cleaning fee? Chore photos earn it back.</strong></p>
					<small>
						*Example: ${EXAMPLE_BACK_DOLLARS} cash back on a ${EXAMPLE_STAY_DOLLARS} stay, for finishing
						one checkout bundle your host accepts.
					</small>
				</div>
				<div class="actions">
					<Button variant="leather" size="lg" onclick={onstart}>Create your account</Button>
				</div>
				<ShareActions />
			{/if}
		</header>

		<HeroReel />

		<section class="heard" aria-labelledby="heard-title">
			<h2 id="heard-title">We hear you</h2>
			<p class="lead">Opening your door takes trust. We listened, and built for it.</p>
		</section>

		<ul class="promises">
			{#each promises as promise (promise.title)}
				<li>
					<img src={promise.art} alt="" width="64" height="64" loading="lazy" />
					<p><strong>{promise.title}</strong> {promise.detail}</p>
				</li>
			{/each}
		</ul>

		<EarlyBento {signedIn} {onstart} />
		<EarlyReviews />
		<EarlyDetails />

		<section class="invite" aria-labelledby="invite-title">
			<FloatingHouse size={180} lazy />
			<h2 id="invite-title">Know a good guest?</h2>
			<p class="lead">Or a friend with a great place. Send them this page.</p>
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
		gap: 160px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px var(--bg-page-x);
	}
	.landing :global(:is(h1, h2, h3, img, svg, summary, strong, a, .badge, .eyebrow, .soon)) {
		-webkit-user-select: none;
		user-select: none;
	}
	.landing :global(:is(img, svg)) {
		-webkit-user-drag: none;
	}
	main {
		display: flex;
		flex-direction: column;
		gap: 160px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1120px;
		margin-inline: auto;
	}
	.hero,
	.heard,
	.invite {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		text-align: center;
	}
	.hero {
		padding-top: 24px;
		margin-bottom: -88px;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 4px 14px 4px 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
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
	h1 {
		max-width: 12ch;
		margin: 0;
		font-size: clamp(44px, 8vw, 80px);
		font-weight: 500;
		letter-spacing: -0.065em;
		line-height: 1;
		text-wrap: balance;
	}
	.lead {
		max-width: 46ch;
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 18px;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	.pledge {
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-width: 52ch;
	}
	.pledge p {
		margin: 0;
		font-size: 18px;
		font-weight: 500;
		line-height: 1.45;
		text-wrap: balance;
	}
	.pledge strong {
		color: var(--bg-accent);
		font-weight: 600;
	}
	.pledge small {
		color: var(--bg-ink-3);
		font-size: 13px;
		line-height: 1.4;
		text-wrap: balance;
	}
	.actions {
		margin-top: 8px;
	}
	.heard {
		margin-bottom: -104px;
	}
	.promises {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 32px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.promises li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		text-align: center;
	}
	.promises img {
		width: 64px;
		height: 64px;
		object-fit: contain;
	}
	.promises p {
		max-width: 30ch;
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 18px;
		line-height: 1.45;
		text-wrap: balance;
	}
	.promises strong {
		color: var(--bg-ink);
		font-weight: 600;
	}
	h2 {
		margin: 0;
		font-size: clamp(32px, 5vw, 56px);
		font-weight: 500;
		letter-spacing: -0.055em;
		line-height: 1.05;
		text-wrap: balance;
	}
	.password {
		display: flex;
		justify-content: center;
		margin-top: -112px;
	}
	.unlock {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		max-width: 420px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.hero > :global(*) {
			animation: hero-in 800ms cubic-bezier(0.16, 1, 0.3, 1) both;
		}
		.hero > :global(:nth-child(1)) {
			animation-name: house-in;
			animation-duration: 1100ms;
		}
		.hero > :global(:nth-child(2)) {
			animation-delay: 120ms;
		}
		.hero > :global(:nth-child(3)) {
			animation-delay: 200ms;
		}
		.hero > :global(:nth-child(4)) {
			animation-delay: 290ms;
		}
		.hero > :global(:nth-child(5)) {
			animation-delay: 380ms;
		}
		.hero > :global(:nth-child(n + 6)) {
			animation-delay: 470ms;
		}
	}
	@keyframes -global-hero-in {
		from {
			opacity: 0;
			transform: translateY(28px) scale(0.96);
			filter: blur(8px);
		}
	}
	@keyframes -global-house-in {
		from {
			opacity: 0;
			transform: translateY(-40px) scale(0.55) rotate(-10deg);
		}
		60% {
			transform: translateY(4px) scale(1.05) rotate(2deg);
		}
	}

	@media (max-width: 720px) {
		.password {
			margin-top: -72px;
		}
		.landing,
		main {
			gap: 112px;
		}
		.hero {
			margin-bottom: -56px;
			padding-top: 0;
		}
		.heard {
			margin-bottom: -72px;
		}
		.promises {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
