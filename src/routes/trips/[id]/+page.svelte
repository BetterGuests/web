<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { getBookingReviews } from '#lib/api/reviews.ts';
	import { getStay, moveStay } from '#lib/api/stays.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import StayCancellation from '#lib/components/StayCancellation.svelte';
	import { formatMoment, phaseHeadline } from '#lib/trips/trips.ts';
	import type { BookingReviews, TripStay } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const REFRESH_MS = 60_000;

	const bookingId = $derived(page.params.id ?? '');

	let stay = $state<TripStay | null>(null);
	let reviews = $state<BookingReviews | null>(null);
	let failed = $state(false);
	let busy = $state(false);
	let leaving = $state(false);

	const isGuest = $derived(stay?.role === 'guest');
	const finished = $derived(stay?.phase === 'completed');
	const hasReviewSection = $derived(
		[reviews?.canReview, reviews?.mine, reviews?.theirs].some(Boolean)
	);
	const active = $derived(stay !== null && !['cancelled', 'completed'].includes(stay.phase));

	async function fetchStay() {
		stay = await getStay(bookingId);
		reviews = stay.phase === 'completed' ? await getBookingReviews(bookingId) : null;
		failed = false;
	}

	let failure = $state<unknown>(null);

	async function load() {
		failed = false;
		try {
			await fetchStay();
		} catch (error) {
			failure = error;
			failed = true;
		}
	}

	function refreshQuietly() {
		void fetchStay().catch(() => undefined);
	}

	async function move(step: 'check-in' | 'check-out') {
		if (busy) return;
		busy = true;
		try {
			stay = await moveStay(bookingId, step);
			leaving = false;
			refreshQuietly();
		} catch (error) {
			showToast(toastMessage(error));
			refreshQuietly();
		} finally {
			busy = false;
		}
	}

	async function message() {
		try {
			const conversation = await openConversation({ bookingId });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch (error) {
			showToast(toastMessage(error));
		}
	}

	onMount(() => {
		void load();
		const timer = setInterval(refreshQuietly, REFRESH_MS);
		const unsubscribe = subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'notification') refreshQuietly();
		});
		return () => {
			clearInterval(timer);
			unsubscribe();
		};
	});
</script>

<PageShell title="Your stay" heading={stay?.listingTitle ?? 'Your stay'} narrow>
	{#if failed}
		<ProblemScreen error={failure} onretry={load} />
	{:else if !stay}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="180px" radius="22px" /></div>
	{:else}
		<section class="card" aria-live="polite">
			<h2>{phaseHeadline(stay.phase, stay.role)}</h2>
			<dl>
				<div>
					<dt>Check-in</dt>
					<dd>{formatMoment(stay.checkInAt, stay.timeZone)}</dd>
					{#if stay.checkedInAt}
						<dd class="done">Checked in {formatMoment(stay.checkedInAt, stay.timeZone)}</dd>
					{/if}
				</div>
				<div>
					<dt>Checkout</dt>
					<dd>{formatMoment(stay.checkOutAt, stay.timeZone)}</dd>
					{#if stay.checkedOutAt}
						<dd class="done">Checked out {formatMoment(stay.checkedOutAt, stay.timeZone)}</dd>
					{/if}
				</div>
			</dl>
			{#if stay.canCheckIn}
				<Button fullWidth loading={busy} onclick={() => move('check-in')}>Check in</Button>
			{:else if stay.canCheckOut}
				<Button fullWidth onclick={() => (leaving = true)}>Check out</Button>
			{/if}
		</section>

		{#if stay.arrival && active}
			<section class="card">
				<h2>{isGuest ? 'Getting in' : 'What your guest sees'}</h2>
				{#if stay.arrival.entryCode}
					<p class="code"><span>Entry code</span><strong>{stay.arrival.entryCode}</strong></p>
				{/if}
				<p class="words">{stay.arrival.entryInstructions}</p>
				{#if stay.arrival.wifiName}
					<p class="line">Wi-Fi: <strong>{stay.arrival.wifiName}</strong></p>
				{/if}
				{#if stay.arrival.wifiPassword}
					<p class="line">Password: <strong>{stay.arrival.wifiPassword}</strong></p>
				{/if}
				{#if stay.arrival.checkoutInstructions}
					<h3>Before you leave</h3>
					<p class="words">{stay.arrival.checkoutInstructions}</p>
				{/if}
			</section>
		{:else if active && isGuest && stay.phase !== 'checked_out'}
			<section class="card">
				<h2>Getting in</h2>
				<p class="line">
					{stay.phase === 'upcoming' || stay.phase === 'awaiting_confirmation'
						? `Entry details open ${formatMoment(stay.arrivalOpensAt, stay.timeZone)}.`
						: 'Your host has not added entry details yet. Send them a message.'}
				</p>
			</section>
		{/if}

		{#if reviews && hasReviewSection}
			<section class="card">
				<h2>Reviews</h2>
				<Button
					fullWidth
					variant={reviews.canReview ? 'primary' : 'secondary'}
					href="/reviews/{bookingId}"
				>
					{reviews.canReview ? `Review ${reviews.subjectName}` : 'See reviews'}
				</Button>
			</section>
		{/if}

		<StayCancellation
			{bookingId}
			phase={stay.phase}
			timeZone={stay.timeZone}
			onchanged={refreshQuietly}
		/>

		<div class="actions">
			<Button fullWidth variant="secondary" onclick={message}>
				{isGuest ? 'Message your host' : 'Message your guest'}
			</Button>
			{#if isGuest}
				{#if finished || stay.phase === 'checked_in' || stay.phase === 'checked_out'}
					<Button variant="ghost" href="/trips/{bookingId}/tasks">Cash back tasks</Button>
				{/if}
			{:else}
				<GuestRating {bookingId} guestName="your guest" />
				<Button variant="ghost" href="/hosting/listings/{stay.listingId}/arrival">
					Edit check-in details
				</Button>
				<Button variant="ghost" href="/hosting/reservations/{bookingId}">Task photos</Button>
			{/if}
		</div>

		<Modal bind:open={leaving} title="Check out?" narrow>
			<div class="actions">
				<p class="line">Your host will be told you have left. The entry code stays with them.</p>
				<Button fullWidth loading={busy} onclick={() => move('check-out')}>Yes, check out</Button>
				<Button variant="ghost" onclick={() => (leaving = false)}>Not yet</Button>
			</div>
		</Modal>
	{/if}
</PageShell>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2,
	h3 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
	}
	h3 {
		margin-top: 8px;
		font-size: 16px;
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
	}
	dt {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	dd {
		margin: 2px 0 0;
		font-size: 16px;
	}
	dd.done {
		color: var(--bg-verified-ink);
		font-size: 14px;
	}
	.code {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 14px 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
	}
	.code span {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.code strong {
		font-size: 28px;
		letter-spacing: 0.08em;
		overflow-wrap: anywhere;
		user-select: all;
	}
	.words,
	.line {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.words {
		white-space: pre-line;
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}
</style>
