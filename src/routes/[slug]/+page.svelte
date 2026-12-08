<script lang="ts">
	import type { PageProps } from './$types';
	import { page as current } from '$app/state';
	import Footer from '#lib/components/Footer.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { UPDATED } from '#lib/content/legal.ts';

	let { data }: PageProps = $props();
	const page = $derived(data.page);
</script>

<svelte:head>
	<title>{page.title} · Better Guests</title>
	<meta name="description" content={page.lead} />
</svelte:head>

<div class="shell">
	{#if current.data.visitor?.waitlisted}
		<Logo />
	{:else}
		<SiteBarSlot />
	{/if}
	<main class="doc">
		<header class="head">
			<h1 class="serif">{page.title}</h1>
			<p class="lead">{page.lead}</p>
			{#if page.legal}
				<span class="updated">Last updated {page.updated ?? UPDATED}</span>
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
	<div class="foot">
		<Footer />
	</div>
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
		font-family: var(--bg-sans);
		font-weight: 500;
		letter-spacing: -0.06em;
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
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
