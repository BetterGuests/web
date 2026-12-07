<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { ResolvedPathname } from '$app/types';
	import Stamp from '#lib/components/Stamp.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { legalFooterLinks } from '#lib/content/legal.ts';
	import { tripsHref } from '#lib/stays/wishlistRoutes.ts';
	import { openCookieSettings } from '#lib/content/consent.svelte.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';
	import { isLinkOffered } from '#lib/gate/gate.ts';

	interface FooterLink {
		path: string;
		href: ResolvedPathname;
		label: string;
	}

	const legalSlugLink = (link: { href: string; label: string }): FooterLink => ({
		path: link.href,
		href: resolve('/[slug]', { slug: link.href.slice(1) }),
		label: link.label
	});

	const footerColumns: { title: string; links: FooterLink[] }[] = [
		{
			title: 'Company',
			links: [
				legalSlugLink({ href: '/trust', label: 'Trust and safety' }),
				{ path: '/help', href: resolve('/help'), label: 'Help' },
				{ path: '/play', href: resolve('/play'), label: 'Play the game' }
			]
		},
		{
			title: 'Guests',
			links: [
				{ path: '/map', href: resolve('/map'), label: 'Stays' },
				legalSlugLink({ href: '/ai', label: 'Browse with AI' }),
				{ path: '/trips', href: tripsHref(), label: 'Trips' },
				{ path: '/messages', href: resolve('/messages'), label: 'Messages' },
				{ path: '/account', href: resolve('/account'), label: 'Account' }
			]
		},
		{
			title: 'Hosts',
			links: [
				{
					path: '/onboarding/step-1-join',
					href: resolve('/onboarding/step-1-join'),
					label: 'List your place'
				}
			]
		},
		{
			title: 'Legal',
			links: legalFooterLinks.map(legalSlugLink)
		}
	];

	const closed = $derived(page.data.locked === true || page.data.visitor?.waitlisted === true);
	const offeredColumns = $derived(
		footerColumns
			.map((column) => ({
				...column,
				links: column.links.filter((link) => isLinkOffered(link.path, closed))
			}))
			.filter((column) => column.links.length > 0 || column.title === 'Company')
	);

	const copyrightYear = new Date().getFullYear();
	let flipping = $state(false);
</script>

<footer class="footer">
	<div class="footer-top">
		<a
			class="footer-logo"
			class:flipping
			href={resolve('/')}
			aria-label="better-guests"
			onpointerenter={() => {
				flipping = true;
			}}
			onfocus={() => {
				flipping = true;
			}}
		>
			<Stamp size={44} color="var(--bg-ink)" stamping={flipping} />
			<span class="footer-wordmark">
				<Wordmark
					drawing={flipping}
					ondrawend={() => {
						flipping = false;
					}}
				/>
			</span>
		</a>
		<div class="footer-columns">
			{#each offeredColumns as column (column.title)}
				<nav class="footer-column" class:split={column.title === 'Legal'} aria-label={column.title}>
					<h2>{column.title}</h2>
					{#each column.links as link (link.href)}
						<a href={link.href}>{link.label}</a>
					{/each}
					{#if column.title === 'Company'}
						<button
							type="button"
							class="footer-action"
							onclick={() => {
								openHowItWorks('verification');
							}}
						>
							ID verification
						</button>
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
			<span>© {copyrightYear} better-guests</span>
		</div>
	</div>
</footer>

<style>
	.footer {
		--stitch-inset: 12px;
		--stitch-bottom: var(--stitch-inset);
		position: relative;
		box-sizing: border-box;
		width: 100%;
		--bg-ink: #ffffff;
		--bg-ink-2: rgba(255, 255, 255, 0.84);
		--bg-focus: #ffffff;
		--bg-hairline: rgba(255, 255, 255, 0.28);
		background: radial-gradient(
			120% 160% at 30% 0%,
			#f0701f 0%,
			var(--bg-accent) 55%,
			#c74a08 100%
		);
		border-radius: 24px;
		color: #ffffff;
		font-family: var(--bg-sans);
		font-size: 15px;
	}
	.footer::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background-image: url('/leather-grain.jpg');
		background-size: 220px 220px;
		mix-blend-mode: overlay;
		opacity: 0.22;
		pointer-events: none;
	}
	.footer::after {
		content: '';
		position: absolute;
		top: var(--stitch-inset);
		right: var(--stitch-inset);
		bottom: var(--stitch-bottom);
		left: var(--stitch-inset);
		border: 2px dashed color-mix(in srgb, var(--bg-ink) 28%, transparent);
		border-radius: 14px;
		pointer-events: none;
	}
	.footer-top {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 36px 40px;
		padding: 52px clamp(24px, 5vw, 64px) 32px;
	}
	.footer-logo {
		display: inline-flex;
		align-items: center;
		align-self: start;
		gap: 10px;
		width: fit-content;
		margin-top: -4px;
		color: #ffffff;
	}
	.footer-wordmark {
		display: flex;
		font-size: 26px;
	}
	.footer-columns {
		display: flex;
		flex-wrap: wrap;
		user-select: none;
		gap: 32px clamp(28px, 3vw, 56px);
	}
	.footer-column {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	@media (max-width: 900px) {
		.footer-column.split {
			display: grid;
			grid-template-columns: auto auto;
			align-content: start;
			justify-items: start;
			column-gap: 32px;
		}
		.split h2 {
			grid-column: 1 / -1;
		}
	}
	.footer-column h2 {
		margin: 0 0 4px;
		font-family: var(--bg-sans);
		font-size: 15px;
		font-weight: 500;
		color: var(--bg-ink);
	}
	.footer-bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 0 clamp(24px, 5vw, 64px) 44px;
		color: var(--bg-ink-2);
	}
	.footer-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
	}
	.footer-action,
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
	.footer-action:focus-visible,
	.cookie-settings:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.footer-column a,
	.footer-action,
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
		.footer-action:hover,
		.cookie-settings:hover {
			color: var(--bg-ink);
		}
	}

	.footer-column a,
	.footer-action,
	.cookie-settings {
		padding-bottom: 3px;
		background: linear-gradient(currentColor, currentColor) no-repeat 100% 100% / 0% 1.5px;
	}
	.footer-column a:focus-visible,
	.footer-action:focus-visible,
	.cookie-settings:focus-visible {
		background-position: 0 100%;
		background-size: 100% 1.5px;
		color: var(--bg-ink);
	}
	@media (hover: hover) {
		.footer-column a:hover,
		.footer-action:hover,
		.cookie-settings:hover {
			background-position: 0 100%;
			background-size: 100% 1.5px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.footer-column a,
		.footer-action,
		.cookie-settings {
			transition:
				background-size 420ms cubic-bezier(0.22, 1, 0.36, 1),
				color var(--bg-hover-time) var(--bg-hover-ease);
		}
	}

	@media (min-width: 721px) and (max-width: 900px) {
		.footer-columns {
			display: grid;
			grid-template-columns: repeat(4, auto);
			width: 100%;
			column-gap: 16px;
		}
		.footer-column.split {
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			column-gap: normal;
		}
	}

	@media (max-width: 720px) {
		.footer::after {
			border-width: 1px;
		}
		:global(body:has(.dock):has(.footer)) {
			padding-bottom: 0;
		}
		.footer {
			width: calc(100% + 2 * var(--footer-bleed, 0px));
			margin: 0 calc(var(--footer-bleed, 0px) * -1) var(--footer-bleed-bottom, 0px);
			--stitch-bottom: calc(92px + env(safe-area-inset-bottom) + 12px);
			padding-bottom: calc(92px + env(safe-area-inset-bottom));
			border-radius: 28px 28px 0 0;
		}
		.footer-top {
			flex-direction: column;
			gap: 28px;
			padding: 36px 24px 28px;
		}
		.footer-columns {
			gap: 28px 24px;
		}
		.footer-column.split {
			flex-basis: 100%;
			grid-template-columns: 1fr 1fr;
			column-gap: 24px;
		}
		.footer-column {
			flex: 1 1 calc(50% - 12px);
			gap: 8px;
			font-size: 14px;
			line-height: 24px;
		}
		.footer-column h2 {
			margin: 0 0 4px;
			font-size: 15px;
		}
		.footer-bottom {
			padding: 20px 24px;
			border-top: 1px solid var(--bg-hairline);
		}
	}
</style>
