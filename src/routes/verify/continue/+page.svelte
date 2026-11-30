<script lang="ts">
	import { onMount } from 'svelte';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import IdCapture from '#lib/components/identity/IdCapture.svelte';
	import IdResult from '#lib/components/identity/IdResult.svelte';
	import { failureOf, isSignedIn } from '#lib/api/api.ts';
	import { SIGN_IN_PATH } from '#lib/auth/paths.ts';
	import { claimSession } from '#lib/identity/api.ts';
	import { currentDevice, type Device } from '#lib/identity/device.ts';
	import { CONTINUE_PATH, takeHandoffToken } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	type View = 'loading' | 'signin' | 'invalid' | 'capture' | 'result';
	let view = $state<View>('loading');
	let message = $state('');
	let session = $state<IdSession | null>(null);
	let device = $state<Device>('phone');

	onMount(async () => {
		device = currentDevice();
		const token = takeHandoffToken(window as { __bgIdHandoff?: string }, location.hash);
		history.replaceState(null, '', CONTINUE_PATH);
		if (!token) {
			view = 'invalid';
			return;
		}
		if (!(await isSignedIn())) {
			view = 'signin';
			return;
		}
		try {
			session = await claimSession(token);
			view = 'capture';
		} catch (error) {
			message = failureOf(error).message;
			view = 'invalid';
		}
	});

	function updated(next: IdSession) {
		session = next;
		if (!['awaiting_document', 'document_received'].includes(next.state)) view = 'result';
	}
</script>

<svelte:head>
	<title>Verify your ID · BetterGuest</title>
	<meta name="robots" content="noindex" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<main class="page">
	<TopBar title="Verify your ID" />

	{#if view === 'loading'}
		<BrandLoader />
	{:else if view === 'signin'}
		<h1>Sign in on this device</h1>
		<p>Sign in with the same account you used on your other screen, then scan the code again.</p>
		<Button
			variant="primary"
			fullWidth
			href={`${SIGN_IN_PATH}?next=${encodeURIComponent(CONTINUE_PATH)}`}>Sign in</Button
		>
	{:else if view === 'invalid'}
		<h1>This link doesn’t work</h1>
		<p>
			{message || 'It may have expired or been used already.'} Get a new code on the screen that showed
			it.
		</p>
	{:else if view === 'capture' && session}
		<h1>Add your ID</h1>
		<IdCapture {session} {device} onsession={updated} />
		<p class="small">You can also finish on the screen that showed the code.</p>
	{:else if view === 'result' && session}
		<IdResult {session} />
	{/if}
</main>

<style>
	.page {
		display: grid;
		gap: 16px;
		max-width: 560px;
		align-content: start;
		margin: 0 auto;
		padding: 16px 16px max(32px, env(safe-area-inset-bottom));
	}
	h1,
	p {
		margin: 0;
	}
	.small {
		color: var(--bg-ink-2);
		font-size: 0.875rem;
		text-align: center;
	}
</style>
