<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { getHostBilling, isPmsConnected, type HostBilling } from '#lib/api/hostBilling.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { listPhotoCopies } from '#lib/api/pms.ts';
	import { cardExpiry, cardLabel, needsNewCard } from '#lib/billing/card.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import CardSetupForm from '#lib/components/CardSetupForm.svelte';
	import OnboardingShell from '#lib/components/OnboardingShell.svelte';
	import PublishPlaces from '#lib/components/PublishPlaces.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import SparkBurst from '#lib/components/SparkBurst.svelte';
	import { draftsToPublish, type Publisher } from '#lib/stays/publishDrafts.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const CONNECT_PATH = '/onboarding/step-2-import';

	let loading = $state(true);
	let failed = $state(false);
	let billing = $state<HostBilling | null>(null);
	let changing = $state(false);
	let celebrating = $state(false);
	let finishing = $state(false);
	let publisher = $state<Publisher>();
	const donePath = $derived(
		page.url.searchParams.get('then') === 'listing' ? '/hosting/new' : '/hosting/listings'
	);

	async function load() {
		loading = true;
		failed = false;
		try {
			const [pmsConnected, saved] = await Promise.all([isPmsConnected(), getHostBilling()]);
			if (!pmsConnected) {
				await goto(resolve(CONNECT_PATH), { replace: true });
				return;
			}
			billing = saved;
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

	function cardSaved(saved: HostBilling) {
		billing = saved;
		changing = false;
		celebrating = true;
	}

	async function finish() {
		if (finishing) return;
		finishing = true;
		try {
			const [listings, copies] = await Promise.all([
				listHostListings(),
				listPhotoCopies().catch(() => [])
			]);
			await publisher?.publish(draftsToPublish(listings, copies));
		} catch (error) {
			showToast(failureOf(error).message || 'We could not publish your places yet.');
		}
		await goto(resolve(donePath as '/'));
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Add a card · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<OnboardingShell current="card">
	{#if loading}
		<Skeleton height="220px" radius="var(--bg-radius-card)" />
	{:else if failed}
		<RetryCard message="We could not load this step." busy={false} onretry={load} />
	{:else}
		<h1>Add a card</h1>
		<p class="intro">
			You need a card to list. When a booking confirms, we charge it 10% of the stay price, not
			counting cleaning.
		</p>
		<section class="card">
			{#if billing?.card && !needsNewCard(billing) && !changing}
				<div class="saved">
					{#if celebrating}<SparkBurst />{/if}
					<svg class="tick" class:draw={celebrating} viewBox="0 0 48 48" aria-hidden="true">
						<circle cx="24" cy="24" r="21" />
						<path d="m15 25 6 6 12-13" pathLength="1" />
					</svg>
					<strong>{cardLabel(billing.card)}</strong>
					<span>Expires {cardExpiry(billing.card)}</span>
				</div>
				<div class="actions">
					<Button variant="ghost" onclick={() => (changing = true)}>Change card</Button>
					<Button loading={finishing} onclick={finish}>Publish and finish</Button>
				</div>
			{:else}
				{#if billing?.hasCard && billing.onHold}
					<p class="error" role="alert">
						A booking fee did not go through. Add your card again to publish and take new bookings.
					</p>
				{/if}
				<CardSetupForm onsaved={cardSaved} />
				{#if changing}
					<Button variant="ghost" onclick={() => (changing = false)}>Back</Button>
				{/if}
			{/if}
		</section>
	{/if}
</OnboardingShell>

<PublishPlaces bind:this={publisher} />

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
	.card {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 24px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	.saved {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		text-align: center;
	}
	.tick {
		width: 56px;
		height: 56px;
		margin-bottom: 8px;
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: no-preference) {
		.draw path {
			stroke-dasharray: 1;
			animation: draw 420ms 160ms ease-out backwards;
		}
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
	}
	.saved span {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.actions {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
</style>
