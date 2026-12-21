<script lang="ts">
	import { resolve } from '$app/paths';
	import { page as current } from '$app/state';
	import type { PageProps } from './$types';
	import { Button } from '#lib/brand/index.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import {
		ID_CHECK_NOTE,
		IMPORTED,
		LIMITS,
		NOT_IMPORTED,
		PROBLEMS
	} from '#lib/content/pmsGuides.ts';

	let { data }: PageProps = $props();
	const provider = $derived(data.provider);
	const guide = $derived(data.guide);
	const connection = $derived(provider.connection);
	const fields = $derived(
		connection
			? [connection.accountLabel, connection.secretLabel].filter(Boolean).join(' and ')
			: ''
	);
	const lead = $derived(
		connection
			? `Copy your ${fields} from ${provider.name}, and Better Guests turns your places into drafts you can check and publish.`
			: `Sign in on ${provider.name}, and Better Guests turns your places into drafts you can check and publish.`
	);
</script>

<svelte:head>
	<title>Connect {provider.name} · Better Guests</title>
	<meta name="description" content={lead} />
</svelte:head>

<div class="shell">
	{#if current.data.visitor?.waitlisted}
		<Logo />
	{:else}
		<SiteBarSlot />
	{/if}
	<main class="doc">
		<header class="head">
			<img src={provider.art} alt="" width="56" height="56" style:background={provider.fill} />
			<h1 class="serif">Connect {provider.name}</h1>
			<p class="lead">{lead}</p>
		</header>

		<section>
			<h2>Before you start</h2>
			<ul>
				{#each guide.before as item (item)}
					<li>{item}</li>
				{/each}
				<li>{ID_CHECK_NOTE}</li>
			</ul>
		</section>

		{#if guide.walkthrough}
			<section>
				<h2>With pictures</h2>
				<ol class="pictures">
					{#each guide.walkthrough as shot (shot.picture)}
						<li>
							<figure>
								<img src={shot.picture} alt={shot.alt} width="640" height="400" loading="lazy" />
								<figcaption>{shot.text}</figcaption>
							</figure>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		<section>
			<h2>Connect</h2>
			<ol>
				{#if connection}
					{#each connection.steps as step (step)}
						<li>{step}</li>
					{/each}
					<li>
						In Better Guests, open the import step, choose {provider.name}, enter the {fields}, and
						select Find my places.
					</li>
				{:else}
					<li>In Better Guests, open the import step and choose {provider.name}.</li>
					<li>Select Continue to {provider.name}, sign in there and approve access.</li>
					<li>You come back to Better Guests with your places listed.</li>
				{/if}
				<li>
					Choose the places to import. If a place is missing beds, bathrooms or a type, add them.
				</li>
				<li>Select Import. Your places appear as drafts.</li>
			</ol>
			<div class="action">
				<Button href={resolve('/onboarding/step-2-import')}>Open the import step</Button>
			</div>
		</section>

		<section>
			<h2>What comes across</h2>
			<ul>
				{#each IMPORTED as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
			<h3>What doesn’t</h3>
			<ul>
				{#each NOT_IMPORTED as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
			<h3>Good to know</h3>
			<ul>
				{#each LIMITS as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</section>

		<section>
			<h2>If something goes wrong</h2>
			<dl>
				{#each PROBLEMS as problem (problem.shown)}
					<dt>“{problem.shown}”</dt>
					<dd>{problem.meaning} {problem.fix}</dd>
				{/each}
			</dl>
		</section>

		<section>
			<h2>Afterwards</h2>
			<p>{guide.afterwards}</p>
			<p>
				To bring in more places later, run the import again. Places you already have are skipped.
			</p>
		</section>

		<section>
			<h2>From {provider.name}</h2>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<ul>
				{#each guide.docs as link (link.href)}
					<li><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a></li>
				{/each}
			</ul>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</section>
	</main>
	<div class="foot">
		<Footer />
	</div>
</div>

<style>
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
	.head img {
		border-radius: 14px;
	}
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		letter-spacing: -0.06em;
	}
	h1 {
		margin: 0;
		font-size: clamp(36px, 6vw, 56px);
		line-height: 1;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 20px;
		line-height: 1.4;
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
	h3 {
		margin: 20px 0 8px;
		font-size: 16px;
		font-weight: 600;
	}
	p,
	li,
	dd {
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.65;
	}
	p {
		margin: 0 0 12px;
	}
	ul,
	ol {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding-left: 20px;
	}
	dl {
		margin: 0;
	}
	dt {
		margin-top: 16px;
		font-weight: 600;
	}
	dd {
		margin: 4px 0 0;
	}
	a {
		color: var(--bg-ink);
	}
	.action {
		margin-top: 20px;
	}
	.pictures {
		gap: 28px;
	}
	figure {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
	}
	figure img {
		width: 100%;
		height: auto;
		border-radius: 12px;
	}
	figcaption {
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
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
