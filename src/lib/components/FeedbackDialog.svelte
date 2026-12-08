<script lang="ts">
	import DartSendButton from '#lib/components/DartSendButton.svelte';
	import { sendThenFly } from '#lib/ui/dartSend.ts';
	import { tick } from 'svelte';
	import { cssMs } from '#lib/ui/motion.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { sendFeedback } from '#lib/api/feedback.ts';
	import { adminState } from '#lib/auth/adminState.svelte.ts';
	import { Button } from '#lib/brand/index.ts';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import {
		canSendFeedback,
		FEEDBACK_STEPS,
		isScreenshotKey,
		MAX_FEEDBACK_MESSAGE,
		type FeedbackDraft,
		type FeedbackKind
	} from '#lib/feedback/feedback.ts';
	import { askAboutScreenshot, feedbackOverlay } from '#lib/feedback/feedbackOverlay.svelte.ts';
	import { shrinkScreenshot } from '#lib/feedback/screenshotFile.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	const KINDS = [
		{ value: 'bug', label: 'Bug' },
		{ value: 'idea', label: 'Idea' }
	];

	const ctx = useClerkContext();
	const group = $props.id();
	let kind = $state<FeedbackKind>('bug');
	let message = $state('');
	let screenshot = $state<Blob | null>(null);
	let preview = $state('');
	let busy = $state(false);
	let leaving = $state(false);
	let sent = $state(false);
	let problem = $state('');

	const title = $derived(feedbackOverlay.asking ? 'Did you find a bug?' : 'Send feedback');
	const draft = $derived<FeedbackDraft>({
		kind,
		step: feedbackOverlay.step,
		message,
		page: feedbackOverlay.page,
		screenshot
	});

	$effect(() => {
		if (!screenshot) {
			preview = '';
			return;
		}
		const url = URL.createObjectURL(screenshot);
		preview = url;
		return () => {
			URL.revokeObjectURL(url);
		};
	});

	function handleKeyUp(event: KeyboardEvent) {
		if (ctx.auth.userId && isScreenshotKey(event)) askAboutScreenshot(page.url.pathname);
	}

	async function attach(file: Blob) {
		problem = '';
		try {
			const shrunk = await shrinkScreenshot(file);
			if (shrunk) screenshot = shrunk;
			else problem = 'That picture is too big. Crop it and try again.';
		} catch {
			problem = 'We could not read that picture. Use a PNG or JPEG.';
		}
	}

	function pick(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (file) void attach(file);
	}

	function handlePaste(event: ClipboardEvent) {
		if (!feedbackOverlay.open || feedbackOverlay.asking || sent) return;
		const file = [...(event.clipboardData?.files ?? [])].find((item) =>
			item.type.startsWith('image/')
		);
		if (!file) return;
		event.preventDefault();
		void attach(file);
	}

	const phone = new MediaQuery('max-width: 720px');

	function close() {
		feedbackOverlay.open = false;
	}

	function reportBug() {
		kind = 'bug';
		feedbackOverlay.asking = false;
	}

	// The page is locked while this is open, but iOS can still nudge it for the keyboard.
	let pageTop = 0;
	$effect(() => {
		if (feedbackOverlay.open) pageTop = window.scrollY;
	});

	function handleClose() {
		if (page.url.pathname === feedbackOverlay.page && window.scrollY !== pageTop)
			window.scrollTo({ top: pageTop, behavior: 'instant' });
		forgetSentFeedback();
	}

	function forgetSentFeedback() {
		problem = '';
		if (!sent) return;
		sent = false;
		kind = 'bug';
		message = '';
		screenshot = null;
	}

	let flyDart: (() => Promise<void>) | undefined = $state();

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !canSendFeedback(draft)) return;
		busy = true;
		problem = '';
		try {
			// Throw the paper plane only once it has really gone through.
			await sendThenFly(
				() => sendFeedback(draft),
				flyDart,
				() => (busy = false)
			);
			leaving = true;
			await new Promise((resolve) => setTimeout(resolve, cssMs('--motion-fast', 140)));
			sent = true;
			await tick();
			if (!feedbackOverlay.open) forgetSentFeedback();
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			busy = false;
			leaving = false;
		}
	}
</script>

<svelte:window onkeyup={handleKeyUp} onpaste={handlePaste} />

<Modal
	bind:open={feedbackOverlay.open}
	{title}
	narrow={!phone.current}
	hug={sent}
	onclose={handleClose}
>
	{#if sent}
		<div class="sheet sent" role="status">
			<p class="lead">Feedback sent</p>
			<p>Only the Better Guests team can see it.</p>
			<Button fullWidth onclick={close}>Done</Button>
		</div>
	{:else if feedbackOverlay.asking}
		<div class="sheet">
			<Button fullWidth onclick={reportBug}>Report a bug</Button>
			<Button variant="ghost" fullWidth onclick={close}>Not now</Button>
		</div>
	{:else}
		<form class="sheet" class:leaving onsubmit={submit}>
			<fieldset>
				<legend>Step</legend>
				<div class="steps">
					{#each FEEDBACK_STEPS as step (step.value)}
						<label class="step">
							<input
								type="radio"
								name={group}
								value={step.value}
								bind:group={feedbackOverlay.step}
							/>
							<span>{step.label}</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<Segmented options={KINDS} bind:value={kind} label="Kind of feedback" mode="radio" />
			<label class="field">
				<span>{kind === 'bug' ? 'What went wrong?' : 'Your idea'}</span>
				<textarea bind:value={message} rows="4" maxlength={MAX_FEEDBACK_MESSAGE} required
				></textarea>
			</label>
			<div class="field">
				<span>Screenshot (optional)</span>
				{#if preview}
					<img class="preview" src={preview} alt="The screenshot you attached" />
					<Button variant="ghost" size="sm" onclick={() => (screenshot = null)}>
						Remove screenshot
					</Button>
				{:else}
					<label class="drop">
						<input type="file" accept="image/png,image/jpeg,image/webp" onchange={pick} />
						<span>Choose or paste a picture</span>
					</label>
				{/if}
			</div>
			<ErrorToast message={problem} />
			<DartSendButton
				bind:fly={flyDart}
				label="Send feedback"
				reseat={false}
				{busy}
				disabled={!canSendFeedback(draft)}
			/>
			{#if adminState.admin}
				<a class="team" href={resolve('/admin/feedback')} onclick={close}> Team feedback </a>
			{/if}
		</form>
	{/if}
</Modal>

<style>
	.sheet {
		display: flex;
		flex-direction: column;
		gap: 16px;
		text-align: left;
	}
	form {
		transition: opacity var(--motion-fast) var(--ease-in);
	}
	.leaving {
		opacity: 0;
	}
	.sent {
		animation: bg-fade-in var(--motion-base) var(--ease-out);
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.lead {
		font-size: 19px;
		font-weight: 600;
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend,
	.field > span {
		margin-bottom: 8px;
		padding: 0;
		font-size: 15px;
		font-weight: 600;
	}
	.steps {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.step {
		position: relative;
		cursor: pointer;
	}
	.step input,
	.drop input {
		position: absolute;
		opacity: 0;
	}
	.drop input {
		inset: 0;
		width: 100%;
		height: 100%;
		cursor: pointer;
	}
	.step span {
		display: flex;
		align-items: center;
		min-height: 40px;
		padding: 0 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 15px;
		white-space: nowrap;
		user-select: none;
	}
	.step input:checked + span {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.step input:focus-visible + span,
	.drop:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 1px;
	}
	.field {
		display: flex;
		flex-direction: column;
		align-items: stretch;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 1.4;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.drop {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 64px;
		padding: 12px;
		border: 1px dashed var(--bg-secondary-border);
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
		cursor: pointer;
	}
	.preview {
		align-self: center;
		max-width: 100%;
		max-height: 220px;
		margin-bottom: 8px;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		box-shadow: var(--bg-shadow-rest);
	}
	.team {
		align-self: center;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-decoration: none;
	}
	.team:hover {
		text-decoration: underline;
	}
</style>
