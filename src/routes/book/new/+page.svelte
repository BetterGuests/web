<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { api } from '#lib/api/api.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { Button, Row } from '#lib/brand/index.ts';
	import Shell from '../Shell.svelte';
	import { describeApiError } from '../messages.ts';
	import type { ErrorMessage } from '../types.ts';
	import { readString } from '#lib/api/json.ts';
	import { describeStay } from './stay.ts';

	const DATE = /^\d{4}-\d{2}-\d{2}$/;
	const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

	const listing = $derived(page.url.searchParams.get('listing') ?? '');
	const start = $derived(page.url.searchParams.get('start') ?? '');
	const end = $derived(page.url.searchParams.get('end') ?? '');
	const valid = $derived(UUID.test(listing) && DATE.test(start) && DATE.test(end) && start < end);
	const stay = $derived(valid ? describeStay(start, end) : null);

	let problem = $state<ErrorMessage | null>(null);
	let working = $state(false);
	let declined = $state(false);

	async function requestToBook() {
		if (!valid || working) return;
		problem = null;
		declined = false;
		working = true;
		try {
			if (!(await requireAccount())) {
				declined = true;
				return;
			}
			const booking = await api('/api/v1/bookings', {
				method: 'POST',
				body: { listing_id: listing, starts_on: start, ends_on: end }
			});
			await goto(resolve('/book/[bookingId]', { bookingId: readString(booking, 'id') }), {
				replace: true
			});
		} catch (error) {
			const returnTo = `${page.url.pathname}${page.url.search}`;
			if (ageConfirmationPath(error, returnTo)) {
				await goto(resolve(`/confirm-age?next=${encodeURIComponent(returnTo)}`), { replace: true });
				return;
			}
			problem = describeApiError(error);
		} finally {
			working = false;
		}
	}
</script>

<svelte:head>
	<title>Request to book · BetterGuests</title>
</svelte:head>

<Shell>
	{#if !valid || !stay}
		<h1 class="serif">Pick your <em>dates.</em></h1>
		<p class="lede">We need a stay and two dates to start. Go back and choose them.</p>
		<Button href="/" fullWidth>Find a stay</Button>
	{:else}
		<h1 class="serif">Request to <em>book.</em></h1>
		<p class="lede">Check your dates. You will make an account and verify your ID to send this.</p>

		<section class="card rows" aria-label="Your stay">
			<Row label="Check in" value={stay.checkIn} divider={false} />
			<Row label="Check out" value={stay.checkOut} />
			<Row label="Length" value={stay.nights} />
		</section>

		{#if declined}
			<p class="lede" role="status">
				You need an account and a verified ID to hold your dates. Try again when you are ready.
			</p>
		{/if}
		{#if problem}
			<h2 class="serif sub">{problem.title}</h2>
			<p class="lede" role="alert">{problem.body}</p>
		{/if}

		{#if problem && !problem.canRetry}
			<Button href="/" fullWidth>Find a stay</Button>
		{:else}
			<Button fullWidth loading={working} onclick={requestToBook}>
				{problem ? 'Try again' : 'Request to book'}
			</Button>
		{/if}
	{/if}
</Shell>

<style>
	.serif {
		margin: 4px 0 8px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	.sub {
		font-size: 24px;
	}
	.card {
		margin: 0 0 12px;
		padding: 0 16px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.lede {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
