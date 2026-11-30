<script lang="ts">
	import { cashbackDeliveryNote, cashbackUndelivered } from '#lib/cashback/refunds.ts';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		Button,
		TopBar,
		Row,
		TaskRow,
		moneyRain,
		prefersReducedMotion
	} from '#lib/brand/index.ts';
	import {
		bundleStatus,
		formatMoney,
		formatWhen,
		isBundleDone,
		photoWindow
	} from '#lib/cashback/bundles.ts';
	import { leaveStay } from '#lib/api/stays.ts';
	import { submitTaskPhoto } from '#lib/cashback/cashback.ts';
	import { capNote } from '#lib/cashback/constants.ts';
	import { moneyBackName } from '#lib/stays/cleaningFee.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { canPreviewPhoto, photoProblem } from '#lib/cashback/photos.ts';
	import type { CashbackBundle, CashbackTask } from '#lib/cashback/types.ts';
	import { finishPlan, notCheckedOutLine } from '#lib/checkout/finishTasks.ts';
	import { isOnTrackApproved, photoQueue } from '#lib/checkout/photoQueue.ts';
	import { dockBannersAtBottom } from '#lib/notifications/banners.svelte.ts';
	import { cashbackHeadline } from '#lib/trips/cashbackHeadline.ts';
	import type { TripStay } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { onMount, tick } from 'svelte';
	import type { PageProps } from './$types';

	const CASHBACK_REFRESH_MS = 30_000;

	interface Draft {
		taskKey: string;
		file: File;
		url: string;
	}

	let { data }: PageProps = $props();

	const trip = $derived(data.trip);
	const bundles = $derived(trip?.bundles ?? []);
	let left = $state.raw<TripStay | null>(null);
	let leaving = $state(false);
	const stay = $derived(left?.bookingId === data.id ? left : data.stay);
	const plan = $derived(finishPlan(stay));
	const checkedOut = $derived(plan === 'checked_out');
	const verifyHref = $derived(`/verify?next=${encodeURIComponent(`/trips/${data.id}/tasks`)}`);

	const maxBack = $derived(
		Math.min(
			bundles.reduce((sum, b) => sum + b.amount, 0),
			trip?.cap ?? 0
		)
	);
	const offered = $derived(bundles.reduce((sum, b) => sum + b.amount, 0));
	const limitNote = $derived(capNote(offered, maxBack));
	const earned = $derived(trip?.earned ?? 0);
	const cleaningFee = $derived(trip?.cleaningFee ?? 0);
	const backName = $derived(moneyBackName(cleaningFee));
	const expected = $derived(trip?.expected ?? 0);
	const undelivered = $derived(trip ? cashbackUndelivered(trip) : false);
	const paidOut = $derived(!undelivered && (earned > 0 || trip?.settlement === 'settled'));
	const refundFailed = $derived(trip?.cashbackRefund === 'failed');
	const shown = $derived(paidOut ? earned : expected);
	const approved = $derived(isOnTrackApproved(bundles));
	const photosLeft = $derived(photoQueue(bundles).length > 0);
	const progress = $derived(maxBack ? Math.min(100, Math.round((shown / maxBack) * 100)) : 0);
	const waitingCount = $derived(bundles.filter((b) => bundleStatus(b) === 'checking').length);
	const timing = $derived(trip ? photoWindow(trip) : 'before');
	const windowNotice = $derived.by(() => {
		if (!trip) return '';
		if (timing === 'before')
			return `Photos open on checkout day, ${formatWhen(trip.photosOpenAt)}.`;
		if (timing === 'open') return `Send photos by ${formatWhen(trip.photosCloseAt)}.`;
		return 'The photo window for this stay has closed.';
	});
	const payoutLine = $derived.by(() => {
		if (!trip) return '';
		const delivery = cashbackDeliveryNote(trip);
		if (delivery) return delivery;
		if (paidOut) return `${formatMoney(earned)} sent to your card.`;
		if (trip.settlement === 'blocked') return 'We are checking this payment before sending money.';
		return `Money goes to your card after ${formatWhen(trip.settlesAt)}.`;
	});

	function bundleSub(bundle: CashbackBundle) {
		const n = bundle.tasks.length;
		const approved = bundle.tasks.filter((t) => t.status === 'approved').length;
		const status = bundleStatus(bundle);
		if (status === 'approved') return 'Accepted by your host';
		if (status === 'rejected') return 'Your host did not accept a photo';
		if (status === 'checking') {
			const sent = bundle.tasks.filter((t) => t.status !== 'todo').length;
			return sent === n ? 'All photos sent' : `${sent} of ${n} sent`;
		}
		return approved ? `${approved} of ${n} done` : `${n} tasks · a photo of each`;
	}

	let previews = $state<Record<string, string | undefined>>({});
	function bundleThumb(b: CashbackBundle) {
		const last = [...b.tasks].reverse().find((t) => !!previews[t.key] || !!t.photoUrl);
		return last ? (previews[last.key] ?? last.photoUrl) : undefined;
	}

	let brokenPhotos = $state<Record<string, boolean | undefined>>({});
	let draft = $state<Draft | null>(null);
	let sending = $state(false);
	let sendError = $state('');

	let view = $state<'tasks' | 'done'>('tasks');
	let hostReviewOpen = $state(false);

	let sheet = $state<HTMLDialogElement>();
	let fileInput = $state<HTMLInputElement>();
	let bundleKey = $state<string | null>(null);
	let taskKey = $state<string | null>(null);
	let announcement = $state('');

	const bundle = $derived(bundles.find((b) => b.key === bundleKey) ?? null);
	const task = $derived(bundle?.tasks.find((t) => t.key === taskKey) ?? null);
	const nextInBundle = $derived(
		bundle?.tasks.find((t) => t.key !== taskKey && t.status === 'todo') ?? null
	);
	const nextBundle = $derived(bundles.find((b) => b.key !== bundleKey && !isBundleDone(b)) ?? null);
	const frameUrl = $derived.by(() => {
		if (!task) return undefined;
		if (draft?.taskKey === task.key) return draft.url;
		if (previews[task.key]) return previews[task.key];
		if (task.photoUrl && !brokenPhotos[task.photoUrl] && task.status !== 'todo') {
			return task.photoUrl;
		}
		return undefined;
	});

	function openBundle(key: string) {
		const b = bundles.find((x) => x.key === key);
		if (!b) return;
		bundleKey = key;
		taskKey = (b.tasks.find((t) => t.status === 'todo') ?? b.tasks[0])?.key ?? null;
		sendError = '';
		discardDraft();
		if (!sheet?.open) sheet?.showModal();
	}

	function closeSheet() {
		sheet?.close();
	}

	function takePhoto() {
		fileInput?.click();
	}

	function discardDraft() {
		if (draft?.url) URL.revokeObjectURL(draft.url);
		draft = null;
	}

	function onPhoto(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (!file || !task) return;
		discardDraft();
		const problem = photoProblem(file);
		if (problem) {
			sendError = problem;
			return;
		}
		sendError = '';
		draft = {
			taskKey: task.key,
			file,
			url: canPreviewPhoto(file) ? URL.createObjectURL(file) : ''
		};
	}

	async function sendPhoto() {
		if (!draft || !task || !bundle || sending) return;
		const { taskKey: key, file, url } = draft;
		const label = task.label.toLowerCase();
		sending = true;
		sendError = '';
		try {
			await submitTaskPhoto(data.id, key, file);
			if (url) previews[key] = url;
			draft = null;
			announcement = `Photo of ${label} sent.`;
		} catch (error) {
			sendError = describeError(error);
		} finally {
			sending = false;
		}
		await refreshAll();
	}

	function goNextStep() {
		if (nextInBundle) taskKey = nextInBundle.key;
		sendError = '';
	}

	function goNextBundle() {
		if (nextBundle) openBundle(nextBundle.key);
		else closeSheet();
	}

	async function finish() {
		if (leaving) return;
		if (finishPlan(stay) === 'check_out') {
			leaving = true;
			try {
				left = await leaveStay(data.id, stay?.phase);
			} catch (error) {
				showToast(toastMessage(error));
				await refreshAll();
				return;
			} finally {
				leaving = false;
			}
		}
		view = 'done';
		await tick();
		window.scrollTo({ top: 0 });
		document.getElementById('done-heading')?.focus();
		if (shown > 0 && !refundFailed) void moneyRain();
		if (waitingCount > 0 && !paidOut && !undelivered) hostReviewOpen = true;
	}

	const reduced = prefersReducedMotion();

	onMount(dockBannersAtBottom);

	function refreshCashback() {
		if (sending || leaving || document.visibilityState === 'hidden') return;
		void refreshAll();
	}

	onMount(() => {
		const timer = setInterval(refreshCashback, CASHBACK_REFRESH_MS);
		return () => {
			clearInterval(timer);
		};
	});
</script>

<svelte:head>
	<title>{view === 'done' ? backName : 'Checkout'} · BetterGuests</title>
</svelte:head>

<svelte:document onvisibilitychange={refreshCashback} />

<div class="screen">
	{#if !trip}
		<ProblemScreen error={data.error} onretry={refreshAll} backHref="/trips/{data.id}" />
	{:else if view === 'tasks'}
		<TopBar backHref="/trips/{trip.id}" actionLabel="Optional" />

		<main class="content">
			<h1 class="serif">Leave it lovely.<br />Get rewarded.</h1>

			{#if !trip.verified}
				<section class="card notice" aria-label="Verify your ID">
					<p class="lede">Verify your ID to earn this back. It takes a few minutes.</p>
					<Button size="md" href={verifyHref}>Verify to earn this back</Button>
				</section>
			{:else if !trip.canEarn}
				<section class="card notice" aria-label="Photo timing">
					<p class="lede">
						{timing === 'open'
							? 'This booking is not paid and confirmed yet. You can add photos once it is.'
							: windowNotice}
					</p>
				</section>
			{/if}

			<section class="card progress" aria-label="{backName} so far">
				<div class="progress-top">
					<span class="serif figure">{formatMoney(shown)}</span>
					<span class="meta">of {formatMoney(maxBack)} · {paidOut ? 'sent' : 'on track'}</span>
				</div>
				<div
					class="bar"
					role="progressbar"
					aria-label={backName}
					aria-valuenow={progress}
					aria-valuemin="0"
					aria-valuemax="100"
				>
					<span style:width="{progress}%"></span>
				</div>
			</section>

			<section class="card list" aria-label="Checkout bundles">
				{#each bundles as b, i (b.key)}
					<TaskRow
						label={b.label}
						amount={formatMoney(b.amount)}
						status={bundleStatus(b)}
						sub={bundleSub(b)}
						photoUrl={bundleThumb(b)}
						divider={i > 0}
						onclick={() => {
							openBundle(b.key);
						}}
					/>
				{/each}
			</section>

			<p class="meta fine">
				{#if cleaningFee > 0}
					Each photo you send gets back its share of your {formatMoney(cleaningFee)} cleaning fee unless
					your host rejects it. Your host keeps the share for a chore with no photo.
				{:else}
					Each photo you send earns its share of the bundle unless your host rejects it.
				{/if}
				Up to {formatMoney(maxBack)} for this stay. {windowNotice}
				{payoutLine}
				{#if !cleaningFee}All optional.{/if}
				{limitNote}
				<a href={resolve('/[slug]', { slug: 'task-policy' })}>Task policy</a>
			</p>
		</main>

		<div class="dock">
			<Button fullWidth loading={leaving} onclick={finish}>
				{plan === 'check_out' ? 'Check out' : 'Done'}{shown > 0
					? ` · ${formatMoney(shown)} back`
					: ''}
			</Button>
		</div>
	{:else}
		<main class="content done">
			<svg
				class="seal"
				class:draw={!reduced}
				width="56"
				height="56"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.2"
				stroke-linecap="round"
				stroke-linejoin="round"
				role="img"
				aria-label="Done"
				><path
					pathLength="1"
					d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
				/><path pathLength="1" d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
			>

			{#if shown > 0}
				<h1 id="done-heading" class="serif figure-lg" tabindex="-1">
					{cashbackHeadline(formatMoney(shown), {
						refund: trip.cashbackRefund,
						paidOut,
						approved
					})}
				</h1>
				<p class="lede">{payoutLine}</p>
			{:else}
				<h1 id="done-heading" class="serif figure-lg" tabindex="-1">
					{#if checkedOut}All checked out.{:else}Saved for now.{/if}
				</h1>
				<p class="lede">
					{timing === 'open'
						? `No ${backName.toLowerCase()} yet. You can still add photos.`
						: `No ${backName.toLowerCase()} yet.`}
				</p>
			{/if}
			{#if !checkedOut}
				<p class="lede">{notCheckedOutLine(stay)}</p>
			{/if}

			<section class="card rows" aria-label="Your {backName.toLowerCase()}">
				<Row
					label={paidOut
						? `${backName} sent`
						: refundFailed
							? `${backName} owed`
							: `${backName} on track`}
					value={formatMoney(shown)}
					tone="green"
					divider={false}
				/>
				<Row label="Waiting for your host" value="{waitingCount} of {bundles.length}" />
			</section>
		</main>

		<div class="dock">
			{#if data.reviewed}
				<Button fullWidth href="/trips/{data.id}">Awesome</Button>
			{:else if stay?.phase === 'completed'}
				<Button fullWidth href="/reviews/{data.id}">Leave a review</Button>
			{:else}
				<Button fullWidth href="/trips/{data.id}">Back to your trip</Button>
			{/if}
			{#if photosLeft}
				<div class="dock-back">
					<Button variant="ghost" size="sm" onclick={() => (view = 'tasks')}>Back to tasks</Button>
				</div>
			{/if}
		</div>
	{/if}
</div>

<Modal bind:open={hostReviewOpen} narrow small title="Sent to your host">
	<div class="host-review">
		<img src="/icons/cash-stack.webp" alt="" width="72" height="72" />
		<h2 class="serif host-review-title">Your host will review it.</h2>
		<p class="lede">
			{waitingCount === 1 ? 'Your photos are' : `Photos for ${waitingCount} bundles are`} with your host
			now. They have until {formatWhen(trip?.settlesAt ?? '')} to look.
		</p>
		<p class="lede">
			Hosts can take a little while. We will tell you the moment your {backName.toLowerCase()} is on its
			way.
		</p>
		<Button fullWidth onclick={() => (hostReviewOpen = false)}>Got it</Button>
	</div>
</Modal>

<input
	bind:this={fileInput}
	class="sr-only"
	type="file"
	accept="image/jpeg,image/png,image/webp,image/heic"
	capture="environment"
	tabindex="-1"
	aria-hidden="true"
	onchange={onPhoto}
/>

<p class="sr-only" aria-live="polite">{announcement}</p>

<dialog
	bind:this={sheet}
	class="sheet"
	aria-labelledby="sheet-title"
	onclose={() => {
		bundleKey = null;
		taskKey = null;
		sendError = '';
		discardDraft();
	}}
	onclick={(e) => {
		if (e.target === sheet) closeSheet();
	}}
>
	{#if bundle && task}
		{@const bundleDone = isBundleDone(bundle)}
		{@const drafting = draft?.taskKey === task.key}
		<div class="sheet-body">
			<div class="sheet-top">
				<span class="pill">{bundle.label} · <b>{formatMoney(bundle.amount)}</b></span>
				<button type="button" class="close" aria-label="Close" onclick={closeSheet}>
					<svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.7"
						stroke-linecap="round"
						aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg
					>
				</button>
			</div>

			<ol class="steps" aria-label="{bundle.label} steps">
				{#each bundle.tasks as t (t.key)}
					<li class:current={t.key === task.key && !bundleDone} class:ok={t.status === 'approved'}>
						<span class="dot" aria-hidden="true">
							{#if t.status === 'approved'}
								<svg
									width="12"
									height="12"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2.6"
									stroke-linecap="round"
									stroke-linejoin="round"><path d="M6 12.5l4 4 8-9" /></svg
								>
							{/if}
						</span>
						<span>{t.label}</span>
						<span class="sr-only"
							>{t.status === 'approved' ? ', done' : t.key === task.key ? ', current' : ''}</span
						>
					</li>
				{/each}
			</ol>

			<div class="frame" class:dim={task.status === 'rejected' && !drafting} class:busy={sending}>
				{#if frameUrl}
					{@const failedPhoto = task.photoUrl}
					<img
						src={frameUrl}
						alt="Your photo of {task.label.toLowerCase()}"
						onerror={() => {
							if (failedPhoto) brokenPhotos[failedPhoto] = true;
						}}
					/>
				{:else if drafting}
					<span class="chosen">Photo chosen</span>
				{:else}
					<span class="corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
				{/if}
				{#if task.status === 'approved' && !drafting}
					<span class="chip-verified">
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
							><path
								d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
							/><path d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
						>Accepted
					</span>
				{/if}
			</div>

			{#if drafting}
				<h2 id="sheet-title" class="serif sheet-title">Send this photo?</h2>
				<p class="lede">{task.hint}</p>
				{@render howTo(task)}
				{#if sendError}<p class="error" role="alert">{sendError}</p>{/if}
				<div class="sheet-actions">
					<Button fullWidth loading={sending} onclick={sendPhoto}>Send photo</Button>
					<Button variant="ghost" size="sm" disabled={sending} onclick={takePhoto}>
						Choose another
					</Button>
				</div>
			{:else if bundleDone}
				<h2 id="sheet-title" class="serif sheet-title">
					{bundle.label} done. +{formatMoney(bundle.amount)}
				</h2>
				<p class="lede">
					{nextBundle ? `Next up: ${nextBundle.label.toLowerCase()}.` : 'That was the last bundle.'}
				</p>
				<div class="sheet-actions">
					<Button fullWidth onclick={goNextBundle}
						>{nextBundle ? 'Next bundle' : 'Back to checkout'}</Button
					>
				</div>
			{:else if task.status === 'rejected'}
				<h2 id="sheet-title" class="serif sheet-title">Not accepted.</h2>
				<p class="lede">
					{task.note ? `Your host said: ${task.note}` : 'Your host did not accept this photo.'}
				</p>
				<p class="lede">The host decides on chore photos, so this photo will not pay.</p>
				<div class="sheet-actions">
					{#if nextInBundle}
						<Button fullWidth onclick={goNextStep}>Next step</Button>
					{:else}
						<Button variant="ghost" size="sm" onclick={closeSheet}>Close</Button>
					{/if}
				</div>
			{:else if task.status === 'approved'}
				<h2 id="sheet-title" class="serif sheet-title">Looks good.</h2>
				<p class="lede">
					{nextInBundle
						? `Next: ${nextInBundle.label.toLowerCase()}.`
						: 'Nothing else to send here.'}
				</p>
				<div class="sheet-actions">
					<Button fullWidth onclick={goNextStep} disabled={!nextInBundle}>Next step</Button>
				</div>
			{:else if task.status === 'checking'}
				<h2 id="sheet-title" class="serif sheet-title">Photo sent.</h2>
				<p class="lede">
					It counts unless your host rejects it before {formatWhen(trip?.settlesAt ?? '')}.
				</p>
				<div class="sheet-actions">
					{#if nextInBundle}
						<Button fullWidth onclick={goNextStep}>Next step</Button>
					{:else}
						<Button variant="ghost" size="sm" onclick={closeSheet}>Close</Button>
					{/if}
				</div>
			{:else}
				<h2 id="sheet-title" class="serif sheet-title">{task.label}</h2>
				<p class="lede">{task.hint}</p>
				{@render howTo(task)}
				{#if sendError}<p class="error" role="alert">{sendError}</p>{/if}
				<div class="sheet-actions">
					{#if !trip?.verified}
						<Button fullWidth href={verifyHref}>Verify to earn this back</Button>
					{:else if !trip.canEarn}
						<p class="lede">
							{timing === 'open'
								? 'You can add photos once your booking is paid and confirmed.'
								: windowNotice}
						</p>
					{:else}
						<Button fullWidth onclick={takePhoto}>
							{#snippet leading()}
								<svg
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-linecap="round"
									stroke-linejoin="round"
									><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
								>
							{/snippet}
							Take photo
						</Button>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</dialog>

{#snippet howTo(chore: CashbackTask)}
	{#if chore.instructions}<p class="lede how">{chore.instructions}</p>{/if}
	{#if chore.exampleUrl}
		<figure class="example">
			<img src={chore.exampleUrl} alt="Your host’s example of {chore.label.toLowerCase()}" />
			<figcaption class="meta">Your host’s example</figcaption>
		</figure>
	{/if}
{/snippet}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}

	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	.screen {
		display: flex;
		flex-direction: column;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 12px;
		padding-bottom: 12px;
	}
	h1 {
		margin: 4px 0 8px;
		font-size: 36px;
		line-height: 1;
	}

	.how {
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.example {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
	}
	.example img {
		width: 100%;
		max-height: 220px;
		border-radius: 16px;
		object-fit: contain;
		background: var(--bg-sunken);
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.fine {
		padding: 0 4px;
	}
	.fine a {
		color: var(--bg-ink);
	}

	.progress {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px;
	}
	.progress-top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 12px;
	}
	.figure {
		font-size: 30px;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.progress .meta {
		font-variant-numeric: tabular-nums;
	}
	.bar {
		height: 6px;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--bg-verified);
		transition: width var(--bg-card-time) var(--bg-card-ease);
	}

	.list {
		padding: 0 14px;
	}
	.rows {
		padding: 0 16px;
	}

	.dock {
		position: sticky;
		bottom: 0;
		margin: 0 -20px;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
		background: linear-gradient(to top, var(--bg-ground) 70%, transparent);
	}

	.done {
		gap: 14px;
		padding-top: 48px;
	}
	.seal {
		color: var(--bg-verified);
	}
	.figure-lg {
		margin: 0;
		font-size: clamp(44px, 13vw, 56px);
		line-height: 0.95;
		font-variant-numeric: tabular-nums;
	}
	.figure-lg:focus {
		outline: none;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	@media (prefers-reduced-motion: no-preference) {
		.seal.draw path {
			stroke-dasharray: 1;
			stroke-dashoffset: 1;
			animation: draw 600ms var(--bg-card-ease) forwards;
		}
		.seal.draw path + path {
			animation-delay: 300ms;
		}
	}
	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	.sheet {
		width: 100%;
		max-width: 480px;
		max-height: calc(100dvh - 24px);
		margin: auto auto 0;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		background: var(--bg-ground);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.sheet::backdrop {
		background: rgba(21, 18, 15, 0.42);
		backdrop-filter: blur(4px);
	}
	@media (min-width: 560px) {
		.sheet {
			margin: auto;
			border-radius: var(--bg-radius-sheet);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.sheet[open] {
			animation: sheet-rise 420ms var(--bg-card-ease);
		}
		.sheet[open]::backdrop {
			animation: fade-in var(--bg-card-time) ease-out;
		}
	}
	@keyframes sheet-rise {
		from {
			translate: 0 24px;
			opacity: 0;
		}
	}
	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}
	.sheet-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
	}
	.sheet-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.pill {
		padding: 10px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 14px;
	}
	.close {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.steps {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding: 4px 16px;
		border-radius: 20px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		list-style: none;
	}
	.steps li {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 36px;
		color: var(--bg-ink-3);
		font-size: 14px;
	}
	.steps li.current {
		color: var(--bg-ink);
		font-weight: 500;
	}
	.steps li.ok {
		color: var(--bg-verified-ink);
	}
	.dot {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 20px;
		height: 20px;
		border: 1.5px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
	}
	.current .dot {
		border-color: var(--bg-ink);
	}
	.ok .dot {
		border: 0;
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}

	.frame {
		position: relative;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background:
			radial-gradient(60% 40% at 70% 20%, rgba(255, 240, 214, 0.55), rgba(255, 240, 214, 0) 70%),
			linear-gradient(170deg, #9c8b70 0%, #5e5040 60%, #3a3128 100%);
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.frame.dim {
		filter: brightness(0.6);
	}
	.frame.busy img {
		opacity: 0.6;
	}
	.chosen {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		color: #faf8f3;
		font-size: 15px;
		font-weight: 500;
	}
	.corners {
		position: absolute;
		inset: 24px 40px;
	}
	.corners i {
		position: absolute;
		width: 28px;
		height: 28px;
		border: 3px solid #faf8f3;
	}
	.corners i:nth-child(1) {
		top: 0;
		left: 0;
		border-right: 0;
		border-bottom: 0;
		border-top-left-radius: 18px;
	}
	.corners i:nth-child(2) {
		top: 0;
		right: 0;
		border-bottom: 0;
		border-left: 0;
		border-top-right-radius: 18px;
	}
	.corners i:nth-child(3) {
		bottom: 0;
		left: 0;
		border-top: 0;
		border-right: 0;
		border-bottom-left-radius: 18px;
	}
	.corners i:nth-child(4) {
		right: 0;
		bottom: 0;
		border-top: 0;
		border-left: 0;
		border-bottom-right-radius: 18px;
	}
	.chip-verified {
		position: absolute;
		bottom: 14px;
		left: 14px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 28px;
		padding: 0 11px 0 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.sheet-title {
		margin: 0;
		font-size: 36px;
		line-height: 1;
	}
	.sheet-actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		margin-top: 4px;
	}

	.notice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		padding: 16px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
		line-height: 1.45;
	}
	.dock-back {
		display: flex;
		justify-content: center;
		margin-top: 8px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
	.host-review {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 4px 4px 8px;
		text-align: center;
	}
	.host-review-title {
		margin: 0;
		font-size: 28px;
		line-height: 1.05;
	}
</style>
