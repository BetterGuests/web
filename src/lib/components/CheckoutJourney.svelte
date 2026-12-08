<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import ReviewSteps from '#lib/components/ReviewSteps.svelte';
	import { dockBannersAtBottom } from '#lib/notifications/banners.svelte.ts';
	import { checkoutWindow, timeUntil } from '#lib/trips/checkoutWindow.ts';
	import { checkoutChecklist } from '#lib/trips/journey.ts';
	import { CHECKED_OUT } from '#lib/trips/notices.ts';
	import { formatMoment } from '#lib/trips/trips.ts';
	import { reviewState } from '#lib/trips/reviewState.ts';
	import type { BookingReviews, CheckoutActions, ReviewInput, TripStay } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		stay: TripStay;
		actions: CheckoutActions;
		tripHref: string;
	}

	type Step = 'locked' | 'items' | 'leave' | 'review' | 'done';

	const CLOCK_TICK_MS = 30_000;
	const STAGES = ['Checklist', 'Check out', 'Review'] as const;
	const STAGE_OF_STEP: Partial<Record<Step, number>> = {
		items: 0,
		leave: 1,
		review: 2
	};

	let { stay: initialStay, actions, tripHref }: Props = $props();

	let stay = $state(untrack(() => initialStay));
	let now = $state(new Date());
	let ticked = $state<Record<number, boolean>>({});
	let leaving = $state(false);
	let leaveError = $state('');
	let reviews = $state<BookingReviews | null>(null);
	let reviewsFailed = $state(false);
	const reviewing = $derived(reviews ? reviewState(reviews) : null);

	const windowState = $derived(checkoutWindow(stay, now));
	const firstStep = $derived<Step>(
		windowState === 'not_yet' ? 'locked' : windowState === 'done' ? 'review' : 'items'
	);
	const step = $derived<Step>((page.state.checkoutStep as Step | undefined) ?? firstStep);
	const stage = $derived(STAGE_OF_STEP[step]);
	const checklist = $derived(checkoutChecklist(stay.arrival?.checkoutInstructions ?? ''));
	const tickedCount = $derived(checklist.filter((_, i) => ticked[i]).length);
	const checkedOut = $derived(windowState === 'done');

	function go(next: Step) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(page.url.href, {
			state: { checkoutStep: next },
			shallow: true,
			replace: true
		}).then(async () => {
			await tick();
			globalThis.scrollTo({ top: 0 });
			document.getElementById('step-heading')?.focus();
		});
	}

	async function checkOut() {
		if (leaving) return;
		if (checkedOut) {
			go('review');
			return;
		}
		leaving = true;
		leaveError = '';
		try {
			stay = await actions.checkOut();
			showToast(CHECKED_OUT, { tone: 'info' });
			go('review');
		} catch (error) {
			leaveError = toastMessage(error);
		} finally {
			leaving = false;
		}
	}

	async function loadReviews() {
		reviewsFailed = false;
		try {
			reviews = await actions.loadReviews();
			if (reviews.mine) go('done');
		} catch {
			reviewsFailed = true;
		}
	}

	function retryReviews() {
		reviews = null;
		reviewsFailed = false;
	}

	async function sendReview(input: ReviewInput) {
		await actions.sendReview(input);
		go('done');
	}

	$effect(() => {
		if (step === 'review' && !reviews && !reviewsFailed) void loadReviews();
	});

	onMount(dockBannersAtBottom);

	onMount(() => {
		const timer = setInterval(() => {
			now = new Date();
		}, CLOCK_TICK_MS);
		return () => {
			clearInterval(timer);
		};
	});
</script>

<div class="screen">
	<TopBar backHref={tripHref} close actionLabel={stage === undefined ? undefined : STAGES[stage]} />

	{#if stage !== undefined}
		<ol class="stages" aria-label="Checkout steps">
			{#each STAGES as label, i (label)}
				<li class:done={i < stage} class:now={i === stage}>
					<span class="sr-only">{label}{i < stage ? ', done' : i === stage ? ', current' : ''}</span
					>
				</li>
			{/each}
		</ol>
	{/if}

	<main class="content">
		{#if step === 'locked'}
			<div class="hero">
				<p class="eyebrow">Checkout</p>
				<h1 id="step-heading" tabindex="-1">
					Opens in {timeUntil(stay.checkOutOpensAt, now)}
				</h1>
				<p class="lede">Unlocks {formatMoment(stay.checkOutOpensAt, stay.timeZone)}.</p>
			</div>
			<div class="card rows">
				<div class="row">
					<span>Checkout</span><strong>{formatMoment(stay.checkOutAt, stay.timeZone)}</strong>
				</div>
			</div>
			<div class="dock"><Button fullWidth href={tripHref}>Back to your trip</Button></div>
		{:else if step === 'items'}
			<h1 id="step-heading" tabindex="-1">Before you go.</h1>
			<ul class="card checklist">
				{#each checklist as item, i (i)}
					<li>
						<button
							type="button"
							class="check"
							class:on={ticked[i]}
							aria-pressed={!!ticked[i]}
							onclick={() => {
								ticked[i] = !ticked[i];
							}}
						>
							<span class="box" aria-hidden="true">
								{#if ticked[i]}
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2.6"
										stroke-linecap="round"
										stroke-linejoin="round"><path d="M6 12.5l4 4 8-9" /></svg
									>
								{/if}
							</span>
							<span>{item}</span>
						</button>
					</li>
				{/each}
			</ul>
			<div class="dock">
				<Button
					fullWidth
					onclick={() => {
						go('leave');
					}}
				>
					{tickedCount === checklist.length ? 'All done' : 'Next'}
				</Button>
				<p class="count">{tickedCount} of {checklist.length} done</p>
			</div>
		{:else if step === 'leave'}
			<h1 id="step-heading" tabindex="-1">Ready to check out?</h1>
			<p class="lede">Your host is told you left.</p>
			<div class="card rows">
				<div class="row">
					<span>Checklist</span><strong>{tickedCount} of {checklist.length}</strong>
				</div>
			</div>
			<ErrorToast message={leaveError} />
			<div class="dock">
				<Button fullWidth loading={leaving} onclick={checkOut}>
					{checkedOut ? 'Next' : 'Check out'}
				</Button>
			</div>
		{:else if step === 'review'}
			{#if reviews && reviewing === 'open'}
				<ReviewSteps
					role="guest"
					showProgress={false}
					subjectName={reviews.subjectName}
					placeName={reviews.listingTitle.length ? reviews.listingTitle : stay.listingTitle}
					onsend={sendReview}
				/>
				<div class="later">
					<Button
						variant="ghost"
						size="sm"
						onclick={() => {
							go('done');
						}}>Review later</Button
					>
				</div>
			{:else if reviewsFailed}
				<h1 id="step-heading" tabindex="-1">Your review didn’t load.</h1>
				<p class="lede">Check your connection.</p>
				<div class="dock">
					<Button fullWidth onclick={retryReviews}>Try again</Button>
					<Button
						variant="ghost"
						size="sm"
						onclick={() => {
							go('done');
						}}>Skip for now</Button
					>
				</div>
			{:else if reviewing === 'closed'}
				<h1 id="step-heading" tabindex="-1">Reviews are closed.</h1>
				<p class="lede">The 14-day review window has passed.</p>
				<div class="dock">
					<Button
						fullWidth
						onclick={() => {
							go('done');
						}}>Finish</Button
					>
				</div>
			{:else if reviews}
				<h1 id="step-heading" tabindex="-1">Your review opens soon.</h1>
				<p class="lede">Review from your trip within 14 days.</p>
				<div class="dock">
					<Button fullWidth onclick={retryReviews}>Try again</Button>
					<Button
						variant="ghost"
						size="sm"
						onclick={() => {
							go('done');
						}}>Skip for now</Button
					>
				</div>
			{:else}
				<p class="lede" aria-busy="true">Loading review…</p>
			{/if}
		{:else}
			<div class="hero done">
				<svg
					class="seal"
					width="56"
					height="56"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
					><path
						d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
					/><path d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
				>
				<h1 id="step-heading" tabindex="-1">All checked out.</h1>
			</div>
			<div class="dock">
				<Button fullWidth href={tripHref}>Back to your trip</Button>
			</div>
		{/if}
	</main>
</div>

<style>
	.screen {
		display: flex;
		flex-direction: column;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
		box-sizing: border-box;
	}
	.stages {
		display: flex;
		gap: 6px;
		margin: 4px 0 12px;
		padding: 0;
		list-style: none;
	}
	.stages li {
		flex: 1;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		transition: background var(--bg-card-time) var(--bg-card-ease);
	}
	.stages li.done {
		background: var(--bg-verified);
	}
	.stages li.now {
		background: var(--bg-ink);
	}
	.content {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 14px;
		padding-bottom: 12px;
	}
	h1 {
		margin: 8px 0 0;
		font-size: clamp(32px, 9vw, 40px);
		font-weight: 500;
		line-height: 1.02;
		letter-spacing: -0.05em;
		text-wrap: balance;
	}
	h1:focus {
		outline: none;
	}
	.eyebrow {
		margin: 8px 0 -8px;
		color: var(--bg-ink-3);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.hero {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding-top: 24px;
	}
	.hero.done {
		padding-top: 48px;
	}
	.seal {
		color: var(--bg-verified);
	}
	.card {
		margin: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.rows {
		padding: 4px 16px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 14px 0;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.row + .row {
		border-top: 1px solid var(--bg-hairline);
	}
	.row span {
		color: var(--bg-ink-2);
	}
	.row strong {
		font-weight: 600;
		text-align: right;
	}
	.checklist {
		padding: 0;
		list-style: none;
	}
	.checklist {
		padding: 4px 8px;
	}
	.checklist li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	.check {
		display: flex;
		align-items: center;
		gap: 14px;
		width: 100%;
		min-height: 56px;
		padding: 12px 10px;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 1.35;
		text-align: left;
		cursor: pointer;
	}
	.check:focus-visible {
		outline: 2px solid var(--bg-focus);
		border-radius: 12px;
	}
	.check.on > span:last-child {
		color: var(--bg-ink-3);
		text-decoration: line-through;
	}
	.box {
		display: grid;
		flex: none;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 2px solid var(--bg-secondary-border);
		border-radius: 8px;
		color: var(--bg-on-primary);
		transition:
			background var(--bg-hover-time) var(--bg-hover-ease),
			border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.box svg {
		width: 16px;
		height: 16px;
	}
	.check.on .box {
		border-color: var(--bg-verified);
		background: var(--bg-verified);
	}
	.count {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 13px;
		text-align: center;
	}
	.later {
		display: flex;
		justify-content: center;
	}
	.dock {
		position: sticky;
		bottom: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		margin: auto -20px 0;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
		background: linear-gradient(to top, var(--bg-ground) 70%, transparent);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: no-preference) {
		.content > :global(*) {
			animation: rise 320ms var(--bg-card-ease) both;
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
