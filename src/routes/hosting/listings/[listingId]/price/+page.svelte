<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import { fetchListingSetup, setNightlyPrice, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import SlotNumber from '#lib/components/SlotNumber.svelte';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import {
		MEMBER_DISCOUNT_PERCENT,
		memberPriceCents,
		nightlyCents,
		priceInput
	} from '#lib/stays/listingMedia.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let price = $state('');
	let priceMessage = $state('');
	let saving = $state(false);
	let otherSitePrice = $state('');
	let rolling = $state(0);

	const suggestedCents = $derived(memberPriceCents(otherSitePrice));
	const suggestedPrice = $derived(suggestedCents === null ? '' : priceInput(suggestedCents));
	const suggestionInUse = $derived(
		suggestedCents !== null && nightlyCents(price) === suggestedCents
	);

	function useSuggestion() {
		if (suggestedCents === null) return;
		price = suggestedPrice;
		priceMessage = '';
		if (!prefersReducedMotion()) rolling += 1;
	}

	function stopRolling() {
		rolling = 0;
	}

	let failure = $state<unknown>(null);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			setup = await fetchListingSetup(listingId);
			price = priceInput(setup.nightlyCents);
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
		if (cents === setup.nightlyCents) return true;
		saving = true;
		try {
			setup = await setNightlyPrice(listingId, cents);
			return true;
		} catch (error) {
			priceMessage = await explain(error);
			return false;
		} finally {
			saving = false;
		}
	}

	async function toProof(event: SubmitEvent) {
		event.preventDefault();
		if (await storePrice()) {
			await goto(resolve('/hosting/listings/[listingId]/proof', { listingId }));
		}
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
		{:else if phase === 'auth'}
			<p class="lede">Log in to edit your listing.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<p class="lede intro">What a guest pays for one night. You can change it later.</p>
			<form id="price-form" class="block" onsubmit={toProof} novalidate>
				<label class="amount">
					<span class="currency" aria-hidden="true">$</span>
					<span class="field" class:rolling={rolling > 0}>
						<input
							type="text"
							inputmode="decimal"
							autocomplete="off"
							aria-label="US dollars per night"
							aria-invalid={priceMessage ? 'true' : undefined}
							placeholder="0"
							size={Math.max(price.length, 1)}
							bind:value={price}
							oninput={() => {
								priceMessage = '';
								stopRolling();
							}}
						/>
						{#if rolling}
							{#key rolling}
								<SlotNumber value={price} ondone={stopRolling} />
							{/key}
						{/if}
					</span>
				</label>
				<p class="lede">per night, in US dollars</p>
				{#if priceMessage}<p class="error" role="alert">{priceMessage}</p>{/if}
			</form>
			<section class="tip" aria-labelledby="member-tip-title">
				<h2 id="member-tip-title">Price {MEMBER_DISCOUNT_PERCENT}% under Airbnb</h2>
				<p>
					Every guest here has proved who they are. Give them a better price than other sites, and
					they see the saving on your listing.
				</p>
				<label class="other-site">
					<span>Your nightly price on Airbnb or VRBO</span>
					<span class="other-site-field">
						<span aria-hidden="true">$</span>
						<input
							type="text"
							inputmode="decimal"
							autocomplete="off"
							placeholder="0"
							bind:value={otherSitePrice}
						/>
					</span>
				</label>
				{#if suggestedCents !== null}
					<div class="suggestion" aria-live="polite">
						<p>Suggested here: <strong>${suggestedPrice}</strong> a night</p>
						<Button
							variant="ghost"
							size="md"
							type="button"
							onclick={useSuggestion}
							disabled={suggestionInUse}
						>
							{suggestionInUse ? 'Using this price' : `Use $${suggestedPrice}`}
						</Button>
					</div>
				{/if}
			</section>
		{/if}
	</main>

	{#if phase === 'ready' && setup}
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
		overflow-x: hidden;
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
	.field {
		position: relative;
		display: inline-flex;
	}
	.field.rolling input {
		color: transparent;
		caret-color: transparent;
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
	.tip {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-top: 12px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: 18px;
	}
	.tip h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.tip p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.other-site {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.other-site-field {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 10px 14px;
		border: 1px solid var(--bg-hairline);
		border-radius: 12px;
		color: var(--bg-ink);
		font-size: 17px;
	}
	.other-site-field:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.other-site-field input {
		field-sizing: fixed;
		flex: 1;
		width: 100%;
	}
	.suggestion {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.suggestion strong {
		color: var(--bg-ink);
	}
	.error {
		white-space: pre-line;
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
