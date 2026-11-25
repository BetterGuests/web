<script lang="ts">
	import type { PageProps } from './$types';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';

	let { data }: PageProps = $props();

	let retrying = $state(false);

	async function retry() {
		retrying = true;
		await refreshAll();
		retrying = false;
	}

	function when(iso: string) {
		const date = new Date(iso);
		return Number.isNaN(date.getTime())
			? ''
			: date.toLocaleString('en-US', {
					month: 'short',
					day: 'numeric',
					hour: 'numeric',
					minute: '2-digit'
				});
	}

	let brokenPhotos = $state<Record<string, boolean>>({});
</script>

<svelte:head>
	<title>Photos waiting · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref="/hosting" title="Photos waiting" />

	<main class="content">
		{#if data.error}
			<h1 class="serif">We could not <em>load this.</em></h1>
			<section class="card notice" role="alert">
				<p class="lede">{describeError(data.error)}</p>
				<Button size="md" loading={retrying} onclick={retry}>Try again</Button>
			</section>
		{:else}
			<h1 class="serif">Photos <em>waiting.</em></h1>
			{#if data.items.length}
				<p class="lede">
					{data.items.length}
					{data.items.length === 1 ? 'photo is' : 'photos are'} waiting for you. Tap one to look.
				</p>
				<ul class="list card">
					{#each data.items as item (item.id)}
						<li>
							<a
								class="item"
								href={resolve('/hosting/reservations/[bookingId]', { bookingId: item.bookingId })}
							>
								<span class="thumb" aria-hidden="true">
									{#if item.photoUrl && !brokenPhotos[item.id]}
										<img
											src={item.photoUrl}
											alt=""
											onerror={() => (brokenPhotos[item.id] = true)}
										/>
									{/if}
								</span>
								<span class="text">
									<span class="label">{item.taskLabel}</span>
									<span class="meta">{item.listingTitle} · {when(item.createdAt)}</span>
								</span>
								<svg
									width="18"
									height="18"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.7"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg
								>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="lede">Nothing is waiting for you. Nice and tidy.</p>
			{/if}
			<Button variant="secondary" size="md" href={resolve('/hosting/payouts')}>Payouts</Button>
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
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.screen {
		max-width: 560px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px max(24px, env(safe-area-inset-bottom));
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h1 {
		margin: 4px 0 0;
		font-size: 36px;
		line-height: 1;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.notice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 16px;
	}
	.list {
		margin: 0;
		padding: 0 14px;
		list-style: none;
	}
	.list li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	.item {
		display: flex;
		align-items: center;
		gap: 14px;
		min-height: 72px;
		color: inherit;
		text-decoration: none;
	}
	.item:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.thumb {
		flex: 0 0 auto;
		width: 52px;
		height: 52px;
		overflow: hidden;
		border-radius: 14px;
		background: var(--bg-sunken);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.label {
		font-size: 15px;
		font-weight: 500;
	}
</style>
