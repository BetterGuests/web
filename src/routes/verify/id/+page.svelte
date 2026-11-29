<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import { BrandLoader, Button, Checkbox, TopBar } from '#lib/brand/index.ts';
	import SandQr from '#lib/components/SandQr.svelte';
	import IdCapture from '#lib/components/identity/IdCapture.svelte';
	import IdResult from '#lib/components/identity/IdResult.svelte';
	import { failureOf } from '#lib/api/api.ts';
	import { latestStatus, sessionStatus, startSession } from '#lib/identity/api.ts';
	import { CONSENT_LABEL, DISCLOSURE } from '#lib/identity/disclosure.ts';
	import { desktopStep, handoffLink, stopsPolling, type DesktopStep } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	const POLL_MS = 3000;
	const DESKTOP_QUERY = '(pointer: fine) and (min-width: 768px)';

	type View = 'loading' | 'disclosure' | 'handoff' | 'capture' | 'result';

	let view = $state<View>('loading');
	let consented = $state(false);
	let starting = $state(false);
	let message = $state('');
	let session = $state<IdSession | null>(null);
	let link = $state('');
	let linkExpiresAt = 0;
	let linkExpired = $state(false);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;

	const STEP_COPY: Record<DesktopStep, string> = {
		waiting: 'Waiting for your phone…',
		connected: 'Phone connected. Take the photos on your phone.',
		capturing: 'Taking photos…',
		processing: 'Checking your document…',
		review: 'Sent for review.',
		verified: 'Done.',
		unsuccessful: 'Not accepted.',
		expired: 'This check has ended.'
	};
	const step = $derived(session ? desktopStep(session) : 'waiting');
	// Where to go after a pass, e.g. back to publishing a listing.
	const next = $derived(safeNextPath(page.url.searchParams.get('next')) ?? '/');

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
	});

	onMount(async () => {
		try {
			const latest = await latestStatus();
			if (['verified', 'manual_review', 'processing'].includes(latest.state)) {
				session = latest;
				view = 'result';
				return;
			}
		} catch {
			// No status yet: show the disclosure.
		}
		view = 'disclosure';
	});

	function poll() {
		clearTimeout(timer);
		timer = setTimeout(() => {
			void refresh();
		}, POLL_MS);
	}

	async function refresh() {
		if (stopped || !session) return;
		linkExpired = Date.now() >= linkExpiresAt;
		try {
			session = await sessionStatus(session.id);
		} catch {
			// Keep polling; the status route may blip.
		}
		if (stopsPolling(session.state) || session.state === 'manual_review') {
			view = 'result';
			return;
		}
		poll();
	}

	async function start() {
		if (!consented || starting) return;
		starting = true;
		message = '';
		try {
			const started = await startSession(true);
			session = started.session;
			linkExpiresAt = Date.parse(started.handoffExpiresAt);
			linkExpired = false;
			// The token lives only in memory and in the QR code's URL fragment.
			link = handoffLink(location.origin, started.handoffToken);
			view = window.matchMedia(DESKTOP_QUERY).matches ? 'handoff' : 'capture';
			if (view === 'handoff') poll();
		} catch (error) {
			message = failureOf(error).message || 'We couldn’t start the check. Try again.';
		} finally {
			starting = false;
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
		} catch {
			copied = false;
		}
	}

	function useThisDevice() {
		clearTimeout(timer);
		link = '';
		view = 'capture';
	}

	function updated(next: IdSession) {
		session = next;
		if (!['awaiting_document', 'document_received'].includes(next.state)) view = 'result';
	}

	function retry() {
		session = null;
		consented = false;
		view = 'disclosure';
	}
</script>

<svelte:head>
	<title>Verify your ID · BetterGuest</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<TopBar title="Verify your ID" backHref={next} />

<main class="page">
	{#if view === 'loading'}
		<BrandLoader />
	{:else if view === 'disclosure'}
		<h1>Before you start</h1>
		<dl class="disclosure">
			{#each DISCLOSURE as item (item.heading)}
				<dt>{item.heading}</dt>
				<dd>{item.body}</dd>
			{/each}
		</dl>
		<Checkbox checked={consented} onchange={(value: boolean) => (consented = value)}
			>{CONSENT_LABEL}</Checkbox
		>
		{#if message}<p class="problem" role="alert">{message}</p>{/if}
		<Button variant="accent" fullWidth disabled={!consented} loading={starting} onclick={start}>
			Continue
		</Button>
		<p class="small">
			Agreeing here is separate from our Terms. You can cancel at any time before sending.
		</p>
	{:else if view === 'handoff' && session}
		<h1>Scan with your phone</h1>
		<p>Open your phone’s camera and scan this code. Sign in with the same account on your phone.</p>
		<div class="qr">
			{#if linkExpired}
				<p>This code has expired.</p>
				<Button variant="primary" onclick={start} loading={starting}>Get a new code</Button>
			{:else}
				<SandQr {link} />
			{/if}
		</div>
		<p class="status" role="status" aria-live="polite">{STEP_COPY[step]}</p>
		<details class="alternatives">
			<summary>Can’t scan the code?</summary>
			<p>
				Copy the link and open it on your phone, signed in to the same account. It works once and
				expires in 10 minutes.
			</p>
			<Button variant="secondary" size="sm" onclick={copyLink}
				>{copied ? 'Copied' : 'Copy link'}</Button
			>
			<p>Or take or choose the photos on this computer.</p>
			<Button variant="secondary" size="sm" onclick={useThisDevice}>Use this device</Button>
		</details>
	{:else if view === 'capture' && session}
		<h1>Add your ID</h1>
		<IdCapture {session} onsession={updated} />
	{:else if view === 'result' && session}
		<IdResult {session} onretry={retry} doneHref={next} />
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
	h1 {
		margin: 0;
	}
	.disclosure {
		display: grid;
		gap: 4px 0;
		margin: 0;
	}
	.disclosure dt {
		margin-top: 8px;
		font-weight: 600;
	}
	.disclosure dd {
		margin: 0;
	}
	.qr {
		display: grid;
		place-items: center;
		width: min(320px, 100%);
		margin: 8px auto;
	}
	.status {
		text-align: center;
		font-weight: 600;
	}
	.alternatives {
		display: grid;
		gap: 8px;
	}
	.problem {
		margin: 0;
		color: var(--bg-error);
	}
	.small {
		margin: 0;
		font-size: 0.875rem;
		color: var(--bg-sand-ink);
	}
</style>
