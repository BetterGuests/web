<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		DATES_TAKEN,
		checkoutProblem,
		checkoutQuote,
		failureDetails,
		type CheckoutGuests,
		type CheckoutQuote,
		type CheckoutQuoteFetcher,
		type FailedCheckout
	} from '#lib/api/checkoutQuote.ts';
	import { formatRange } from '#lib/api/bookings.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button, Divider, Skeleton } from '#lib/brand/index.ts';
	import { shownCheckoutQuote } from '#lib/stays/checkoutLines.ts';
	import { basicsPath } from '#lib/trust/status.ts';
	import { requestPledge } from '#lib/ui/pledge.svelte.ts';

	interface Props {
		listingId: string;
		startsOn: string | null;
		endsOn: string | null;
		guests: CheckoutGuests;
		fetchQuote?: CheckoutQuoteFetcher;
		ontaken?: () => void;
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
		ontaken
	}: Props = $props();

	let view = $state<View>({ phase: 'idle' });
	let attempt = $state(0);
	let reserving = $state(false);
	let opened = $state(false);
	let pickDatesAgain = $state(false);
	let reserveProblem = $state<FailedCheckout | null>(null);

	const shown = $derived(view.phase === 'ready' ? shownCheckoutQuote(view.quote) : null);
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
	const returnTo = $derived(`${page.url.pathname}${page.url.search}`);

	$effect(() => {
		const { listingId: id, stay, guests: party } = request;
		opened = false;
		reserveProblem = null;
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
					const problem = settle(error);
					if (problem) view = { phase: 'failed', problem };
				});
		}, DEBOUNCE_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	function settle(error: unknown): FailedCheckout | null {
		const problem = checkoutProblem(failureDetails(error));
		if (problem.kind === 'taken') {
			view = { phase: 'taken' };
			ontaken?.();
			return null;
		}
		return problem;
	}

	function blankTab(): Window | null {
		const tab = window.open('', '_blank');
		if (!tab) return null;
		tab.opener = null;
		tab.document.title = 'Opening secure checkout';
		tab.document.body.textContent = 'Opening your host’s secure checkout…';
		return tab;
	}

	async function reserve() {
		const sent = request;
		if (!sent.stay || reserving || view.phase !== 'ready') return;
		if (!(await requestPledge('guest'))) return;
		if (sent !== request) return;
		const tab = blankTab();
		reserving = true;
		reserveProblem = null;
		try {
			const quote = await fetchQuote(sent.listingId, sent.stay, sent.guests, { reserve: true });
			if (sent !== request) {
				tab?.close();
				return;
			}
			if (tab && !tab.closed) tab.location.href = quote.bookingUrl;
			else window.location.assign(quote.bookingUrl);
			pickDatesAgain = quote.pickDatesAgain ?? false;
			opened = true;
		} catch (error) {
			tab?.close();
			if (sent === request) reserveProblem = settle(error);
		} finally {
			reserving = false;
		}
	}

	async function signIn() {
		if (await requireAccount()) attempt += 1;
	}
</script>

{#snippet problemActions(problem: FailedCheckout, retry: () => void)}
	{#if problem.needsSignIn}
		<Button size="md" variant="secondary" fullWidth onclick={() => void signIn()}>Sign in</Button>
	{:else if problem.needsBasics}
		<Button size="md" variant="secondary" fullWidth href={resolve(basicsPath(returnTo) as '/')}>
			Finish my account
		</Button>
	{:else if problem.needsIdCheck}
		<Button size="md" variant="secondary" fullWidth href={resolve(idCheckPath(returnTo) as '/')}>
			Verify my ID
		</Button>
	{:else if problem.canRetry}
		<Button size="md" variant="secondary" fullWidth onclick={retry}>Try again</Button>
	{/if}
{/snippet}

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
	{:else if view.phase === 'ready' && shown}
		<div class="price">
			<ul class="lines" aria-label="Price details">
				{#each shown.lines as line (line.key)}
					<li class="line" class:discount={line.kind === 'discount'}>
						<span>{line.label}</span>
						<span class="amount">{line.amount}</span>
					</li>
				{/each}
			</ul>
			<Divider />
			<p class="line total">
				<span>{shown.totalLabel}</span>
				<span class="amount">{shown.total}</span>
			</p>
		</div>
	{:else if view.phase === 'failed'}
		<div class="problem" role="alert">
			<p class="title">{view.problem.title}</p>
			{#if view.problem.body}<p class="note">{view.problem.body}</p>{/if}
		</div>
		{@render problemActions(view.problem, () => (attempt += 1))}
	{:else if view.phase === 'taken'}
		<p class="problem title" role="alert">{DATES_TAKEN}</p>
	{/if}

	{#if opened && view.phase === 'ready'}
		{#if pickDatesAgain && startsOn && endsOn}
			<p class="opened" role="status">
				Pick these dates on your host’s page: {formatRange(startsOn, endsOn)}.
			</p>
		{/if}
		<p class="opened" role="status">If you paid, your host sends your confirmation by email.</p>
		<Button
			size="md"
			variant="secondary"
			fullWidth
			loading={reserving}
			onclick={() => void reserve()}>Open checkout again</Button
		>
	{:else}
		<Button
			size="md"
			variant="accent"
			fullWidth
			disabled={view.phase !== 'ready'}
			loading={reserving}
			onclick={() => void reserve()}>Reserve</Button
		>
	{/if}
	{#if reserveProblem}
		<div class="problem" role="alert">
			<p class="title">{reserveProblem.title}</p>
			{#if reserveProblem.body}<p class="note">{reserveProblem.body}</p>{/if}
		</div>
		{@render problemActions(reserveProblem, () => void reserve())}
	{/if}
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
	.price,
	.skeleton,
	.lines {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.lines {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin: 0;
	}
	.skeleton .line {
		align-items: center;
	}
	.amount {
		flex: 0 0 auto;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.discount .amount {
		color: var(--bg-verified-ink);
	}
	.total {
		font-weight: 600;
	}
	.note,
	.opened {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.opened {
		color: var(--bg-ink);
	}
	.problem {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.title {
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

	@media (prefers-reduced-motion: no-preference) {
		.price,
		.opened,
		.problem {
			animation: bg-fade-in var(--bg-hover-time) var(--bg-hover-ease) both;
		}
	}
</style>
