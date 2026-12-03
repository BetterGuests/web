<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onDestroy, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { BrandLoader, Button, Checkbox, TopBar } from '#lib/brand/index.ts';
	import ChoiceTiles from '#lib/components/ChoiceTiles.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import IdCapture from '#lib/components/identity/IdCapture.svelte';
	import IdHandoff from '#lib/components/identity/IdHandoff.svelte';
	import IdResult from '#lib/components/identity/IdResult.svelte';
	import TestIdSkip from '#lib/components/TestIdSkip.svelte';
	import { getVerificationStatus } from '#lib/api/verificationStatus.ts';
	import { failureOf } from '#lib/api/api.ts';
	import {
		cancelSession,
		idRequirements,
		latestStatus,
		sessionStatus,
		startSession
	} from '#lib/identity/api.ts';
	import { currentDevice, type Device } from '#lib/identity/device.ts';
	import { disclosureFor } from '#lib/identity/disclosure.ts';
	import { codeExpired, handoffLink, openingStep, stopsPolling } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';
	import { US_STATES } from '#lib/stays/macroRegions.ts';
	import { leaveIdCheckTo } from '#lib/trips/pageAccess.ts';

	const POLL_MS = 3000;
	const OUTSIDE_US = 'none';
	const CHECK_OPTIONS = [
		{ value: 'document', label: 'ID only' },
		{ value: 'selfie', label: 'ID and selfie' }
	];
	const RESIDENCE_OPTIONS = [...US_STATES, { value: OUTSIDE_US, label: 'I live outside the US' }];
	const HERE_OPTIONS = [...US_STATES, { value: OUTSIDE_US, label: 'I’m outside the US' }];

	type View = 'loading' | 'disclosure' | 'handoff' | 'capture' | 'result';

	let view = $state<View>('loading');
	let device = $state<Device>('phone');
	let consented = $state(false);
	let documentVersion = $state('');
	let selfieVersion = $state('');
	let checkChoice = $state<string>('document');
	let askState = $state(false);
	let residence = $state('');
	// Where the person is right now. The selfie needs both this and where
	// they live to be listed states: Illinois's BIPA and Washington's law
	// cover a face captured in the state, whatever the home state. Checked by
	// the server, never stored.
	let here = $state('');
	let starting = $state(false);
	let message = $state('');
	let session = $state<IdSession | null>(null);
	let link = $state('');
	let linkExpiresAt = 0;
	let linkExpired = $state(false);
	let replacing = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;

	const asked = $derived(safeNextPath(page.url.searchParams.get('next')));
	const next = $derived(asked ?? '/');
	const onward = $derived(leaveIdCheckTo(asked));
	const updating = $derived(page.url.searchParams.has('update'));
	const title = $derived(replacing ? 'Update your ID' : 'Verify your ID');
	const policyVersion = $derived(
		checkChoice === 'selfie' && selfieVersion ? selfieVersion : documentVersion
	);
	const disclosure = $derived(disclosureFor(policyVersion));
	const declared = $derived(askState && residence !== OUTSIDE_US ? residence : '');
	const awaitingResidence = $derived(askState && !residence);
	const awaitingHere = $derived(checkChoice === 'selfie' && !here);
	const roomy = $derived(
		view === 'disclosure' || view === 'handoff' || (view === 'capture' && device !== 'phone')
	);

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
	});

	onMount(async () => {
		device = currentDevice();
		const [standing, latest] = await Promise.all([
			getVerificationStatus().catch(() => null),
			latestStatus().catch(() => null)
		]);
		if (stopped) return;
		replacing = updating && standing?.verified === true;
		const opening = openingStep({ standing, latest, next: asked, updating });
		if (opening.step === 'leave') {
			await leave(opening.path);
		} else if (opening.step === 'result') {
			session = opening.session;
			view = 'result';
		} else {
			await showDisclosure();
		}
	});

	async function showDisclosure() {
		consented = false;
		checkChoice = 'document';
		try {
			const wanted = await idRequirements(residence === OUTSIDE_US ? '' : residence);
			documentVersion = wanted.policyVersion;
			selfieVersion = wanted.selfiePolicyVersion;
			askState = wanted.askState;
			if (!disclosureFor(documentVersion)) {
				message = 'Refresh the page to see the latest ID check terms.';
			}
		} catch (error) {
			documentVersion = '';
			selfieVersion = '';
			message = failureOf(error).message || 'We couldn’t load the ID check. Try again.';
		}
		view = 'disclosure';
	}

	async function chooseResidence() {
		message = '';
		await showDisclosure();
	}

	function chooseCheck(choice: string) {
		checkChoice = choice;
		consented = false;
		here = '';
	}

	// The selfie isn't offered where the person is now: fall back to ID only.
	async function chooseHere() {
		message = '';
		consented = false;
		const offered =
			here !== OUTSIDE_US &&
			((await idRequirements(here).catch(() => null))?.selfiePolicyVersion ?? '') !== '';
		if (!offered) {
			checkChoice = 'document';
			here = '';
			message = 'No selfie check where you are. We’ll check your ID only.';
		}
	}

	async function termsChanged(): Promise<boolean> {
		const latest = await idRequirements(declared).catch(() => null);
		const unchanged =
			latest?.policyVersion === documentVersion && latest.selfiePolicyVersion === selfieVersion;
		if (!latest || unchanged) return false;
		await showDisclosure();
		message ||= 'The ID check terms changed. Review them again.';
		return true;
	}

	function poll() {
		clearTimeout(timer);
		timer = setTimeout(() => {
			void refresh();
		}, POLL_MS);
	}

	function isShowingCodeFor(id: string): boolean {
		return !stopped && view === 'handoff' && session?.id === id;
	}

	async function refresh() {
		const watched = session;
		if (!watched || !isShowingCodeFor(watched.id)) return;
		const latest = await sessionStatus(watched.id).catch(() => watched);
		if (!isShowingCodeFor(watched.id)) return;
		session = latest;
		linkExpired = codeExpired(session, linkExpiresAt, Date.now());
		if (stopsPolling(session.state) || session.state === 'manual_review') {
			view = 'result';
			return;
		}
		poll();
	}

	async function start(target: 'handoff' | 'capture') {
		if (!consented || starting || awaitingResidence || awaitingHere) return;
		starting = true;
		message = '';
		try {
			const started = await startSession(
				true,
				policyVersion,
				declared,
				checkChoice === 'selfie' ? here : ''
			);
			session = started.session;
			linkExpiresAt = Date.parse(started.handoffExpiresAt);
			linkExpired = false;
			link = handoffLink(location.origin, started.handoffToken);
			view = target;
			if (target === 'handoff') poll();
		} catch (error) {
			const confirmAge = ageConfirmationPath(error, `${page.url.pathname}${page.url.search}`);
			if (confirmAge) {
				await leave(confirmAge);
				return;
			}
			if (await termsChanged()) return;
			message = failureOf(error).message || 'We couldn’t start the check. Try again.';
		} finally {
			starting = false;
		}
	}

	function useThisDevice() {
		clearTimeout(timer);
		link = '';
		view = 'capture';
	}

	async function leave(path: string) {
		await goto(resolve(path as '/'), { replace: true });
	}

	function updated(changed: IdSession) {
		session = changed;
		if (changed.state === 'cancelled' && onward) {
			view = 'loading';
			void leave(onward);
			return;
		}
		if (!['awaiting_document', 'document_received'].includes(changed.state)) view = 'result';
	}

	async function withdraw() {
		if (!session) return;
		await cancelSession(session.id);
		await retry();
	}

	async function retry() {
		session = null;
		message = '';
		view = 'loading';
		await showDisclosure();
	}
</script>

<svelte:head>
	<title>{title} · BetterGuest</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="page" class:roomy>
	<TopBar {title} backHref={next} />

	{#if view === 'loading'}
		<BrandLoader />
	{:else if view === 'disclosure' && disclosure}
		<h1>Before you start</h1>
		{#if replacing}
			<p>Your current ID stays verified during review.</p>
		{/if}
		{#if askState}
			<div class="residence">
				<span aria-hidden="true">State you live in</span>
				<Dropdown
					label="State you live in"
					placeholder="Choose your state"
					options={RESIDENCE_OPTIONS}
					bind:value={residence}
					onchange={chooseResidence}
				/>
			</div>
		{/if}
		{#if !awaitingResidence}
			{#if selfieVersion}
				<ChoiceTiles
					legend="How should we check your ID?"
					name="id-check"
					options={CHECK_OPTIONS}
					bind:value={() => checkChoice, chooseCheck}
				/>
				{#if checkChoice === 'selfie'}
					<div class="residence">
						<span aria-hidden="true">State you’re in right now</span>
						<Dropdown
							label="State you’re in right now"
							placeholder="Choose where you are"
							options={HERE_OPTIONS}
							bind:value={here}
							onchange={chooseHere}
						/>
					</div>
				{/if}
			{/if}
			<dl class="disclosure">
				{#each disclosure.items as item (item.heading)}
					<div>
						<dt>{item.heading}</dt>
						<dd>{item.body}</dd>
					</div>
				{/each}
			</dl>
			<div class="agree">
				<Checkbox checked={consented} onchange={(value: boolean) => (consented = value)}
					>{disclosure.consentLabel}</Checkbox
				>
				<ErrorToast {message} />
				<Button
					variant="accent"
					fullWidth
					disabled={!consented || awaitingHere}
					loading={starting}
					onclick={() => start(device === 'desktop' ? 'handoff' : 'capture')}
				>
					Continue
				</Button>
				<p class="small">
					Agreeing here is separate from our Terms. You can cancel at any time before sending.
				</p>
			</div>
		{/if}
	{:else if view === 'disclosure'}
		<p class="problem" role="alert">{message}</p>
		<Button variant="primary" fullWidth onclick={retry}>Try again</Button>
	{:else if view === 'handoff' && session}
		<ErrorToast {message} />
		<IdHandoff
			{session}
			{device}
			{link}
			expired={linkExpired}
			renewing={starting}
			onrenew={() => start('handoff')}
			onhere={useThisDevice}
		/>
	{:else if view === 'capture' && session}
		<ErrorToast {message} />
		<IdCapture {session} {device} onsession={updated} onswitch={() => start('handoff')} />
	{:else if view === 'result' && session}
		<IdResult {session} {replacing} onretry={retry} onwithdraw={withdraw} doneHref={next} />
	{/if}

	{#if !replacing && (view === 'disclosure' || view === 'handoff' || view === 'capture')}
		<TestIdSkip onskipped={() => leave(onward ?? '/')} />
	{/if}
</main>

<style>
	.page {
		display: grid;
		gap: 16px;
		align-content: start;
		max-width: 560px;
		margin: 0 auto;
		padding: 16px 16px max(32px, env(safe-area-inset-bottom));
	}
	h1,
	p {
		margin: 0;
	}
	.disclosure {
		display: grid;
		gap: 12px;
		margin: 0;
	}
	.disclosure dt {
		font-weight: 600;
	}
	.disclosure dd {
		margin: 4px 0 0;
	}
	.agree,
	.residence {
		display: grid;
		gap: 12px;
	}
	.residence {
		gap: 8px;
	}
	.problem {
		color: var(--bg-error);
	}
	.small {
		color: var(--bg-ink-2);
		font-size: 0.875rem;
	}
	@media (min-width: 720px) {
		.page.roomy {
			max-width: 880px;
		}
		.disclosure div {
			display: grid;
			grid-template-columns: 220px 1fr;
			gap: 16px;
			padding-bottom: 12px;
			border-bottom: 1px solid var(--bg-hairline);
		}
		.disclosure dd {
			margin: 0;
		}
		.agree {
			justify-self: center;
			width: min(100%, 480px);
		}
	}
</style>
