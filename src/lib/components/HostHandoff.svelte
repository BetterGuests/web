<script lang="ts">
	import { useClerkContext } from 'svelte-clerk/client';
	import { formatRange } from '#lib/api/bookings.ts';
	import {
		DATES_TAKEN,
		checkoutProblem,
		failureDetails,
		type CheckoutGuests,
		type CheckoutProblem,
		type CheckoutQuote,
		type CheckoutQuoteFetcher,
		type CheckoutStay
	} from '#lib/api/checkoutQuote.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import AddEmailModal from '#lib/components/AddEmailModal.svelte';
	import CheckoutPrice from '#lib/components/CheckoutPrice.svelte';
	import CheckoutTransition from '#lib/components/CheckoutTransition.svelte';
	import CheckoutTrouble from '#lib/components/CheckoutTrouble.svelte';
	import { guestsLabel, nightsBetween } from '#lib/requests/nights.ts';
	import { requestPledge } from '#lib/ui/pledge.svelte.ts';

	interface Props {
		listingId: string;
		stay: CheckoutStay;
		guests: CheckoutGuests;
		fetchQuote: CheckoutQuoteFetcher;
	}

	const READING_MS = 1500;

	let { listingId, stay, guests, fetchQuote }: Props = $props();

	const clerk = useClerkContext();
	const signedIn = $derived(Boolean(clerk.auth.userId));
	const email = $derived(clerk.user?.primaryEmailAddress?.emailAddress ?? '');

	let quote = $state.raw<CheckoutQuote | null>(null);
	let problem = $state.raw<CheckoutProblem | null>(null);
	let attempt = $state(0);
	let opening = $state(false);
	let hostPage = $state.raw<CheckoutQuote | null>(null);
	let addingEmail = $state(false);

	const dates = $derived(formatRange(stay.startsOn, stay.endsOn));
	const openedKey = $derived(`bg.host-checkout.${listingId}.${stay.startsOn}.${stay.endsOn}`);
	let opened = $derived(wasOpened(openedKey));

	$effect(() => {
		Boolean([attempt, signedIn]);
		const controller = new AbortController();
		quote = null;
		problem = null;
		fetchQuote(listingId, stay, guests, { reserve: false, signal: controller.signal })
			.then((found) => {
				if (!controller.signal.aborted) quote = found;
			})
			.catch((error: unknown) => {
				if (!controller.signal.aborted) problem = checkoutProblem(failureDetails(error));
			});
		return () => {
			controller.abort();
		};
	});

	function wasOpened(key: string): boolean {
		try {
			return sessionStorage.getItem(key) === '1';
		} catch {
			return false;
		}
	}

	function leave() {
		if (!hostPage) return;
		try {
			sessionStorage.setItem(openedKey, '1');
		} catch {
			void 0;
		}
		window.location.assign(hostPage.bookingUrl);
	}

	function comeBack({ persisted }: PageTransitionEvent) {
		if (!persisted) return;
		opening = false;
		hostPage = null;
		opened = wasOpened(openedKey);
		attempt += 1;
	}

	async function openCheckout() {
		if (opening || !email) return;
		if (!(await requestPledge('guest'))) return;
		opening = true;
		hostPage = null;
		problem = null;
		const read = new Promise((resolve) => setTimeout(resolve, READING_MS));
		try {
			hostPage = await fetchQuote(listingId, stay, guests, { reserve: true });
			if (hostPage.pickDatesAgain || hostPage.bookingEmail) return;
			await read;
			leave();
		} catch (error) {
			opening = false;
			problem = checkoutProblem(failureDetails(error));
		}
	}

	async function signIn() {
		if (await requireAccount()) attempt += 1;
	}
</script>

<svelte:window onpageshow={comeBack} />

<div class="handoff">
	{#if !email}
		<section class="card account" aria-labelledby="handoff-account">
			{#if signedIn}
				<h2 id="handoff-account">Add your email first</h2>
				<p class="muted">Your account needs an email before you can book.</p>
				<Button size="md" variant="secondary" onclick={() => (addingEmail = true)}>Add email</Button
				>
			{:else}
				<h2 id="handoff-account">Sign in first</h2>
				<p class="muted">You need an account to book this place.</p>
				<Button size="md" variant="secondary" onclick={() => void signIn()}>Sign in</Button>
			{/if}
		</section>
	{/if}

	<section class="card" aria-label="Your stay">
		<p class="stay">
			<strong>{dates}</strong>
			<span class="muted">{guestsLabel(guests.adults + guests.children)}</span>
		</p>
		{#if quote}
			<CheckoutPrice {quote} nights={nightsBetween(stay.startsOn, stay.endsOn)} />
			{#if quote.estimate}
				<p class="muted">Your host’s page shows the final total, with any fees and taxes.</p>
			{/if}
		{:else if !problem}
			<p class="hidden-text" role="status">Getting the full price…</p>
			<Skeleton width="100%" height="18px" />
			<Skeleton width="70%" height="18px" />
		{/if}
		{#if problem?.kind === 'taken'}
			<p class="taken" role="alert">{DATES_TAKEN}</p>
		{:else if problem}
			<CheckoutTrouble {problem} onretry={() => (attempt += 1)} onsignin={() => void signIn()} />
		{/if}
	</section>

	{#if opened}
		<p role="status">
			You already opened your host’s checkout. If you paid, don’t pay again. Your host sends your
			confirmation by email.
		</p>
	{/if}
	<Button
		size="md"
		variant={opened ? 'secondary' : 'accent'}
		fullWidth
		disabled={!email || !quote}
		onclick={() => void openCheckout()}
	>
		{opened ? 'Open checkout again' : 'Continue to host’s checkout'}
	</Button>
	<p class="muted">You pay on your host’s secure checkout, not on Better Guests.</p>
</div>

{#if opening}
	<CheckoutTransition
		{dates}
		url={hostPage?.bookingUrl ?? ''}
		pickDatesAgain={hostPage?.pickDatesAgain ?? false}
		bookingEmail={hostPage?.bookingEmail ?? ''}
		onleave={leave}
	/>
{/if}

<AddEmailModal bind:open={addingEmail} user={clerk.user} />

<style>
	.handoff {
		display: flex;
		flex-direction: column;
		gap: 20px;
		font-size: 15px;
		line-height: 1.5;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.account {
		align-items: flex-start;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}
	.stay {
		display: flex;
		flex-direction: column;
	}
	.muted {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.taken {
		font-weight: 600;
	}
	.hidden-text {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
