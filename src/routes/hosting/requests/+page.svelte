<script lang="ts">
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { page } from '$app/state';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import { actOnBooking, listHostRequests, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import SwipeRequest from '#lib/components/SwipeRequest.svelte';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { queueOrder, type Verdict } from '#lib/trips/swipe.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let requests = $state<BookingDetail[]>([]);
	let busy = $state<{ id: string; doing: Verdict | 'message' } | null>(null);
	let skipped = $state<string[]>([]);
	let errors = $state<Record<string, string>>({});
	const ID_REQUIRED = 403;
	let idLapsed = $state(false);

	let failure = $state<unknown>(null);

	const current = $derived(queueOrder(requests, skipped)[0]);

	function skip(id: string) {
		skipped = [...skipped.filter((other) => other !== id), id];
	}

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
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
		const action = verdict === 'accept' ? 'approve' : 'decline';
		try {
			await actOnBooking(request.id, action, reason);
			showToast(requestDecidedNotice(action, request.guestName), { tone: 'info' });
			requests = requests.filter((other) => other.id !== request.id);
			await refreshQuietly();
		} catch (error) {
			const needsId = failureOf(error).status === ID_REQUIRED;
			if (needsId) idLapsed = true;
			else {
				errors = { ...errors, [request.id]: 'That did not go through. Try again.' };
			}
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
			await goto(
				resolve('/hosting/messages/[conversationId]', { conversationId: conversation.id })
			);
		} catch {
			errors = { ...errors, [request.id]: 'We could not open the chat. Try again.' };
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

<svelte:head>
	<title>Booking requests · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/hosting" title="Booking requests" />
	<main class="content">
		<h1 class="serif">Waiting for <em>you.</em></h1>

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to see your requests.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<p class="lede" role="status">
				{requests.length
					? `${requests.length} ${requests.length === 1 ? 'request is' : 'requests are'} waiting. Guests are not charged until you accept.`
					: 'No requests are waiting.'}
			</p>

			{#if idLapsed}
				<p class="error" role="alert">Verify your ID again to accept bookings.</p>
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
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
		overflow-x: hidden;
	}
	.screen {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		padding: 8px var(--bg-page-x) 48px;
		overflow-x: hidden;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.serif {
		margin: 4px 0 4px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	em {
		font-style: normal;
	}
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
