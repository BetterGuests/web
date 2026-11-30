<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { Button, TextField } from '#lib/brand/index.ts';
	import Footer from '#lib/components/Footer.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
	import { FAQ_TOPICS, searchFaq } from '#lib/support/faq.ts';
	import { openLiveChat } from '#lib/support/liveChat.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';

	let { data }: PageProps = $props();

	const LEAD = 'Answers to common questions, and ways to reach us.';
	const TOPIC_ART: Readonly<Record<string, string>> = {
		booking: '/icons/leather-suitcase.png',
		cancellations: '/icons/desk-bell.webp',
		cashback: '/icons/money-bag.webp',
		verification: '/icons/id-card.webp',
		hosting: '/icons/house.webp',
		safety: '/icons/verified-shield.png'
	};

	let query = $state('');
	let opening = $state(false);
	let chatFailed = $state(false);
	let activeTopic = $state<string | null>(null);
	const topics = $derived(searchFaq(FAQ_TOPICS, query));
	const matches = $derived(topics.reduce((total, topic) => total + topic.questions.length, 0));

	function showTopic(id: string) {
		activeTopic = id;
		const section = document.getElementById(id);
		if (!section) return;
		const first = section.querySelector('details');
		if (first) first.open = true;
		section.scrollIntoView({
			behavior: prefersReducedMotion() ? 'auto' : 'smooth',
			block: 'start'
		});
		first?.querySelector('summary')?.focus({ preventScroll: true });
	}

	function pickTopic(event: MouseEvent, id: string) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		void goto(resolve(`/help#${id}`), { state: page.state, shallow: true, replace: true });
		showTopic(id);
	}

	onMount(() => {
		const id = window.location.hash.slice(1);
		if (!FAQ_TOPICS.some((topic) => topic.id === id)) return;
		void tick().then(() => {
			showTopic(id);
		});
	});

	async function startChat() {
		if (!data.liveChat) return;
		opening = true;
		chatFailed = false;
		try {
			await openLiveChat(data.liveChat);
		} catch {
			chatFailed = true;
		} finally {
			opening = false;
		}
	}
</script>

<svelte:head>
	<title>Help and support · Better Guests</title>
	<meta name="description" content={LEAD} />
</svelte:head>

<div class="shell">
	<SiteBar back />
	<main>
		<header class="head">
			<h1>Help and support</h1>
			<p class="lead">{LEAD}</p>
			<TextField label="Search questions" enterkeyhint="search" bind:value={query} />
			<p class="count" role="status">
				{#if query.trim()}
					{matches === 1 ? '1 answer' : `${matches} answers`}
				{/if}
			</p>
		</header>

		{#if !query.trim()}
			<nav class="topics" aria-label="Question topics">
				{#each FAQ_TOPICS as topic (topic.id)}
					<a
						href="#{topic.id}"
						aria-current={activeTopic === topic.id ? 'true' : undefined}
						onclick={(event) => {
							pickTopic(event, topic.id);
						}}
					>
						<img src={TOPIC_ART[topic.id]} alt="" width="48" height="48" />
						<span>{topic.title}</span>
					</a>
				{/each}
			</nav>
		{/if}

		{#each topics as topic (topic.id)}
			<section id={topic.id} aria-labelledby="{topic.id}-title">
				<h2 id="{topic.id}-title">
					<img src={TOPIC_ART[topic.id]} alt="" width="36" height="36" loading="lazy" />
					{topic.title}
				</h2>
				{#each topic.questions as entry (entry.question)}
					<details>
						<summary>{entry.question}</summary>
						<div class="answer">
							<p>{entry.answer}</p>
						</div>
					</details>
				{/each}
			</section>
		{:else}
			<p class="none">No answers match “{query.trim()}”. Try other words, or contact us below.</p>
		{/each}

		<section id="contact" aria-labelledby="contact-title">
			<h2 id="contact-title">Still need help?</h2>
			<div class="cards">
				{#if data.liveChat}
					<article>
						<img src="/icons/chat-bubble.webp" alt="" width="48" height="48" />
						<h3>Live chat</h3>
						<p>
							Chat is run by tawk.to. It loads and sets its own cookies only after you start it.
							<a href={resolve('/[slug]', { slug: 'privacy' })}>Privacy policy</a>
						</p>
						<Button size="md" loading={opening} onclick={startChat}>Start chat</Button>
						{#if chatFailed}
							<p class="failed" role="alert">
								Chat did not load. Check your ad blocker, or email us.
							</p>
						{/if}
					</article>
				{/if}
				<article>
					<img src="/icons/app-mail.png" alt="" width="48" height="48" />
					<h3>Email</h3>
					<p>We reply within one business day. Include your trip dates if it is about a booking.</p>
					<a class="email" href="mailto:{CONTACT_SUPPORT}">{CONTACT_SUPPORT}</a>
				</article>
				<article>
					<img src="/icons/camp-lantern.webp" alt="" width="48" height="48" />
					<h3>In an emergency</h3>
					<p>If anyone is in danger, call local emergency services first. Then tell us.</p>
				</article>
			</div>
		</section>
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
	main {
		box-sizing: border-box;
		width: 100%;
		max-width: 880px;
		padding: 32px clamp(16px, 4vw, 40px) 64px;
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	h1 {
		margin: 0;
		font-size: clamp(40px, 6vw, 64px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1;
	}
	.lead {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 20px;
		line-height: 1.4;
	}
	.count {
		min-height: 20px;
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 14px;
	}
	.topics {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding: 4px 0 32px;
	}
	h2 img,
	.topics img,
	article img {
		object-fit: contain;
	}
	h2:has(img) {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.topics a {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 44px;
		padding: 0 16px 0 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		color: var(--bg-ink);
		font-size: 13px;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		user-select: none;
		transition:
			background-color var(--motion-base) var(--ease-out),
			box-shadow var(--motion-base) var(--ease-out),
			color var(--motion-base) var(--ease-out),
			scale var(--motion-press) var(--ease-out);
	}
	.topics img {
		width: 28px;
		height: 28px;
	}
	.topics a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.topics a:hover {
			box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		}
	}
	.topics a[aria-current='true'] {
		background: var(--bg-primary);
		box-shadow: inset 0 0 0 1px var(--bg-primary);
		color: var(--bg-on-primary);
	}
	section {
		padding: 28px 0 12px;
		border-top: 1px solid var(--bg-hairline);
		scroll-margin-top: 96px;
	}
	h2 {
		margin: 0 0 8px;
		font-size: 20px;
		font-weight: 600;
	}
	details {
		border-bottom: 1px solid var(--bg-hairline);
	}
	details:last-child {
		border-bottom: 0;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 56px;
		font-size: 17px;
		font-weight: 500;
		line-height: 1.4;
		list-style: none;
		cursor: pointer;
		user-select: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::after {
		content: '+';
		flex-shrink: 0;
		color: var(--bg-ink-3);
		font-size: 24px;
		font-weight: 400;
		line-height: 1;
	}
	details[open] summary::after {
		rotate: 45deg;
	}
	summary:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	p {
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.65;
	}
	details::details-content {
		display: grid;
		grid-template-rows: 0fr;
		opacity: 0;
	}
	details[open]::details-content {
		grid-template-rows: 1fr;
		opacity: 1;
	}
	.answer {
		min-height: 0;
		overflow: hidden;
	}
	.answer p {
		margin: 0;
		padding-bottom: 20px;
		overflow-wrap: anywhere;
	}
	@media (prefers-reduced-motion: no-preference) {
		.topics a:active {
			scale: 0.95;
		}
		summary::after {
			transition: rotate var(--spring-bouncy-time) var(--spring-bouncy);
		}
		details::details-content {
			transition:
				grid-template-rows var(--spring-smooth-time) var(--ease-out),
				opacity var(--motion-slow) var(--ease-out),
				content-visibility var(--spring-smooth-time) allow-discrete;
		}
	}
	.none {
		margin: 0 0 32px;
	}
	.cards {
		display: flex;
		gap: 12px;
		padding-top: 8px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	article {
		display: flex;
		flex: 1 0 min(240px, 80%);
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		box-sizing: border-box;
		padding: var(--bg-space-card);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		scroll-snap-align: start;
	}
	h3 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
	}
	article p {
		flex: 1;
		margin: 0;
		font-size: 15px;
	}
	article a {
		color: var(--bg-ink);
		text-underline-offset: 3px;
	}
	.email {
		font-size: 14px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	article .failed {
		flex: 0;
		color: var(--bg-error);
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 720px) {
		main {
			padding: 12px 20px 48px;
		}
		h1 {
			font-size: 34px;
		}
		.head {
			gap: 10px;
		}
		.lead {
			margin-bottom: 8px;
			font-size: 16px;
		}
		.count:empty {
			display: none;
		}
		.topics {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 10px;
			padding: 20px 0 28px;
		}
		.topics a {
			flex-direction: column;
			justify-content: flex-start;
			gap: 8px;
			height: auto;
			padding: 14px 8px 12px;
			border-radius: 18px;
			font-size: 13px;
			line-height: 1.3;
			text-align: center;
			text-wrap: balance;
			white-space: normal;
		}
		.topics img {
			width: 48px;
			height: 48px;
		}
		section {
			padding: 24px 0 4px;
		}
		h2 {
			margin-bottom: 4px;
			font-size: 19px;
		}
		summary {
			min-height: 60px;
			padding-block: 4px;
			font-size: 16px;
		}
		.cards {
			padding-block: 12px;
		}
		.foot {
			padding: 0;
		}
	}
</style>
