<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import {
		buyBoost,
		getBoosts,
		resumeBoostRenewal,
		stopBoostRenewal,
		type Boost,
		type BoostOverview,
		type BoostTier
	} from '#lib/api/boosts.ts';
	import { getHostBilling, type HostBilling } from '#lib/api/hostBilling.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { withoutHidden } from '#lib/stays/hiddenListings.ts';
	import { cardForListing, cardLabel } from '#lib/billing/card.ts';
	import { Button, Segmented, Toggle } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import { boostPrice, boostStatus, placementLabel } from '#lib/stays/boostCopy.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { openSettings, settingsOverlay } from '#lib/ui/settingsOverlay.svelte.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import BoostSkeleton from '#lib/components/skeletons/BoostSkeleton.svelte';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const DEFAULT_TIER = 'featured';

	let loading = $state(true);
	let failed = $state(false);
	let listings = $state<HostListing[]>([]);
	let overview = $state<BoostOverview>({ tiers: [], boosts: [] });
	let billing = $state<HostBilling | null>(null);
	let picks = $state<Record<string, string>>({});
	let confirming = $state<HostListing | null>(null);
	let confirmOpen = $state(false);
	let autoRenew = $state(true);
	let buying = $state(false);

	const published = $derived(withoutHidden(listings).filter((listing) => listing.published));
	const boostFor = (listingId: string): Boost | undefined =>
		overview.boosts.find((boost) => boost.listingId === listingId);
	const tierFor = (key: string): BoostTier | undefined =>
		overview.tiers.find((tier) => tier.key === key);
	const pickedKey = (listingId: string) => picks[listingId] ?? DEFAULT_TIER;
	const pickedTier = $derived(confirming ? tierFor(pickedKey(confirming.id)) : undefined);
	const chargedCard = $derived(
		billing && confirming ? cardForListing(billing, confirming.id) : null
	);
	const canCharge = $derived(!!billing?.hasCard && !billing.onHold);

	async function load() {
		loading = true;
		failed = false;
		try {
			[listings, overview, billing] = await Promise.all([
				listHostListings(),
				getBoosts(),
				getHostBilling()
			]);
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

	function openBilling() {
		openSettings('billing');
	}

	async function refreshBilling() {
		billing = await getHostBilling().catch(() => billing);
	}

	let settingsWereOpen = false;

	$effect(() => {
		const closed = settingsWereOpen && !settingsOverlay.open;
		settingsWereOpen = settingsOverlay.open;
		if (closed) void untrack(refreshBilling);
	});

	function ask(listing: HostListing) {
		confirming = listing;
		autoRenew = true;
		confirmOpen = true;
	}

	async function confirmBoost() {
		if (!confirming || buying) return;
		buying = true;
		try {
			const bought = await buyBoost(confirming.id, pickedKey(confirming.id), autoRenew);
			overview = { ...overview, boosts: [...overview.boosts, bought] };
			confirmOpen = false;
		} catch (error) {
			showToast(failureOf(error).message || 'The boost did not go through. Try again.');
		} finally {
			buying = false;
		}
	}

	async function toggleRenewal(listingId: string, renew: boolean) {
		try {
			const updated = await (renew ? resumeBoostRenewal(listingId) : stopBoostRenewal(listingId));
			overview = {
				...overview,
				boosts: overview.boosts.map((boost) => (boost.listingId === listingId ? updated : boost))
			};
		} catch (error) {
			showToast(failureOf(error).message || 'We could not update the boost. Try again.');
			await load();
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Boost your listings · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBarSlot />
	<main class="boost-page">
		<h1 class="heading">Boost your listings</h1>
		{#if loading}
			<BoostSkeleton />
		{:else if failed}
			<RetryCard message="We could not load your boosts." busy={false} onretry={load} />
		{:else if published.length === 0}
			<StateScreen
				title="No published listings"
				href={resolve(JOIN_PATH as '/')}
				hrefLabel="List your place"
			/>
		{:else}
			{#if !billing?.hasCard}
				<p class="notice">
					Add a card to boost a listing. <button
						type="button"
						class="open-billing"
						onclick={openBilling}>Add a card</button
					>
				</p>
			{:else if billing.onHold}
				<p class="notice" role="alert">
					A booking fee did not go through. Update your card to boost.
					<button type="button" class="open-billing" onclick={openBilling}>Update card</button>
				</p>
			{/if}
			<ul class="list">
				{#each published as listing (listing.id)}
					{@const boost = boostFor(listing.id)}
					<li class="item">
						<div class="head">
							<h2>{listing.title}</h2>
							<p class="city">{listing.city}</p>
						</div>
						{#if boost}
							<p class="status">
								<strong>{tierFor(boost.tier)?.name ?? 'Boosted'}</strong>
								· {boostStatus(boost.autoRenew, boost.endsAt)}
							</p>
							<Toggle
								label="Renew every 30 days"
								checked={boost.autoRenew}
								divider={false}
								onchange={(checked: boolean) => void toggleRenewal(listing.id, checked)}
							/>
						{:else}
							<Segmented
								label="Boost level"
								mode="radio"
								options={overview.tiers.map((tier) => ({ value: tier.key, label: tier.name }))}
								value={pickedKey(listing.id)}
								onchange={(value: string) => {
									picks[listing.id] = value;
								}}
							/>
							{@const tier = tierFor(pickedKey(listing.id))}
							{#if tier}
								<p class="price">{boostPrice(tier.priceCents)}</p>
								<ul class="places">
									{#each tier.placements as placement (placement)}
										<li>{placementLabel(placement)}</li>
									{/each}
								</ul>
							{/if}
							<Button
								disabled={!canCharge}
								onclick={() => {
									ask(listing);
								}}>Boost</Button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</main>
</div>

<Modal bind:open={confirmOpen} title="Boost this listing" narrow>
	{#if confirming && pickedTier}
		<p class="confirm">
			{confirming.title}: {pickedTier.name}, {boostPrice(pickedTier.priceCents)}. Charged now to
			{chargedCard ? cardLabel(chargedCard) : 'your card'}.
		</p>
		<Toggle label="Renew every 30 days" bind:checked={autoRenew} divider={false} />
	{/if}
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (confirmOpen = false)}>Cancel</Button>
		<Button loading={buying} onclick={confirmBoost}>Pay and boost</Button>
	{/snippet}
</Modal>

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
	.boost-page {
		display: flex;
		flex-direction: column;
		gap: 20px;
		width: 100%;
		max-width: 720px;
		padding: 32px var(--bg-page-x) 128px;
		box-sizing: border-box;
	}
	.heading {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.item {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
	}
	.city,
	.price,
	.status,
	.notice,
	.confirm {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.open-billing {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	.places {
		margin: 0;
		padding-left: 18px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
</style>
