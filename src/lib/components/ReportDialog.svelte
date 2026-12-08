<script lang="ts">
	import DartSendButton from '#lib/components/DartSendButton.svelte';
	import { sendThenFly } from '#lib/ui/dartSend.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { sendReport } from '#lib/api/userReports.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { Button } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import {
		canSendReport,
		MAX_REPORT_DETAILS,
		reasonsFor,
		reportFailure,
		type ReportContext,
		type ReportDraft,
		type ReportReason,
		type ReportTarget
	} from '#lib/reports/reports.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Place {
		id: string;
		title: string;
	}

	interface Props {
		open: boolean;
		target: ReportTarget;
		name?: string;
		context?: ReportContext;
		places?: readonly Place[];
		stayStarted?: boolean;
	}

	let {
		open = $bindable(false),
		target,
		name,
		context,
		places = [],
		stayStarted = false
	}: Props = $props();

	const group = $props.id();
	let reason = $state<ReportReason | ''>('');
	let details = $state('');
	let placeId = $state('');
	let busy = $state(false);
	let sent = $state(false);
	let problem = $state('');

	const title = $derived(
		target === 'listing' ? 'Report this listing' : `Report ${name ?? `this ${target}`}`
	);
	const chosenContext = $derived<ReportContext>(
		context ?? { listingId: placeId || (places[0]?.id ?? '') }
	);
	const draft = $derived<ReportDraft>({ target, reason, details, context: chosenContext });

	function close() {
		open = false;
	}

	function forgetSentReport() {
		if (!sent) return;
		sent = false;
		reason = '';
		details = '';
	}

	let flyDart: (() => Promise<void>) | undefined = $state();

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !canSendReport(draft)) return;
		busy = true;
		problem = '';
		try {
			// Throw the paper plane only once it has really gone through.
			await sendThenFly(
				() => sendReport(draft),
				flyDart,
				() => (busy = false)
			);
			sent = true;
		} catch (error) {
			const { status, message } = failureOf(error);
			const refusal = reportFailure(status, message);
			if (refusal) problem = refusal;
			else showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}
</script>

<Modal
	bind:open
	{title}
	narrow
	onclose={() => {
		problem = '';
		forgetSentReport();
	}}
>
	{#if sent}
		<div class="sheet" role="status">
			<p class="lead">Report sent.</p>
			<p>The person you reported is not told.</p>
			<Button fullWidth onclick={close}>Done</Button>
		</div>
	{:else}
		<form class="sheet" onsubmit={submit}>
			{#if !context && places.length > 1}
				<label class="field">
					<span>Place</span>
					<select bind:value={placeId}>
						{#each places as place, index (place.id)}
							<option value={index === 0 ? '' : place.id}>{place.title}</option>
						{/each}
					</select>
				</label>
			{/if}
			<fieldset>
				<legend>Reason</legend>
				{#each reasonsFor(target, stayStarted) as option (option.value)}
					<label class="choice">
						<input type="radio" name={group} value={option.value} bind:group={reason} required />
						<span>{option.label}</span>
					</label>
				{/each}
			</fieldset>
			<label class="field">
				<span>What happened?</span>
				<textarea bind:value={details} rows="5" maxlength={MAX_REPORT_DETAILS} required></textarea>
			</label>
			<p class="note">If anyone is in danger, call local emergency services first.</p>
			<ErrorToast message={problem} />
			<DartSendButton
				bind:fly={flyDart}
				label="Send report"
				{busy}
				disabled={!canSendReport(draft)}
			/>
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
	p {
		margin: 0;
		line-height: 1.5;
	}
	.lead {
		font-size: 19px;
		font-weight: 600;
	}
	fieldset {
		display: flex;
		flex-direction: column;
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
	.choice {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 40px;
		font-size: 15px;
		cursor: pointer;
	}
	.choice input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--bg-ink);
	}
	.field {
		display: flex;
		flex-direction: column;
	}
	textarea,
	select {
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
	}
	textarea {
		resize: vertical;
	}
	textarea:focus-visible,
	select:focus-visible,
	.choice input:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
</style>
