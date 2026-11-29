<script lang="ts">
	import { onMount } from 'svelte';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import IdCapture from '#lib/components/identity/IdCapture.svelte';
	import IdResult from '#lib/components/identity/IdResult.svelte';
	import { failureOf, isSignedIn } from '#lib/api/api.ts';
	import { SIGN_IN_PATH } from '#lib/auth/paths.ts';
	import { claimSession } from '#lib/identity/api.ts';
	import { CONTINUE_PATH, takeHandoffToken } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	type View = 'loading' | 'signin' | 'invalid' | 'capture' | 'result';
	let view = $state<View>('loading');
	let message = $state('');
	let session = $state<IdSession | null>(null);

	onMount(async () => {
		const token = takeHandoffToken(window as { __bgIdHandoff?: string }, location.hash);
		// Drop the token from the address bar and history right away.
		history.replaceState(null, '', CONTINUE_PATH);
		if (!token) {
			view = 'invalid';
			return;
		}
		if (!(await isSignedIn())) {
			// The token isn't carried through sign-in (it would end up in a URL
			// the server sees). After signing in, scan the code again.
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

<TopBar title="Verify your ID" />

<main class="page">
	{#if view === 'loading'}
		<BrandLoader />
	{:else if view === 'signin'}
		<h1>Sign in on this phone</h1>
		<p>Sign in with the same account you used on your computer, then scan the code again.</p>
		<Button
			variant="primary"
			fullWidth
			href={`${SIGN_IN_PATH}?next=${encodeURIComponent(CONTINUE_PATH)}`}>Sign in</Button
		>
	{:else if view === 'invalid'}
		<h1>This link doesn’t work</h1>
		<p>
			{message || 'It may have expired or been used already.'} Start again on your computer to get a new
			code.
		</p>
	{:else if view === 'capture' && session}
		<h1>Add your ID</h1>
		<IdCapture {session} onsession={updated} />
	{:else if view === 'result' && session}
		<IdResult {session} />
	{/if}
</main>

<style>
	.page {
		display: grid;
		gap: 16px;
		max-width: 560px;
		margin: 0 auto;
		padding: 16px;
	}
	h1,
	p {
		margin: 0;
	}
</style>
