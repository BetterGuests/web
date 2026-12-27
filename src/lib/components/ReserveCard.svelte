<script lang="ts">
	import {
		DATES_TAKEN,
		checkoutProblem,
		checkoutQuote,
		failureDetails,
		type CheckoutGuests,
		type CheckoutQuote,
		type CheckoutQuoteFetcher,
		type CheckoutStay,
		type FailedCheckout
	} from '#lib/api/checkoutQuote.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Divider, Skeleton } from '#lib/brand/index.ts';
	import CheckoutPrice from '#lib/components/CheckoutPrice.svelte';
	import CheckoutTrouble from '#lib/components/CheckoutTrouble.svelte';
	import { nightsBetween } from '#lib/requests/nights.ts';
	import { requestPledge } from '#lib/ui/pledge.svelte.ts';

	interface Props {
		listingId: string;
		startsOn: string | null;
		endsOn: string | null;
		guests: CheckoutGuests;
		fetchQuote?: CheckoutQuoteFetcher;
		onreserve: (stay: CheckoutStay, guests: CheckoutGuests) => unknown;
	}

	type View =
		| { readonly phase: 'idle' }
		| { readonly phase: 'loading' }
		| { readonly phase: 'ready'; readonly quote: CheckoutQuote }
		| { readonly phase: 'failed'; readonly problem: FailedCheckout }
		| { readonly phase: 'taken' };

	const DEBOUNCE_MS = 400;
	const SKELETON_ROWS = ['58%', '44%', '50%'];

	let {
		listingId,
		startsOn,
		endsOn,
		guests,
		fetchQuote = checkoutQuote,
		onreserve
	}: Props = $props();

	let view = $state<View>({ phase: 'idle' });
	let attempt = $state(0);
	let reserving = $state(false);

	const request = $derived({
		attempt,
		listingId,
		stay: startsOn && endsOn ? { startsOn, endsOn } : null,
		guests: {
			adults: guests.adults,
			children: guests.children,
			infants: guests.infants,
			pets: guests.pets
		}
	});

	$effect(() => {
		const { listingId: id, stay, guests: party } = request;
		if (!stay || stay.startsOn >= stay.endsOn) {
			view = { phase: 'idle' };
			return;
		}
		view = { phase: 'loading' };
		const controller = new AbortController();
		const timer = setTimeout(() => {
			fetchQuote(id, stay, party, { reserve: false, signal: controller.signal })
				.then((quote) => {
					if (!controller.signal.aborted) view = { phase: 'ready', quote };
				})
				.catch((error: unknown) => {
					if (controller.signal.aborted) return;
					const problem = checkoutProblem(failureDetails(error));
					view = problem.kind === 'taken' ? { phase: 'taken' } : { phase: 'failed', problem };
				});
		}, DEBOUNCE_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	async function reserve() {
		const sent = request;
		if (!sent.stay || reserving || view.phase !== 'ready') return;
		reserving = true;
		try {
			if (!(await requestPledge('guest', listingId))) return;
			if (sent === request) await onreserve(sent.stay, sent.guests);
		} finally {
			reserving = false;
		}
	}

	async function signIn() {
		if (await requireAccount()) attempt += 1;
	}
</script>

<section class="reserve" aria-label="Price and reserve" aria-busy={view.phase === 'loading'}>
	{#if view.phase === 'idle'}
		<p class="note">Add your dates to see the full price.</p>
	{:else if view.phase === 'loading'}
		<p class="hidden-text" role="status">Getting the full price…</p>
		<div class="skeleton" aria-hidden="true">
			{#each SKELETON_ROWS as width, index (index)}
				<div class="line">
					<Skeleton {width} height="18px" />
					<Skeleton width="22%" height="18px" />
				</div>
			{/each}
			<Divider />
			<div class="line">
				<Skeleton width="34%" height="20px" />
				<Skeleton width="28%" height="20px" />
			</div>
		</div>
	{:else if view.phase === 'ready' && request.stay}
		<CheckoutPrice
			quote={view.quote}
			nights={nightsBetween(request.stay.startsOn, request.stay.endsOn)}
		/>
	{:else if view.phase === 'failed'}
		<CheckoutTrouble
			problem={view.problem}
			onretry={() => (attempt += 1)}
			onsignin={() => void signIn()}
		/>
	{:else if view.phase === 'taken'}
		<p class="taken" role="alert">{DATES_TAKEN}</p>
	{/if}

	<Button
		size="md"
		variant="accent"
		fullWidth
		disabled={view.phase !== 'ready'}
		loading={reserving}
		onclick={() => void reserve()}>Reserve</Button
	>
	{#if view.phase === 'ready' && view.quote.estimate}
		<p class="note">Your host’s page shows the final total, with any fees and taxes.</p>
	{/if}
	<p class="note">You pay on your host’s secure checkout, not on Better Guests.</p>
</section>

<style>
	.reserve {
		display: flex;
		flex-direction: column;
		gap: 18px;
		font-size: 15px;
		line-height: 1.4;
	}
	.skeleton {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.taken {
		margin: 0;
		color: var(--bg-ink);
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
