<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { actOnBooking, listHostRequests, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import HostRequest from '#lib/components/HostRequest.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { requestRefusal } from '#lib/trips/requestRefusal.ts';
	import { queueOrder, type Verdict } from '#lib/trips/swipe.ts';
	import { tripCard } from '#lib/trips/tripCard.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const ID_REQUIRED = 403;

	let phase = $state<Phase>('loading');
	let failure = $state<unknown>(null);
	let requests = $state<BookingDetail[]>([]);
	let skipped = $state<string[]>([]);
	let busy = $state<{ id: string; doing: Verdict | 'message' } | null>(null);
	let refusal = $state('');
	let idLapsed = $state(false);

	const current = $derived(queueOrder(requests, skipped)[0]);
	const model = $derived(
		current ? tripCard({ booking: current, stay: null, reviews: null, now: new Date() }) : null
	);

	async function load() {
		phase = 'loading';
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
		refusal = '';
		const action = verdict === 'accept' ? 'approve' : 'decline';
		try {
			const decided = await actOnBooking(request.id, action, reason);
			showToast(requestDecidedNotice(action, request.guestName, decided.payment), { tone: 'info' });
			requests = requests.filter((other) => other.id !== request.id);
		} catch (error) {
			const refused = failureOf(error);
			if (refused.status === ID_REQUIRED) idLapsed = true;
			else refusal = requestRefusal(request.guestName, refused);
		} finally {
			busy = null;
			await refreshQuietly();
		}
	}

	async function messageGuest(request: BookingDetail) {
		if (busy) return;
		busy = { id: request.id, doing: 'message' };
		try {
			const conversation = await openConversation({ bookingId: request.id });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch {
			refusal = 'We could not open your messages. Try again.';
		} finally {
			busy = null;
		}
	}

	function skip(id: string) {
		skipped = [...skipped.filter((other) => other !== id), id];
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'ready') void refreshQuietly();
		});
	});
</script>

<PageShell title="Booking requests" heading="Booking requests" column="card" onrefresh={load}>
	{#if phase === 'loading'}
		<div role="status" aria-label="Loading booking requests">
			<Skeleton height="420px" radius="var(--bg-radius-card)" />
		</div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if current && model}
		<p class="lede" role="status">
			{requests.length === 1 ? 'A guest is waiting' : `${requests.length} guests are waiting`} for your
			answer.
		</p>
		<ErrorToast message={refusal} />
		{#if idLapsed}
			<p class="error" role="alert">Verify your ID again to approve bookings.</p>
			<Button size="md" href={resolve(idCheckPath(page.url.pathname) as '/')}>Verify my ID</Button>
		{/if}
		{#key current.id}
			<HostRequest
				booking={current}
				{model}
				stay={null}
				busy={busy?.id === current.id && busy.doing !== 'message' ? busy.doing : null}
				messaging={busy?.id === current.id && busy.doing === 'message'}
				onapprove={() => decide(current, 'accept')}
				ondeny={(reason: string) => {
					void decide(current, 'reject', reason);
				}}
				onmessage={() => messageGuest(current)}
			>
				{#snippet extras()}
					{#if requests.length > 1}
						<Button
							variant="ghost"
							fullWidth
							disabled={!!busy}
							onclick={() => {
								skip(current.id);
							}}
						>
							Next request
						</Button>
					{/if}
				{/snippet}
			</HostRequest>
		{/key}
	{:else}
		<ErrorToast message={refusal} />
		<ProfileEmpty
			image="/icons/desk-bell.webp"
			minHeight="360px"
			title="No requests waiting"
			message="New booking requests show up here."
			actionLabel="Go to messages"
			href={resolve('/messages')}
		/>
	{/if}
</PageShell>

<style>
	.lede {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.error {
		margin: 8px 0;
		color: var(--bg-error);
		font-size: 13px;
	}
</style>
