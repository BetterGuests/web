<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import {
		connectChannels,
		getChannelsConnected,
		getPaymentsState,
		getPayoutApplication,
		startPaymentsSetup
	} from '#lib/api/payments.ts';
	import { Button } from '#lib/brand/index.ts';
	import PayoutApplicationForm from '#lib/components/PayoutApplicationForm.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { blankForm, type OnFile, type PayoutForm } from '#lib/payouts/application.ts';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { paymentsCopy, type PaymentsState } from '#lib/stays/paymentsCopy.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const NOT_FOUND = 404;
	const UNPROCESSABLE = 422;
	const JOIN_PATH = '/onboarding/step-1-join';

	let loading = $state(true);
	let failed = $state(false);
	let switchedOff = $state(false);
	let payments = $state<PaymentsState>('not_started');
	let listings = $state<HostListing[]>([]);
	let listed = $state<Record<string, boolean>>({});
	let channelsOff = $state(false);
	let starting = $state(false);
	let connecting = $state<string | null>(null);
	let editing = $state(false);
	let opening = $state(false);
	let form = $state<PayoutForm>(blankForm());
	let onFile = $state<OnFile>({ ssn: [] });

	const HOSTED_STATES: PaymentsState[] = ['ready_to_sign', 'needs_attention'];

	const copy = $derived(paymentsCopy(payments));

	async function loadChannels(all: HostListing[]) {
		const results = await Promise.allSettled(
			all.map(async (listing) => [listing.id, await getChannelsConnected(listing.id)] as const)
		);
		channelsOff = results.some(
			(result) => result.status === 'rejected' && failureOf(result.reason).status === NOT_FOUND
		);
		listed = Object.fromEntries(
			results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
		);
	}

	async function load() {
		loading = true;
		failed = false;
		try {
			listings = await listHostListings();
			try {
				payments = await getPaymentsState();
			} catch (error) {
				if (failureOf(error).status !== NOT_FOUND) throw error;
				switchedOff = true;
			}
			await loadChannels(listings);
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

	async function openTalus() {
		if (starting) return;
		starting = true;
		try {
			window.location.assign(await startPaymentsSetup());
		} catch (error) {
			const { status } = failureOf(error);
			showToast(
				status === UNPROCESSABLE
					? 'Add an email to your account first.'
					: 'We could not reach our payments partner. Try again in a minute.'
			);
			starting = false;
		}
	}

	async function openForm() {
		if (opening) return;
		opening = true;
		try {
			({ form, onFile } = await getPayoutApplication());
			editing = true;
		} catch {
			showToast('We could not load your payout details. Try again in a minute.');
		} finally {
			opening = false;
		}
	}

	function act() {
		if (HOSTED_STATES.includes(payments)) void openTalus();
		else void openForm();
	}

	function saved(state: PaymentsState) {
		payments = state;
		editing = false;
		onFile = { ssn: [] };
		form = blankForm();
		window.scrollTo({ top: 0 });
		if (state === 'in_progress') {
			showToast('Saved. Talus still needs a few details, so take another look.');
		}
	}

	async function listElsewhere(listing: HostListing) {
		if (connecting) return;
		connecting = listing.id;
		try {
			listed[listing.id] = await connectChannels(listing.id);
		} catch (error) {
			showToast(
				failureOf(error).status === UNPROCESSABLE
					? 'Set a nightly price for this place first.'
					: 'We could not list that place. Try again in a minute.'
			);
		} finally {
			connecting = null;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Direct bookings · Better Guests</title>
</svelte:head>

<div class="shell">
	<SiteBarSlot />
	<main class="payments-page">
		<h1 class="heading">Direct bookings</h1>
		{#if loading}
			<p class="note" role="status">Loading…</p>
		{:else if failed}
			<RetryCard message="We could not load your payouts." busy={false} onretry={load} />
		{:else}
			<section class="card">
				{#if switchedOff}
					<h2>Payouts are coming soon</h2>
					<p>Direct bookings are not switched on yet. Check back soon.</p>
				{:else if editing}
					<PayoutApplicationForm
						bind:form
						{onFile}
						onsaved={saved}
						oncancel={() => (editing = false)}
					/>
				{:else}
					<h2>{copy.title}</h2>
					<p>{copy.detail}</p>
					{#if copy.action}
						<Button variant="dark" loading={starting || opening} onclick={act}>
							{copy.action}
						</Button>
					{/if}
					{#if payments === 'ready_to_sign'}
						<Button variant="secondary" size="sm" loading={opening} onclick={openForm}>
							Change my details
						</Button>
					{/if}
				{/if}
			</section>

			{#if listings.length > 0 && !channelsOff}
				<section class="card">
					<h2>List on other sites</h2>
					<p>
						We keep your calendar and nightly price in step, and new bookings from other sites come
						back here.
					</p>
					<ul class="list">
						{#each listings as listing (listing.id)}
							<li class="item">
								<span>{listing.title}</span>
								{#if listed[listing.id]}
									<span class="note">Listed</span>
								{:else}
									<Button
										variant="secondary"
										size="sm"
										loading={connecting === listing.id}
										onclick={() => void listElsewhere(listing)}
									>
										List it
									</Button>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			{/if}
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
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}
	.payments-page {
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
	.card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: 16px;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
</style>
