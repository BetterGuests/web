<script lang="ts">
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { page } from '$app/state';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		actOnBooking,
		formatMoney,
		formatRange,
		listHostRequests,
		type BookingAction,
		type BookingDetail
	} from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let requests = $state<BookingDetail[]>([]);
	let busyId = $state<string | null>(null);
	let errors = $state<Record<string, string>>({});
	const ID_REQUIRED = 403;
	let idLapsed = $state(false);

	let failure = $state<unknown>(null);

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

	async function decide(request: BookingDetail, action: Exclude<BookingAction, 'cancel'>) {
		if (busyId) return;
		busyId = request.id;
		errors = { ...errors, [request.id]: '' };
		try {
			await actOnBooking(request.id, action);
			showToast(requestDecidedNotice(action, request.guestName), { tone: 'info' });
			await refreshQuietly();
		} catch (error) {
			const needsId = failureOf(error).status === ID_REQUIRED;
			if (needsId) idLapsed = true;
			else {
				errors = { ...errors, [request.id]: 'That did not go through. Refresh and try again.' };
			}
			await refreshQuietly();
		} finally {
			busyId = null;
		}
	}

	async function messageGuest(request: BookingDetail) {
		if (busyId) return;
		busyId = request.id;
		try {
			const conversation = await openConversation({ bookingId: request.id });
			await goto(
				resolve('/hosting/messages/[conversationId]', { conversationId: conversation.id })
			);
		} catch {
			errors = { ...errors, [request.id]: 'We could not open the chat. Try again.' };
		} finally {
			busyId = null;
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
					? `${requests.length} ${requests.length === 1 ? 'request is' : 'requests are'} waiting. Guests are not charged until you approve.`
					: 'No requests are waiting.'}
			</p>

			{#if idLapsed}
				<p class="error" role="alert">Verify your ID again to approve bookings.</p>
				<Button size="md" href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
			{/if}
			<ul class="row">
				{#each requests as request (request.id)}
					<li class="card">
						<h2 class="name">
							{request.guestName}
							{#if request.guestVerified}<span class="badge">Verified</span>{/if}
						</h2>
						<GuestRating bookingId={request.id} guestName={request.guestName} />
						<ReviewSummary source="guest" id={request.id} />
						<p class="meta">{request.listingTitle}</p>
						<p class="dates">{formatRange(request.startsOn, request.endsOn)}</p>
						<p class="meta">
							{request.nights}
							{request.nights === 1 ? 'night' : 'nights'} · {formatMoney(
								request.totalCents,
								request.currency
							)}
						</p>
						{#if errors[request.id]}<p class="error" role="alert">{errors[request.id]}</p>{/if}
						<a
							class="open"
							href={resolve('/hosting/reservations/[bookingId]', { bookingId: request.id })}
						>
							View request
						</a>
						<div class="actions">
							<Button
								size="md"
								loading={busyId === request.id}
								onclick={() => decide(request, 'approve')}>Approve</Button
							>
							<Button
								size="md"
								variant="danger"
								disabled={busyId === request.id}
								onclick={() => decide(request, 'decline')}>Decline</Button
							>
							<Button
								size="md"
								variant="ghost"
								disabled={busyId === request.id}
								onclick={() => messageGuest(request)}>Message</Button
							>
							<ReportButton
								target="guest"
								label="Report"
								name={request.guestName}
								context={{ bookingId: request.id }}
							/>
						</div>
					</li>
				{/each}
			</ul>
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
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(320px, 85vw);
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 18px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		scroll-snap-align: start;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 20px;
		font-weight: 600;
	}
	.badge {
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.meta,
	.dates {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.dates {
		color: var(--bg-ink);
		font-size: 16px;
	}
	.open {
		align-self: flex-start;
		margin-top: 8px;
		color: var(--bg-ink);
		font-size: 14px;
		text-underline-offset: 3px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}
	.error {
		margin: 8px 0 0;
		color: var(--bg-error);
		font-size: 13px;
	}
</style>
