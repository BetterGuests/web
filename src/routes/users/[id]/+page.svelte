<script lang="ts">
	import type { PageProps } from './$types';
	import { ListingCard } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { formatUsd } from '#lib/stays/stayPricing.ts';

	let { data }: PageProps = $props();

	const host = $derived(data.host);
	const initial = $derived(host.name.charAt(0));
	const totalReviews = $derived(host.stays.reduce((sum, stay) => sum + stay.reviewCount, 0));
</script>

<svelte:head>
	<title>{host.name} · Better Guests</title>
</svelte:head>

<div class="page">
	<SiteBar back />

	<main class="main">
		<section class="profile">
			<span class="serif avatar" aria-hidden="true">{initial}</span>
			<div class="who">
				<h1 class="serif">{host.name}</h1>
				<span class="meta"
					>Hosting since {host.since}{host.replies ? ` · ${host.replies}` : ''}</span
				>
				<span class="verified">
					<Stamp size={16} color="var(--bg-verified-ink)" />
					Verified host
				</span>
			</div>
			<dl class="stats">
				<div>
					<dt>Stays</dt>
					<dd class="serif">{host.stays.length}</dd>
				</div>
				<div>
					<dt>Reviews</dt>
					<dd class="serif">{totalReviews}</dd>
				</div>
			</dl>
		</section>

		<section class="listings" aria-labelledby="listings-title">
			<h2 id="listings-title" class="serif">Stays by {host.name}</h2>
			<ul class="grid">
				{#each host.stays as stay (stay.id)}
					<li>
						<ListingCard
							href={`/stays/${stay.id}`}
							title={stay.title}
							imageUrl={stay.photos[0]}
							meta={stay.meta}
							rating={stay.rating}
							reviewCount={stay.reviewCount}
							was={stay.totalWas === null ? undefined : formatUsd(stay.totalWas)}
							price={stay.total === null ? undefined : formatUsd(stay.total)}
							priceUnit="· 3 nights"
						/>
					</li>
				{/each}
			</ul>
		</section>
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
		width: 100%;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 64px;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		padding: 24px var(--bg-page-x) 96px;
	}
	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
	}

	.profile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 28px;
		padding: 32px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.avatar {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 112px;
		height: 112px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 52px;
		line-height: 1;
		text-align: center;
	}
	.who {
		display: flex;
		flex: 1 1 280px;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		min-width: 0;
	}
	h1 {
		margin: 0;
		font-size: clamp(36px, 4vw, 56px);
		line-height: 1;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.verified {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 30px;
		padding: 0 12px 0 9px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 13px;
		font-weight: 500;
		user-select: none;
	}
	.stats {
		display: flex;
		gap: 40px;
		margin: 0;
	}
	.stats dt {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.stats dd {
		margin: 4px 0 0;
		font-size: 36px;
		line-height: 1;
	}

	.listings {
		display: flex;
		flex-direction: column;
		gap: 28px;
	}
	h2 {
		margin: 0;
		font-size: clamp(32px, 3.6vw, 48px);
		font-weight: 400;
		line-height: 1;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 28px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.grid :global(.price strong) {
		color: var(--bg-verified-ink);
	}
</style>
