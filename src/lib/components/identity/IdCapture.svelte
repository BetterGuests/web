<script lang="ts">
	import { showDialog } from '#lib/ui/showDialog.ts';
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import ChoiceTiles from '#lib/components/ChoiceTiles.svelte';
	import DocumentCamera from '#lib/components/identity/DocumentCamera.svelte';
	import { failureOf } from '#lib/api/api.ts';
	import { cancelSession, sessionStatus, submitSession, uploadSide } from '#lib/identity/api.ts';
	import type { Device } from '#lib/identity/device.ts';
	import {
		DOCUMENT_LABELS,
		SIDE_NAMES,
		photoTips,
		readyToSend,
		sidesFor
	} from '#lib/identity/flow.ts';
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

	let chosenKind = $state<string>('drivers_license');
	let pinned = $state<Side | null>(null);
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
	// A license can't be photographed until its state is chosen, and never
	// for passport-only states.
	const issuerBlocks = $derived(askIssuer && (issuer === '' || passportOnly(issuer)));
	const sides = $derived(sidesFor(kind, session.selfieRequired, frontOnly));
	const missing = $derived(sides.find((side) => !session.sidesUploaded.includes(side)) ?? null);
	const current = $derived(
		issuerBlocks ? null : pinned && sides.includes(pinned) ? pinned : missing
	);
	const ready = $derived(readyToSend(session, frontOnly) && pinned === null && !issuerBlocks);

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

	function shoot(side: Side | null) {
		pinned = side;
		shooting = handheld;
	}

	function closeCamera() {
		shooting = false;
		pinned = null;
	}

	function finishedSide() {
		pinned = null;
		if (missing === null) shooting = false;
	}

	function keepCameraWhileSending(event: Event) {
		if (sending) event.preventDefault();
	}

	async function sendPhoto(side: Side, photo: Blob): Promise<string[]> {
		pinned = side;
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
	<div class="flow" class:split={!handheld && current !== null}>
		<div class="pick">
			{#if !locked}
				<ChoiceTiles
					legend="Which ID are you using?"
					name="id-kind"
					options={KIND_OPTIONS}
					bind:value={chosenKind}
				/>
			{:else}
				<p class="using">Using your {DOCUMENT_LABELS[kind].toLowerCase()}</p>
			{/if}
			{#if askIssuer}
				<label class="issuer">
					<span>Which state issued it?</span>
					<select bind:value={issuer} disabled={busy}>
						<option value="">Choose</option>
						{#each ISSUERS as [code, name] (code)}<option value={code}>{name}</option>{/each}
					</select>
				</label>
				{#if passportOnly(issuer)}
					<p class="problem" role="status">
						Your state's law limits recording driver's licenses, so please use your passport for
						this check.
					</p>
				{:else if issuer !== ''}
					<label class="skip">
						<input type="checkbox" bind:checked={skipBarcode} disabled={busy} />
						<span>Don't read the barcode on my ID (we'll review the front instead)</span>
					</label>
				{/if}
			{/if}

			<ol class="sides" class:wide={device === 'tablet'} aria-label="Photos needed">
				{#each sides as side (side)}
					{@const added = session.sidesUploaded.includes(side)}
					<li class:added>
						{#if previews[side]}
							<img src={previews[side]} alt="" />
						{/if}
						<div class="about">
							<span class="name">{SIDE_NAMES[side]}</span>
							<span class="state">{added ? 'Added' : 'Needed'}</span>
							{#each tips[side] ?? [] as tip (tip)}
								<span class="tip">{tip}</span>
							{/each}
						</div>
						{#if added}
							<Button
								variant="ghost"
								size="sm"
								disabled={busy || sending}
								onclick={() => {
									shoot(side);
								}}
							>
								Retake<span class="sr-only"> {SIDE_NAMES[side].toLowerCase()}</span>
							</Button>
						{/if}
					</li>
				{/each}
			</ol>
		</div>

		{#if handheld}
			{#if missing}
				<Button
					variant="accent"
					fullWidth
					onclick={() => {
						shoot(null);
					}}
				>
					{missing === 'selfie'
						? 'Take selfie'
						: `Take photo: ${SIDE_NAMES[missing].toLowerCase()}`}
				</Button>
			{/if}
			<dialog
				bind:this={cameraDialog}
				class="camera"
				aria-label="Camera"
				oncancel={keepCameraWhileSending}
				onclose={closeCamera}
			>
				{#if shooting && current}
					{#key current}
						<DocumentCamera
							immersive
							side={current}
							bind:sending
							onsend={(photo: Blob) => sendPhoto(current, photo)}
							ondone={finishedSide}
							onclose={sending ? undefined : closeCamera}
						/>
					{/key}
				{/if}
			</dialog>
		{:else if current}
			<div class="viewfinder">
				{#key current}
					<DocumentCamera
						side={current}
						bind:sending
						onsend={(photo: Blob) => sendPhoto(current, photo)}
						ondone={finishedSide}
					/>
				{/key}
			</div>
		{/if}

		<div class="actions">
			{#if message}
				<p class="problem" role="alert">{message}</p>
			{/if}

			{#if ready}
				<Button variant="accent" fullWidth loading={busy} onclick={send}>Send for review</Button>
			{/if}
			{#if onswitch}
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
</div>

<style>
	.capture-flow {
		container-type: inline-size;
	}
	.flow,
	.pick,
	.actions {
		display: grid;
		gap: 16px;
		align-content: start;
		min-width: 0;
	}
	@container (min-width: 720px) {
		.flow.split {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			grid-template-rows: auto 1fr;
			grid-template-areas: 'pick camera' 'actions camera';
			column-gap: 32px;
		}
		.split .pick {
			grid-area: pick;
		}
		.split .viewfinder {
			grid-area: camera;
		}
		.split .actions {
			grid-area: actions;
		}
	}
	.using,
	.problem,
	.small {
		margin: 0;
	}
	.using {
		font-weight: 600;
	}
	.problem {
		color: var(--bg-error);
	}
	.small {
		color: var(--bg-ink-2);
		font-size: 0.875rem;
		text-align: center;
	}
	.issuer {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 14px;
	}
	.skip {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		font-size: 14px;
	}
	.issuer select {
		padding: 10px;
		border-radius: 10px;
		border: 1px solid var(--bg-hairline);
		background: transparent;
		color: inherit;
		font: inherit;
	}
	.sides {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sides.wide {
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
	}
	.sides li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 72px;
		padding: 12px 16px;
		border-radius: 16px;
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.sides li.added {
		background: var(--bg-sunken);
	}
	.sides img {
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
	.state,
	.tip {
		color: var(--bg-ink-2);
		font-size: 0.875rem;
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
	:global(body:has(dialog.camera[open])) {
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
