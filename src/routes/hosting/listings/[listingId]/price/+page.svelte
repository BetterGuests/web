<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		setCleaningFee,
		setMinimumNights,
		setNightlyPrice,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { CLEANING_FEE_PROBLEM, cleaningFeeCents } from '#lib/stays/cleaningFee.ts';
	import { MINIMUM_NIGHTS_PROBLEM, minimumNights } from '#lib/stays/minimumStay.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { nightlyCents, priceInput } from '#lib/stays/listingMedia.ts';
	import { toolSheet } from '#lib/ui/toolSheet.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const sheet = toolSheet();
	const listingId = $derived(sheet?.listingId ?? page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let price = $state('');
	let priceMessage = $state('');
	let fee = $state('');
	let feeMessage = $state('');
	let nights = $state('');
	let nightsMessage = $state('');
	let saving = $state(false);
	let failure = $state<unknown>(null);

	async function load() {
		try {
			setup = await fetchListingSetup(listingId);
			price = priceInput(setup.nightlyCents);
			fee = priceInput(setup.cleaningFeeCents);
			nights = String(setup.minimumNights);
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function explain(error: unknown): Promise<string> {
		const agePath = ageConfirmationPath(error, page.url.pathname);
		if (agePath) {
			await goto(resolve(agePath));
			return '';
		}
		return failureOf(error).message || 'That did not go through. Try again.';
	}

	async function storePrice(): Promise<boolean> {
		if (saving || !setup) return false;
		const cents = nightlyCents(price);
		if (cents === null) {
			priceMessage = 'Enter a price from $1 to $100,000.';
			return false;
		}
		priceMessage = '';
		const feeCents = cleaningFeeCents(fee);
		if (feeCents === null) {
			feeMessage = CLEANING_FEE_PROBLEM;
			return false;
		}
		feeMessage = '';
		const stay = minimumNights(nights);
		if (stay === null) {
			nightsMessage = MINIMUM_NIGHTS_PROBLEM;
			return false;
		}
		nightsMessage = '';
		saving = true;
		try {
			if (cents !== setup.nightlyCents) setup = await setNightlyPrice(listingId, cents);
		} catch (error) {
			priceMessage = await explain(error);
			saving = false;
			return false;
		}
		try {
			if (stay !== setup.minimumNights) setup = await setMinimumNights(listingId, stay);
		} catch (error) {
			nightsMessage = await explain(error);
			saving = false;
			return false;
		}
		try {
			if (feeCents !== setup.cleaningFeeCents) {
				setup = await setCleaningFee(listingId, feeCents);
			}
			return true;
		} catch (error) {
			feeMessage = await explain(error);
			return false;
		} finally {
			saving = false;
		}
	}

	async function toProof(event: SubmitEvent) {
		event.preventDefault();
		if (!(await storePrice())) return;
		if (!sheet) {
			await goto(resolve('/hosting/listings/[listingId]/welcome', { listingId }));
			return;
		}
		showToast('Price saved.', { tone: 'info' });
		sheet.close();
	}

	async function saveAndExit() {
		if (price.trim() !== '' && setup && !(await storePrice())) return;
		await goto(resolve('/account#listings'));
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Price · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<ListingTopBar onexit={saveAndExit} busy={saving} />
	<main class="content">
		{#if phase !== 'error' && phase !== 'loading'}<h1>Set your price</h1>{/if}

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<p class="lede intro">What a guest pays for one night. You can change it later.</p>
			<form id="price-form" class="block" onsubmit={toProof} novalidate>
				<label class="amount">
					<span class="currency" aria-hidden="true">$</span>
					<input
						type="text"
						inputmode="decimal"
						autocomplete="off"
						aria-label="US dollars per night"
						aria-invalid={priceMessage ? 'true' : undefined}
						placeholder="0"
						size={Math.max(price.length, 1)}
						bind:value={price}
						oninput={() => (priceMessage = '')}
					/>
				</label>
				<p class="lede">per night, in US dollars</p>
				{#if priceMessage}<p class="error" role="alert">{priceMessage}</p>{/if}
				<label class="field">
					<span>Minimum stay in nights</span>
					<input
						type="text"
						inputmode="numeric"
						autocomplete="off"
						aria-invalid={nightsMessage ? 'true' : undefined}
						placeholder="1"
						bind:value={nights}
						oninput={() => (nightsMessage = '')}
					/>
				</label>
				{#if nightsMessage}<p class="error" role="alert">{nightsMessage}</p>{/if}
				<label class="field">
					<span>Cleaning fee in US dollars (optional)</span>
					<input
						type="text"
						inputmode="decimal"
						autocomplete="off"
						aria-invalid={feeMessage ? 'true' : undefined}
						aria-describedby="fee-terms"
						placeholder="0"
						bind:value={fee}
						oninput={() => (feeMessage = '')}
					/>
				</label>
				<p class="lede" id="fee-terms">
					Guests pay it with their booking and get it back for chore photos. It splits evenly across
					your chores and replaces cash back amounts. A photo counts unless you reject it within 72
					hours of checkout. You keep the share for a chore with no photo or a rejected one, minus
					our fee. If a stay is cancelled, the guest gets the whole fee back. Changes apply to new
					bookings.
				</p>
				{#if feeMessage}<p class="error" role="alert">{feeMessage}</p>{/if}
			</form>
		{/if}
	</main>

	{#if phase === 'ready' && setup && sheet}
		<Button variant="primary" fullWidth type="submit" form="price-form" loading={saving}>
			Save
		</Button>
	{:else if phase === 'ready' && setup}
		<div class="dock">
			<ListingStepBar fills={mediaFills(setup.photos.length, setup.nightlyCents)} label="Price">
				{#snippet back()}
					<Button
						variant="ghost"
						size="md"
						href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
					>
						Back
					</Button>
				{/snippet}
				<Button variant="primary" size="md" type="submit" form="price-form" loading={saving}>
					Continue
				</Button>
			</ListingStepBar>
		</div>
	{/if}
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		padding: 0 var(--bg-page-x);
		overflow-x: clip;
	}
	.screen :global(.listing-bar) {
		margin-inline: calc(-1 * var(--bg-page-x));
		width: auto;
		align-self: stretch;
	}
	.content:has(:global(.state)),
	.content:has(:global(.loader)) {
		flex: 1;
		justify-content: center;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: auto calc(-1 * var(--bg-page-x)) 0;
		padding-top: 24px;
	}
	.content,
	.block {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.content {
		box-sizing: border-box;
		width: min(100%, 640px);
		margin: 0 auto;
	}
	h1 {
		margin: 4px 0;
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-wrap: balance;
	}
	.block {
		align-items: center;
	}
	.amount {
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: 4px;
		max-width: 100%;
		font-size: clamp(56px, 16vw, 96px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.1;
		cursor: text;
	}
	.amount:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 8px;
		border-radius: 18px;
	}
	input {
		field-sizing: content;
		min-width: 1ch;
		max-width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		letter-spacing: inherit;
		outline: none;
	}
	.field {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		margin-top: 20px;
		font-size: 15px;
		font-weight: 500;
	}
	.field input {
		box-sizing: border-box;
		width: 160px;
		padding: 12px 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: 14px;
		background: var(--bg-ground);
		font-size: 18px;
		letter-spacing: normal;
		text-align: center;
	}
	.field input:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-align: center;
	}
	.lede.intro {
		text-align: start;
	}
	.error {
		white-space: pre-line;
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
