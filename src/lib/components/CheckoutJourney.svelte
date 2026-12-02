<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { capNote } from '#lib/cashback/constants.ts';
	import { moneyBackName } from '#lib/stays/cleaningFee.ts';
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button, TopBar, moneyRain, prefersReducedMotion } from '#lib/brand/index.ts';
	import GhostCamera from '#lib/components/GhostCamera.svelte';
	import ReviewSteps from '#lib/components/ReviewSteps.svelte';
	import TaskGhost from '#lib/components/TaskGhost.svelte';
	import { bundleStatus, formatMoney, formatWhen, photoWindow } from '#lib/cashback/bundles.ts';
	import { canSendPhotos, photoAccess } from '#lib/cashback/photoAccess.ts';
	import { cashbackDeliveryNote, cashbackUndelivered } from '#lib/cashback/refunds.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import type { CashbackBundle, CashbackTrip } from '#lib/cashback/types.ts';
	import { dockBannersAtBottom } from '#lib/notifications/banners.svelte.ts';
	import {
		isBundleOnTrack,
		isOnTrackApproved,
		onTrackAmount,
		photoQueue,
		photosSent,
		type QueuedPhoto
	} from '#lib/checkout/photoQueue.ts';
	import { openingStep, photosStep, type CheckoutEntry } from '#lib/checkout/openingStep.ts';
	import { cashbackHeadline } from '#lib/trips/cashbackHeadline.ts';
	import { checkoutWindow, timeUntil } from '#lib/trips/checkoutWindow.ts';
	import { checkoutChecklist } from '#lib/trips/journey.ts';
	import { CHECKED_OUT } from '#lib/trips/notices.ts';
	import { formatMoment } from '#lib/trips/trips.ts';
	import type { CheckoutActions } from '#lib/checkout/types.ts';
	import { reviewState } from '#lib/trips/reviewState.ts';
	import type { BookingReviews, ReviewInput, TripStay } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		stay: TripStay;
		cashback: CashbackTrip | null;
		actions: CheckoutActions;
		tripHref: string;
		verifyHref: string;
		entry?: CheckoutEntry;
	}

	type Step =
		'locked' | 'items' | 'offer' | 'coach' | 'photos' | 'sent' | 'leave' | 'review' | 'done';

	const CLOCK_TICK_MS = 30_000;
	const BUNDLE_CHEER_MS = 2_400;
	// Photos come after check out: the server opens them only once the stay ends.
	const STAGES = ['Checklist', 'Check out', 'Photos', 'Review'] as const;
	const STAGE_OF_STEP: Partial<Record<Step, number>> = {
		items: 0,
		leave: 1,
		offer: 2,
		coach: 2,
		photos: 2,
		review: 3
	};
	const COACH_TIPS = [
		{ key: 'run_dishwasher', title: 'Match the outline' },
		{ key: 'empty_fridge', title: 'Turn the lights on' },
		{ key: 'lights_thermostat', title: 'One photo each' }
	];

	let {
		stay: initialStay,
		cashback: initialCashback,
		actions,
		tripHref,
		verifyHref,
		entry = 'checkout'
	}: Props = $props();

	let stay = $state(untrack(() => initialStay));
	let cashback = $state(untrack(() => initialCashback));
	let now = $state(new Date());
	let ticked = $state<Record<number, boolean>>({});
	let queue = $state<QueuedPhoto[]>(untrack(() => photoQueue(initialCashback?.bundles ?? [])));
	let photoIndex = $state(0);
	let sending = $state(false);
	let sendError = $state('');
	let cheer = $state('');
	let leaving = $state(false);
	let leaveError = $state('');
	let reviews = $state<BookingReviews | null>(null);
	let reviewsFailed = $state(false);
	const reviewing = $derived(reviews ? reviewState(reviews) : null);

	const windowState = $derived(checkoutWindow(stay, now));
	const photosOnArrival = untrack(
		() =>
			photoQueue(initialCashback?.bundles ?? []).length > 0 &&
			(canSendPhotos(photoAccess(initialCashback, initialStay.phase)) ||
				initialCashback?.verified === false)
	);
	const entryStep = untrack(() =>
		entry === 'photos'
			? photosStep({
					toSend: queue.length,
					canEarn: !!initialCashback?.canEarn,
					verified: !!initialCashback?.verified
				})
			: undefined
	);
	const firstStep = $derived(entryStep ?? openingStep(windowState, photosOnArrival));
	const step = $derived<Step>((page.state.checkoutStep as Step | undefined) ?? firstStep);
	const stage = $derived(STAGE_OF_STEP[step]);
	const checklist = $derived(checkoutChecklist(stay.arrival?.checkoutInstructions ?? ''));
	const tickedCount = $derived(checklist.filter((_, i) => ticked[i]).length);
	const bundles = $derived(cashback?.bundles ?? []);
	const maxBack = $derived(
		Math.min(
			bundles.reduce((sum, bundle) => sum + bundle.amount, 0),
			cashback?.cap ?? 0
		)
	);
	const limitNote = $derived(
		capNote(
			bundles.reduce((sum, bundle) => sum + bundle.amount, 0),
			maxBack
		)
	);
	const cleaningFee = $derived(cashback?.cleaningFee ?? 0);
	const backName = $derived(moneyBackName(cleaningFee));
	const onTrack = $derived(
		cashback?.cleaningFee ? cashback.expected : onTrackAmount(bundles, cashback?.cap ?? 0)
	);
	const approved = $derived(isOnTrackApproved(bundles));
	const earned = $derived(cashback?.earned ?? 0);
	const undelivered = $derived(cashback ? cashbackUndelivered(cashback) : false);
	const refundFailed = $derived(cashback?.cashbackRefund === 'failed');
	const paidOut = $derived(!undelivered && (earned > 0 || cashback?.settlement === 'settled'));
	const finalAmount = $derived(paidOut ? earned : onTrack);
	const deliveryLine = $derived.by(() => {
		const note = cashback ? cashbackDeliveryNote(cashback) : '';
		if (note) return note;
		if (paidOut) return 'Sent to your card.';
		return 'Back on your card after your host’s 72-hour photo review.';
	});
	const todo = $derived(photoQueue(bundles));
	const photosOpen = $derived(canSendPhotos(photoAccess(cashback, stay.phase)));
	const canOffer = $derived(!!cashback && todo.length > 0 && (photosOpen || !cashback.verified));
	const current = $derived(queue[photoIndex]);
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

	const photosNote = $derived.by(() => {
		if (!cashback) return '';
		const timing = photoWindow(cashback, now);
		if (timing === 'before') return `Photos open ${formatWhen(cashback.photosOpenAt)}.`;
		if (timing === 'closed') return 'Photos are closed.';
		if (todo.length) return `Send the rest by ${formatWhen(cashback.photosCloseAt)}.`;
		return '';
	});

	function bundleLine(bundle: CashbackBundle) {
		const status = bundleStatus(bundle);
		if (status === 'approved') return 'Accepted by your host';
		if (status === 'rejected') return 'Your host did not accept a photo';
		const done = photosSent([bundle]);
		return `${done.sent} of ${done.total} sent`;
	}

	// Photos come after check out (the server opens them only once the stay ends),
	// so finishing or skipping them moves on to the review.
	function afterPhotos() {
		go(checkedOut || windowState === 'done' ? 'review' : 'sent');
	}

	function skipPhotos() {
		if (entry === 'photos' && windowState !== 'done') {
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(tripHref);
			return;
		}
		go('review');
	}

	function afterChecklist() {
		go('leave');
	}

	function startPhotos() {
		queue = todo;
		photoIndex = 0;
		sendError = '';
		if (queue.length) go('coach');
		else afterPhotos();
	}

	function advancePhoto() {
		sendError = '';
		if (photoIndex + 1 < queue.length) photoIndex += 1;
		else afterPhotos();
	}

	async function usePhoto(file: File) {
		if (!current || sending) return;
		const item = current;
		sending = true;
		sendError = '';
		try {
			await actions.sendPhoto(item.task.key, file);
			cashback = (await actions.reloadCashback()) ?? cashback;
			const finished = cashback?.bundles.find((b) => b.key === item.bundleKey);
			if (finished && isBundleOnTrack(finished)) {
				cheer = `${item.bundleLabel} done · +${formatMoney(item.bundleAmount)} on track`;
				setTimeout(() => {
					cheer = '';
				}, BUNDLE_CHEER_MS);
			}
			advancePhoto();
		} catch (error) {
			sendError = describeError(error);
		} finally {
			sending = false;
		}
	}

	async function checkOut() {
		if (leaving) return;
		if (checkedOut) {
			go(canOffer ? 'offer' : 'review');
			return;
		}
		leaving = true;
		leaveError = '';
		try {
			stay = await actions.checkOut();
			showToast(CHECKED_OUT, { tone: 'info' });
			cashback = (await actions.reloadCashback()) ?? cashback;
			go(canOffer ? 'offer' : 'review');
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

	$effect(() => {
		if (step === 'done' && finalAmount > 0 && !refundFailed && !prefersReducedMotion()) {
			void moneyRain();
		}
	});

	onMount(dockBannersAtBottom);

	async function refreshCashback() {
		if (sending || document.visibilityState === 'hidden') return;
		cashback = (await actions.reloadCashback()) ?? cashback;
	}

	onMount(() => {
		const timer = setInterval(() => {
			now = new Date();
			void refreshCashback();
		}, CLOCK_TICK_MS);
		return () => {
			clearInterval(timer);
		};
	});
</script>

<svelte:document onvisibilitychange={refreshCashback} />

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
				{#if maxBack > 0}
					<div class="row">
						<span>{backName} you can earn</span><strong>{formatMoney(maxBack)}</strong>
					</div>
				{/if}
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
				<Button fullWidth onclick={afterChecklist}>
					{tickedCount === checklist.length ? 'All done' : 'Next'}
				</Button>
				<p class="count">{tickedCount} of {checklist.length} done</p>
			</div>
		{:else if step === 'offer' && cashback}
			<p class="eyebrow">Optional</p>
			<h1 id="step-heading" tabindex="-1">Get up to {formatMoney(maxBack)} back?</h1>
			<p class="lede">
				Send {todo.length} photos. Money goes back to your card after your host checks them.
			</p>
			{#if cleaningFee > 0}
				<p class="lede">Your host keeps the cleaning fee share for any chore without a photo.</p>
			{/if}
			{#if limitNote}
				<p class="lede">{limitNote}</p>
			{/if}
			<ul class="card bundles">
				{#each bundles as bundle (bundle.key)}
					<li>
						<span>{bundle.label}</span>
						<span class="meta">{bundle.tasks.length} photos</span>
						<strong>{formatMoney(bundle.amount)}</strong>
					</li>
				{/each}
			</ul>
			<div class="dock">
				{#if !cashback.verified}
					<Button fullWidth href={verifyHref}>Verify your ID to earn</Button>
				{:else}
					<Button fullWidth onclick={startPhotos}>Take photos</Button>
				{/if}
				<Button variant="ghost" size="sm" onclick={skipPhotos}>
					{entry === 'photos' && windowState !== 'done' ? 'Not now' : 'Skip photos'}
				</Button>
			</div>
		{:else if step === 'coach'}
			<h1 id="step-heading" tabindex="-1">Photo tips</h1>
			<ol class="tips">
				{#each COACH_TIPS as tip (tip.key)}
					<li class="card tip">
						<span class="mini"><TaskGhost taskKey={tip.key} tone="ink" /></span>
						<strong>{tip.title}</strong>
					</li>
				{/each}
			</ol>
			<div class="dock">
				<Button
					fullWidth
					onclick={() => {
						go('photos');
					}}>Open the camera</Button
				>
			</div>
		{:else if step === 'photos' && current}
			<div class="photo-head">
				<span>{current.bundleLabel}</span>
				<span class="meta">{photoIndex + 1} of {queue.length}</span>
			</div>
			<h1 id="step-heading" tabindex="-1" class="sr-only">
				Photo {photoIndex + 1} of {queue.length}
			</h1>
			{#if cheer}<p class="cheer" role="status">{cheer}</p>{/if}
			<GhostCamera
				taskKey={current.task.key}
				title={current.task.label}
				hint={current.task.hint}
				{sending}
				error={sendError}
				onuse={usePhoto}
				onskip={advancePhoto}
			/>
		{:else if step === 'sent' && cashback}
			<h1 id="step-heading" tabindex="-1">
				{finalAmount > 0
					? cashbackHeadline(formatMoney(finalAmount), {
							refund: cashback.cashbackRefund,
							paidOut,
							approved
						})
					: 'Cash back photos'}
			</h1>
			{#if finalAmount > 0}<p class="lede">{deliveryLine}</p>{/if}
			{#if photosNote}<p class="lede">{photosNote}</p>{/if}
			<ul class="card bundles">
				{#each bundles as bundle (bundle.key)}
					<li>
						<span>{bundle.label}</span>
						<strong>{formatMoney(bundle.amount)}</strong>
						<span class="meta detail">{bundleLine(bundle)}</span>
						{#each bundle.tasks as task (task.key)}
							{#if task.status === 'rejected' && task.note}
								<span class="meta detail">{task.label}: {task.note}</span>
							{/if}
						{/each}
					</li>
				{/each}
			</ul>
			<div class="dock">
				<Button fullWidth href={tripHref}>Back to your trip</Button>
			</div>
		{:else if step === 'leave' || step === 'photos' || step === 'offer'}
			<h1 id="step-heading" tabindex="-1">Ready to check out?</h1>
			<p class="lede">Your host is told you left.</p>
			<div class="card rows">
				<div class="row">
					<span>Checklist</span><strong>{tickedCount} of {checklist.length}</strong>
				</div>
				{#if bundles.length && maxBack > 0 && !checkedOut}
					<div class="row">
						<span>{backName} photos</span><strong>After you check out</strong>
					</div>
				{/if}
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
				{#if finalAmount > 0}
					<h1 id="step-heading" tabindex="-1">
						{cashbackHeadline(formatMoney(finalAmount), {
							refund: cashback?.cashbackRefund,
							paidOut,
							approved
						})}
					</h1>
					<p class="lede">{deliveryLine}</p>
				{:else}
					<h1 id="step-heading" tabindex="-1">All checked out.</h1>
				{/if}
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
	.checklist,
	.bundles,
	.tips {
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
	.bundles {
		padding: 4px 18px;
	}
	.bundles li {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 4px 12px;
		padding: 14px 0;
		font-size: 16px;
	}
	.bundles li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	.bundles .detail {
		grid-column: 1 / -1;
	}
	.bundles strong {
		color: var(--bg-verified-ink);
		font-variant-numeric: tabular-nums;
	}
	.meta {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	.tips {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
	}
	.tip {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 12px;
	}
	.mini {
		flex: none;
		width: 72px;
		height: 96px;
		padding: 6px;
		box-sizing: border-box;
		border-radius: 14px;
		background: var(--bg-sand);
	}
	.tip strong {
		font-size: 17px;
		font-weight: 600;
	}
	.photo-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		font-size: 15px;
		font-weight: 600;
	}
	.cheer {
		position: fixed;
		top: 76px;
		left: 50%;
		z-index: 2;
		margin: 0;
		box-shadow: var(--bg-shadow-floating);
		transform: translateX(-50%);
		white-space: nowrap;
		padding: 10px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 14px;
		font-weight: 600;
		text-align: center;
	}
	@media (max-width: 640px) {
		.cheer {
			top: auto;
			bottom: calc(8px + env(safe-area-inset-bottom));
			pointer-events: none;
		}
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
