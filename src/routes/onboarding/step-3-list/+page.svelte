<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { isPmsConnected } from '#lib/api/hostBilling.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import AddPlaceCard from '#lib/components/AddPlaceCard.svelte';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import OnboardingShell from '#lib/components/OnboardingShell.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { followPhotoCopying } from '#lib/stays/photoCopying.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const CONNECT_PATH = '/onboarding/step-2-import';
	const NEXT_PATH = '/onboarding/step-4-card';

	let loading = $state(true);
	let failed = $state(false);
	let listings = $state<HostListing[]>([]);

	async function load() {
		loading = true;
		failed = false;
		try {
			const [connected, found] = await Promise.all([isPmsConnected(), listHostListings()]);
			if (!connected) {
				await goto(resolve(CONNECT_PATH), { replace: true });
				return;
			}
			listings = found;
		} catch (error) {
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH as '/'), { replace: true });
				return;
			}
			failed = true;
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
		return followPhotoCopying();
	});
</script>

<svelte:head>
	<title>List your places · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<OnboardingShell current="list">
	{#if loading}
		<Skeleton height="220px" radius="var(--bg-radius-card)" />
	{:else if failed}
		<RetryCard message="We could not load this step." busy={false} onretry={load} />
	{:else}
		<h1>List your places</h1>
		<p class="intro">Check your places, or bring in more.</p>
		<ul class="bg-stay-list places" aria-label="Your places" use:dragScroll>
			{#each listings as listing (listing.id)}
				<li class="bg-stay-item"><HostPlaceCard {listing} /></li>
			{/each}
			<li class="bg-stay-item">
				<AddPlaceCard />
			</li>
		</ul>
		<Button href={resolve(NEXT_PATH as '/')}>Continue</Button>
	{/if}
</OnboardingShell>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	h1 {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.intro {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.places {
		--stay-column: 168px;
		padding-inline: var(--stay-focus-room);
		margin-inline: calc(-1 * var(--stay-focus-room));
		height: fit-content;
	}
	.places :global(.create-card) {
		height: 100%;
		min-height: var(--stay-column);
		aspect-ratio: auto;
	}
</style>
