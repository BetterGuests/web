<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		setBookingLink,
		setMinimumNights,
		setNightlyPrice,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { MINIMUM_NIGHTS_PROBLEM, minimumNights } from '#lib/stays/minimumStay.ts';
	import { bookingLinkNote } from '#lib/stays/hostPage.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { nightlyCents, priceInput } from '#lib/stays/listingMedia.ts';
	import ListingStepSkeleton from '#lib/components/skeletons/ListingStepSkeleton.svelte';
	import ListedElsewhere from '#lib/components/ListedElsewhere.svelte';
	import {
		fetchAirbnbPrice,
		removeAirbnbPrice,
		saveAirbnbPrice,
		connectCalendar
	} from '#lib/api/airbnbPrice.ts';
	import {
		checkElsewhere,
		elsewhereFrom,
		emptyElsewhere,
		type ElsewhereForm,
		type ElsewhereProblems
	} from '#lib/stays/otherListings.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let price = $state('');
	let priceMessage = $state('');
	let nights = $state('');
	let nightsMessage = $state('');
	let link = $state('');
	let linkMessage = $state('');
	let saving = $state(false);
	let failure = $state<unknown>(null);
	let elsewhere = $state<ElsewhereForm>(emptyElsewhere(0));
	let elsewhereProblems = $state<ElsewhereProblems>({});
	let hadAirbnb = false;
	let savedCalendar = '';

	async function load() {
		try {
			setup = await fetchListingSetup(listingId);
			price = priceInput(setup.nightlyCents);
			nights = String(setup.minimumNights);
			link = setup.bookingUrl;
			const airbnb = await fetchAirbnbPrice(listingId);
			hadAirbnb = airbnb !== undefined;
			elsewhere = airbnb
				? elsewhereFrom(airbnb, setup.nightlyCents)
				: emptyElsewhere(setup.nightlyCents);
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
		priceMessage = '';
		nightsMessage = '';
		const cents = nightlyCents(price);
		if (cents === null) {
			priceMessage = 'Enter a price from $1 to $100,000.';
			return false;
		}
		priceMessage = '';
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
			return true;
		} catch (error) {
			nightsMessage = await explain(error);
			return false;
		} finally {
			saving = false;
		}
	}

	async function storeLink(): Promise<boolean> {
		if (!setup || link.trim() === setup.bookingUrl) return true;
		linkMessage = '';
		saving = true;
		try {
			setup = await setBookingLink(listingId, link.trim());
			link = setup.bookingUrl;
			return true;
		} catch (error) {
			linkMessage = await explain(error);
			return false;
		} finally {
			saving = false;
		}
	}

	async function storeElsewhere(): Promise<boolean> {
		const checked = checkElsewhere(elsewhere);
		if (!checked.ok) {
			elsewhereProblems = checked.problems;
			return false;
		}
		saving = true;
		try {
			if (checked.airbnb) {
				await saveAirbnbPrice(listingId, checked.airbnb);
				hadAirbnb = true;
			} else if (hadAirbnb) {
				await removeAirbnbPrice(listingId);
				hadAirbnb = false;
			}
		} catch (error) {
			elsewhereProblems = { airbnbUrl: await explain(error) };
			saving = false;
			return false;
		}
		try {
			if (checked.calendarUrl && checked.calendarUrl !== savedCalendar) {
				const name = elsewhere.choice === 'airbnb' ? 'Airbnb' : 'Other site';
				await connectCalendar(listingId, name, checked.calendarUrl);
				savedCalendar = checked.calendarUrl;
			}
			return true;
		} catch (error) {
			elsewhereProblems = { calendarUrl: await explain(error) };
			return false;
		} finally {
			saving = false;
		}
	}

	async function toPublish(event: SubmitEvent) {
		event.preventDefault();
		if (!(await storePrice())) return;
		if (!(await storeLink())) return;
		if (!(await storeElsewhere())) return;
		await goto(resolve('/hosting/listings/[listingId]/publish', { listingId }));
	}

	async function saveAndExit() {
		if (price.trim() !== '' && setup && !(await storePrice())) return;
		if (!(await storeLink())) return;
		if (setup && !(await storeElsewhere())) return;
		await goto(resolve('/hosting/listings'));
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
			<ListingStepSkeleton step="price" />
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<form id="price-form" class="block" onsubmit={toPublish} novalidate>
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
				<p class="lede">per night</p>
				<ErrorToast message={priceMessage} />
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
				<ErrorToast message={nightsMessage} />
				<section class="booking-page" aria-labelledby="booking-page-heading">
					<h2 id="booking-page-heading">Where guests book and pay you</h2>
					<p>
						Open your booking page. Pick any two dates, then copy the link and paste it here. We
						swap in the dates each guest chooses.
					</p>
					<TextField
						label="Booking page link"
						inputmode="url"
						autocomplete="off"
						spellcheck="false"
						helper={link.trim() === setup.bookingUrl
							? bookingLinkNote(setup.bookingUrl, setup.bookingUrlFillsDates)
							: undefined}
						error={linkMessage}
						bind:value={link}
						oninput={() => (linkMessage = '')}
					/>
				</section>
				<ListedElsewhere bind:form={elsewhere} bind:problems={elsewhereProblems} />
			</form>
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
	.booking-page {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		margin-top: 28px;
	}
	.booking-page h2,
	.booking-page p {
		margin: 0;
	}
	.booking-page h2 {
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.booking-page p {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-align: center;
	}
</style>
