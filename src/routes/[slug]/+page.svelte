<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { UPDATED, legalFooterLinks } from '#lib/content/legal.ts';
	import { openCookieSettings } from '#lib/content/consent.svelte.ts';

	let { data }: PageProps = $props();
	const page = $derived(data.page);
</script>

<svelte:head>
	<title>{page.title} · Better Guests</title>
	<meta name="description" content={page.lead} />
</svelte:head>

<div class="shell">
	<SiteBar back />
	<main class="doc">
		<header class="head">
			<h1 class="serif">{page.title}</h1>
			<p class="lead">{page.lead}</p>
			{#if page.legal}
				<span class="updated">Last updated {UPDATED}</span>
			{/if}
		</header>
		{#each page.sections as section (section.heading)}
			<section>
				<h2>{section.heading}</h2>
				{#each section.body ?? [] as paragraph (paragraph)}
					<p>{paragraph}</p>
				{/each}
				{#if section.list}
					<ul>
						{#each section.list as item (item)}
							<li>{item}</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/each}
	</main>
	<footer class="foot">
		<nav aria-label="Policies">
			{#each legalFooterLinks as link (link.href)}
				<a href={resolve('/[slug]', { slug: link.href.slice(1) })}>{link.label}</a>
			{/each}
			<button type="button" class="cookie-settings" onclick={openCookieSettings}>
				Cookie settings
			</button>
		</nav>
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
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}
	.doc {
		box-sizing: border-box;
		width: 100%;
		max-width: 760px;
		padding: 32px clamp(16px, 4vw, 40px) 64px;
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-bottom: 40px;
	}
	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		letter-spacing: -0.03em;
	}
	h1 {
		margin: 0;
		font-size: clamp(40px, 6vw, 64px);
		line-height: 1;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 20px;
		line-height: 1.4;
	}
	.updated {
		color: var(--bg-ink-3);
		font-size: 14px;
	}
	section {
		padding: 28px 0;
		border-top: 1px solid var(--bg-hairline);
	}
	h2 {
		margin: 0 0 12px;
		font-size: 20px;
		font-weight: 600;
	}
	p,
	li {
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.65;
	}
	p {
		margin: 0 0 12px;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding-left: 20px;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		padding: 32px var(--bg-page-x) 48px;
		border-top: 1px solid var(--bg-hairline);
	}
	.foot nav {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 28px;
		font-size: 14px;
	}
	.foot a {
		color: inherit;
		text-decoration: none;
		white-space: nowrap;
	}
	.cookie-settings {
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
	}
	.cookie-settings:focus-visible,
	.foot a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (hover: hover) {
		.foot a:hover {
			color: var(--bg-ink-2);
		}
	}
</style>
