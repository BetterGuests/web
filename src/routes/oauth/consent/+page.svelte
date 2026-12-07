<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { answerConsent, describeConsent, type ConsentClient } from '#lib/api/oauthConsent.ts';
	import { consentRequestFrom } from '#lib/api/oauthConsentRequest.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';

	const request = $derived(consentRequestFrom(page.url.searchParams));

	let client = $state<ConsentClient | null>(null);
	let invalid = $state(false);
	let busy = $state(false);
	let failure = $state('');

	onMount(async () => {
		try {
			client = await describeConsent(request);
		} catch {
			invalid = true;
			return;
		}
		await requireAccount({ next: page.url.pathname + page.url.search });
	});

	async function answer(approve: boolean) {
		busy = true;
		failure = '';
		try {
			window.location.assign(await answerConsent(request, approve));
		} catch (error) {
			failure = failureOf(error).message;
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>Connect {client?.name ?? 'an app'} · BetterGuests</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main>
	{#if invalid}
		<h1>This link has expired or isn't valid</h1>
		<p>
			Go back to the app and choose to connect (or reconnect) your BetterGuests account again. That
			gives you a fresh link.
		</p>
	{:else if client}
		<h1>Connect {client.name} to BetterGuests?</h1>
		<p>If you allow this, {client.name} can, on your behalf:</p>
		<ul>
			<li>Search stays and see prices</li>
			<li>Send a booking request for a stay and dates you agree to</li>
			<li>See the status of your bookings</li>
		</ul>
		<p class="fine">
			It can't see your messages or payment details, cancel stays, or change your account. Hosts
			still approve every request. You'll be sent back to {client.redirectHost}. Already connected?
			Allowing again just renews it. You can stop sharing any time in Settings, under Connected
			apps.
		</p>
		<div class="actions">
			<button class="deny" disabled={busy} onclick={() => answer(false)}>Not now</button>
			<button class="allow" disabled={busy} onclick={() => answer(true)}>Allow</button>
		</div>
	{/if}
</main>
<ErrorToast message={failure} />

<style>
	main {
		max-width: 28rem;
		margin: 4rem auto;
		padding: 0 1.25rem;
		color: var(--bg-ink);
	}
	h1 {
		font-size: 1.5rem;
		margin-bottom: 1rem;
	}
	ul {
		padding-left: 1.25rem;
		margin: 0.75rem 0 1rem;
		line-height: 1.7;
	}
	.fine {
		font-size: 0.875rem;
		opacity: 0.75;
	}
	.actions {
		display: flex;
		gap: 0.75rem;
		margin-top: 1.5rem;
	}
	button {
		flex: 1;
		padding: 0.8rem 1rem;
		border-radius: 0.75rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.allow {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		border: 0;
	}
	.deny {
		background: transparent;
		color: var(--bg-ink);
		border: 1px solid var(--bg-secondary-border);
	}
</style>
