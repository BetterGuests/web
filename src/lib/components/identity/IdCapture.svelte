<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { showDialog } from '#lib/ui/showDialog.ts';
	import { onDestroy, tick, untrack } from 'svelte';
	import { Button, Checkbox } from '#lib/brand/index.ts';
	import ChoiceTiles from '#lib/components/ChoiceTiles.svelte';
	import DocumentCamera from '#lib/components/identity/DocumentCamera.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import IdArt from '#lib/components/identity/IdArt.svelte';
	import { failureOf } from '#lib/api/api.ts';
	import {
		cancelSession,
		requestManualCheck,
		sessionStatus,
		submitSession,
		uploadSide
	} from '#lib/identity/api.ts';
	import type { Device } from '#lib/identity/device.ts';
	import {
		DOCUMENT_LABELS,
		SIDE_NAMES,
		SIDE_PROMPTS,
		photoTips,
		readyToSend,
		sidesFor
	} from '#lib/identity/flow.ts';
	import {
		captureSteps,
		nextOpenStep,
		openingCaptureStep,
		stepBefore,
		type CaptureStep
	} from '#lib/identity/steps.ts';
	import type { DocumentType, IdSession, Side } from '#lib/identity/types.ts';
	import { ISSUERS, needsIssuer, passportOnly, readsBarcode } from '#lib/identity/issuers.ts';

	interface Props {
		session: IdSession;
		device: Device;
		onsession: (session: IdSession) => void;
		onswitch?: () => void;
	}

	let { session, device, onsession, onswitch }: Props = $props();

	const KINDS: DocumentType[] = ['drivers_license', 'state_id', 'passport'];
	const KIND_OPTIONS = KINDS.map((value) => ({ value, label: DOCUMENT_LABELS[value] }));
	const ISSUER_OPTIONS = ISSUERS.map(([value, label]) => ({ value, label }));

	let chosenKind = $state<string>('drivers_license');
	let shooting = $state(false);
	let sending = $state(false);
	let busy = $state(false);
	let message = $state('');
	let previews = $state<Record<string, string>>({});
	let tips = $state<Record<string, string[]>>({});
	let cameraDialog = $state<HTMLDialogElement | null>(null);

	const handheld = $derived(device !== 'desktop');
	const kind = $derived(session.documentType ?? (chosenKind as DocumentType));
	const locked = $derived(session.documentType !== null);
	let issuer = $state('');
	let skipBarcode = $state(false);
	const askIssuer = $derived(needsIssuer(kind));
	const frontOnly = $derived(askIssuer && !readsBarcode(issuer, skipBarcode));
	const needsPassport = $derived(askIssuer && passportOnly(issuer));
	const issuerBlocks = $derived(askIssuer && (issuer === '' || needsPassport));
	const issuerName = $derived(ISSUER_OPTIONS.find(({ value }) => value === issuer)?.label ?? '');
	const sides = $derived(sidesFor(kind, session.selfieRequired, frontOnly));
	const steps = $derived(captureSteps(askIssuer, sides));
	let wanted = $state<CaptureStep>(
		untrack(() =>
			openingCaptureStep(
				session,
				sidesFor(session.documentType ?? 'drivers_license', session.selfieRequired)
			)
		)
	);
	const step = $derived<CaptureStep>(
		issuerBlocks && wanted !== 'kind' ? 'issuer' : steps.includes(wanted) ? wanted : 'review'
	);
	const side = $derived(sides.find((candidate) => candidate === step) ?? null);
	const added = $derived(side !== null && session.sidesUploaded.includes(side));
	const previous = $derived(stepBefore(steps, step, locked));
	const ready = $derived(readyToSend(session, frontOnly) && !issuerBlocks);
	const title = $derived(
		side
			? SIDE_PROMPTS[side].title
			: step === 'kind'
				? 'Choose your ID'
				: step === 'issuer'
					? 'Where was it issued?'
					: 'Check and send'
	);
	let retaking = $state(false);
	let heading = $state<HTMLHeadingElement | null>(null);

	async function go(target: CaptureStep) {
		retaking = false;
		message = '';
		wanted = target;
		await tick();
		heading?.focus();
	}

	function advance() {
		void go(nextOpenStep(sides, session.sidesUploaded));
	}

	function goBack() {
		if (previous) void go(previous);
	}

	function usePassport() {
		chosenKind = 'passport';
		void go('passport');
	}

	let manualAsked = $state(false);

	// New Hampshire and Rhode Island residents without a passport can ask the
	// team for a short live video check instead. Nothing is recorded.
	async function askManualCheck() {
		busy = true;
		message = '';
		try {
			await requestManualCheck(issuer);
			manualAsked = true;
		} catch (error) {
			message = failureOf(error).message || 'We couldn’t send your request. Try again.';
		} finally {
			busy = false;
		}
	}

	$effect(() => {
		if (!cameraDialog) return;
		if (shooting && !cameraDialog.open) showDialog(cameraDialog);
		if (!shooting && cameraDialog.open) cameraDialog.close();
	});

	function forgetPreviews() {
		for (const url of Object.values(previews)) URL.revokeObjectURL(url);
		previews = {};
	}

	onDestroy(forgetPreviews);

	function closeCamera() {
		shooting = false;
	}

	function finishedSide() {
		shooting = false;
		advance();
	}

	function keepCameraWhileSending(event: Event) {
		if (sending) event.preventDefault();
	}

	async function sendPhoto(side: Side, photo: Blob): Promise<string[]> {
		message = '';
		try {
			const result = await uploadSide(
				session.id,
				kind,
				side,
				photo,
				askIssuer ? issuer : '',
				skipBarcode
			);
			if (previews[side]) URL.revokeObjectURL(previews[side]);
			previews = { ...previews, [side]: URL.createObjectURL(photo) };
			const found = photoTips(result.quality.problems, side);
			tips = { ...tips, [side]: found };
			onsession(result.session);
			return found;
		} catch (error) {
			throw new Error(failureOf(error).message || 'We couldn’t send that photo. Try again.', {
				cause: error
			});
		}
	}

	async function sentAlready(): Promise<IdSession | null> {
		try {
			const found = await sessionStatus(session.id);
			return found.state === 'processing' || found.state === 'manual_review' ? found : null;
		} catch {
			return null;
		}
	}

	async function send() {
		busy = true;
		message = '';
		try {
			const result = await submitSession(session.id, askIssuer ? issuer : '', skipBarcode);
			forgetPreviews();
			onsession(result);
		} catch (error) {
			const accepted = await sentAlready();
			if (accepted) {
				forgetPreviews();
				onsession(accepted);
				return;
			}
			message = failureOf(error).message || 'We couldn’t send your ID. Try again.';
		} finally {
			busy = false;
		}
	}

	async function cancel() {
		busy = true;
		try {
			forgetPreviews();
			onsession(await cancelSession(session.id));
		} catch (error) {
			message = failureOf(error).message;
		} finally {
			busy = false;
		}
	}
</script>

<div class="capture-flow">
	<header class="step-head">
		{#if previous}
			<Button variant="ghost" size="sm" disabled={busy || sending} onclick={goBack}>Back</Button>
		{/if}
		<p class="count">Step {steps.indexOf(step) + 1} of {steps.length}</p>
		{#if !(side && !handheld && (!added || retaking))}
			<h1 bind:this={heading} tabindex="-1">{title}</h1>
		{/if}
	</header>

	{#if step === 'kind'}
		<ChoiceTiles
			legend="Which ID are you using?"
			name="id-kind"
			options={KIND_OPTIONS}
			bind:value={chosenKind}
		/>
		<Button
			variant="accent"
			fullWidth
			onclick={() => {
				void go(askIssuer ? 'issuer' : nextOpenStep(sides, session.sidesUploaded));
			}}
		>
			Continue
		</Button>
	{:else if step === 'issuer'}
		<div class="issuer">
			<span aria-hidden="true">State that issued it</span>
			<Dropdown
				label="State that issued it"
				placeholder="Choose a state"
				options={ISSUER_OPTIONS}
				bind:value={issuer}
			/>
		</div>
		{#if needsPassport}
			<div class="notice" role="status">
				<div class="notice-art"><IdArt name="passport" /></div>
				<div>
					<p class="notice-title">Use your passport</p>
					<p>{issuerName} law limits recording driver’s licenses.</p>
				</div>
				{#if !locked}
					<Button variant="accent" size="md" disabled={busy} onclick={usePassport}>
						Switch to passport
					</Button>
					{#if manualAsked}
						<p role="status">
							Request sent. We’ll email you to set up a short live video call where you hold your
							license up to the camera. Nothing is recorded.
						</p>
					{:else}
						<Button variant="secondary" size="md" disabled={busy} onclick={askManualCheck}>
							No passport? Ask for a live video check
						</Button>
					{/if}
				{/if}
			</div>
		{:else}
			{#if issuer !== '' && readsBarcode(issuer, false)}
				<Checkbox bind:checked={skipBarcode} disabled={busy}>
					Don’t read my barcode. Review the front instead.
				</Checkbox>
			{:else if issuer !== ''}
				<p class="front-only">Front only. We don’t read {issuerName} barcodes.</p>
			{/if}
			<Button variant="accent" fullWidth disabled={issuerBlocks} onclick={advance}>Continue</Button>
		{/if}
	{:else if side && !handheld && (!added || retaking)}
		{#key side}
			<DocumentCamera
				{side}
				bind:sending
				onsend={(photo: Blob) => sendPhoto(side, photo)}
				ondone={finishedSide}
			/>
		{/key}
	{:else if side}
		<div class="shot">
			{#if previews[side]}
				<img src={previews[side]} alt="Your {SIDE_NAMES[side].toLowerCase()} photo" />
			{:else}
				<div class="shot-art"><IdArt name={side} done={added} /></div>
			{/if}
			<p>{added ? 'Added' : SIDE_PROMPTS[side].hint}</p>
			{#each tips[side] ?? [] as tip (tip)}
				<p class="tip">{tip}</p>
			{/each}
		</div>
		{#if added}
			<Button variant="accent" fullWidth onclick={advance}>Continue</Button>
			<Button
				variant="secondary"
				fullWidth
				disabled={sending}
				onclick={() => {
					retaking = true;
					shooting = handheld;
				}}
			>
				Retake
			</Button>
		{:else}
			<Button
				variant="accent"
				fullWidth
				onclick={() => {
					shooting = true;
				}}
			>
				{side === 'selfie' ? 'Take selfie' : 'Take photo'}
			</Button>
		{/if}
	{:else}
		<ol class="sides" aria-label="Photos to send">
			{#each sides as each (each)}
				{@const uploaded = session.sidesUploaded.includes(each)}
				<li>
					{#if previews[each]}
						<img src={previews[each]} alt="" />
					{:else}
						<div class="side-art"><IdArt name={each} done={uploaded} /></div>
					{/if}
					<div class="about">
						<span class="name">{SIDE_NAMES[each]}</span>
						<span class="state">{uploaded ? 'Added' : 'Needed'}</span>
					</div>
					<Button
						variant="ghost"
						size="sm"
						disabled={busy}
						onclick={() => {
							void go(each);
						}}
					>
						View<span class="sr-only"> {SIDE_NAMES[each].toLowerCase()}</span>
					</Button>
				</li>
			{/each}
		</ol>
		<Button variant="accent" fullWidth disabled={!ready} loading={busy} onclick={send}>
			Send for review
		</Button>
	{/if}

	{#if handheld}
		<dialog
			bind:this={cameraDialog}
			class="camera"
			aria-label="Camera"
			oncancel={keepCameraWhileSending}
			onclose={closeCamera}
		>
			{#if shooting && side}
				{#key side}
					<DocumentCamera
						immersive
						{side}
						bind:sending
						onsend={(photo: Blob) => sendPhoto(side, photo)}
						ondone={finishedSide}
						onclose={sending ? undefined : closeCamera}
					/>
				{/key}
			{/if}
		</dialog>
	{/if}

	<div class="leave">
		<ErrorToast {message} />
		{#if onswitch && !previous}
			<Button variant="secondary" fullWidth disabled={busy || sending} onclick={onswitch}>
				Continue on another device
			</Button>
			{#if locked}
				<p class="small">Switching deletes the photos you added, and you take them again.</p>
			{/if}
		{/if}
		<Button variant="ghost" fullWidth disabled={busy || sending} onclick={cancel}>
			Cancel and delete photos
		</Button>
	</div>
</div>

<style>
	.capture-flow {
		display: grid;
		gap: 16px;
		width: 100%;
		max-width: 560px;
		margin: 0 auto;
	}
	.step-head {
		display: grid;
		justify-items: start;
		gap: 8px;
	}
	.step-head > :global(.bg-btn) {
		margin-left: -12px;
	}
	h1,
	p {
		margin: 0;
	}
	h1:focus {
		outline: none;
	}
	.count,
	.state,
	.tip,
	.front-only {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.issuer {
		display: grid;
		gap: 8px;
		font-size: 14px;
	}
	.notice,
	.shot {
		display: grid;
		justify-items: center;
		gap: 12px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		text-align: center;
	}
	.notice-art {
		width: 120px;
	}
	.notice p,
	.shot p {
		color: var(--bg-ink-2);
	}
	.notice p.notice-title {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.notice :global(.bg-btn) {
		justify-self: stretch;
	}
	.shot-art {
		width: min(240px, 100%);
	}
	.shot img {
		max-width: 100%;
		max-height: 280px;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
	}
	.sides,
	.leave {
		display: grid;
		gap: 8px;
	}
	.sides {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sides li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 72px;
		padding: 12px 16px;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.sides img,
	.side-art {
		width: 72px;
		border-radius: 8px;
	}
	.about {
		display: grid;
		flex: 1;
		min-width: 0;
	}
	.name {
		font-weight: 600;
	}
	.small {
		color: var(--bg-ink-2);
		text-align: center;
	}
	.camera {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		height: 100%;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--bg-card);
		color: var(--bg-ink);
	}
	:global(html:has(dialog.camera[open])) {
		overflow: hidden;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
