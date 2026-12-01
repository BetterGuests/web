<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { page } from '$app/state';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { actOnBooking, listHostRequests, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import HubPage from '#lib/components/HubPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SwipeRequest from '#lib/components/SwipeRequest.svelte';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { requestRefusal } from '#lib/trips/requestRefusal.ts';
	import { queueOrder, type Verdict } from '#lib/trips/swipe.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let requests = $state<BookingDetail[]>([]);
	let busy = $state<{ id: string; doing: Verdict | 'message' } | null>(null);
	let skipped = $state<string[]>([]);
	let errors = $state<Record<string, string>>({});
	const ID_REQUIRED = 403;
	let idLapsed = $state(false);
	let refusal = $state('');

	let failure = $state<unknown>(null);

	const current = $derived(queueOrder(requests, skipped)[0]);

	function skip(id: string) {
		skipped = [...skipped.filter((other) => other !== id), id];
	}

	async function load() {
		try {
			requests = await listHostRequests();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function refreshQuietly() {
		try {
			requests = await listHostRequests();
		} catch {
			return;
		}
	}

	async function decide(request: BookingDetail, verdict: Verdict, reason?: string) {
		if (busy) return;
		busy = { id: request.id, doing: verdict };
		errors = { ...errors, [request.id]: '' };
		refusal = '';
		const action = verdict === 'accept' ? 'approve' : 'decline';
		try {
			await actOnBooking(request.id, action, reason);
			showToast(requestDecidedNotice(action, request.guestName), { tone: 'info' });
			requests = requests.filter((other) => other.id !== request.id);
			await refreshQuietly();
		} catch (error) {
			const refused = failureOf(error);
			if (refused.status === ID_REQUIRED) idLapsed = true;
			else refusal = requestRefusal(request.guestName, refused);
			await refreshQuietly();
		} finally {
			busy = null;
		}
	}

	async function messageGuest(request: BookingDetail) {
		if (busy) return;
		busy = { id: request.id, doing: 'message' };
		try {
			const conversation = await openConversation({ bookingId: request.id });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch {
			errors = { ...errors, [request.id]: 'We could not open your messages. Try again.' };
		} finally {
			busy = null;
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'ready') void refreshQuietly();
		});
	});
</script>

<HubPage title="Booking requests">
	{#if phase === 'loading'}
		<div class="deck" role="status" aria-label="Loading booking requests">
			<Skeleton height="330px" radius="var(--bg-radius-action-card)" />
		</div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		{#if requests.length > 0}
			<p class="lede" role="status">
				{requests.length}
				{requests.length === 1 ? 'request' : 'requests'} waiting. Guests are not charged until you approve.
			</p>
		{:else}
			<ProfileEmpty
				image="/icons/desk-bell.webp"
				minHeight="360px"
				title="No requests waiting"
				message="New booking requests show up here."
				actionLabel="Go to overview"
				href={resolve('/hosting')}
			/>
		{/if}

		<ErrorToast message={refusal} />
		{#if idLapsed}
			<p class="error" role="alert">Verify your ID again to approve bookings.</p>
			<Button size="md" href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
		{/if}
		{#if current}
			<div class="deck">
				{#key current.id}
					<SwipeRequest
						request={current}
						busy={busy?.id === current.id ? busy.doing : null}
						error={errors[current.id]}
						onaccept={() => decide(current, 'accept')}
						onreject={(reason: string) => {
							void decide(current, 'reject', reason);
						}}
						onmessage={() => messageGuest(current)}
						onskip={requests.length > 1
							? () => {
									skip(current.id);
								}
							: undefined}
					/>
				{/key}
			</div>
		{/if}
	{/if}
</HubPage>

<style>
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.deck {
		width: 100%;
		max-width: 420px;
		margin: 0 auto;
		padding: 4px 0 12px;
	}
	.error {
		margin: 8px 0 0;
		color: var(--bg-error);
		font-size: 13px;
	}
</style>
