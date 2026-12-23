<script lang="ts">
	import { cancelStay, getCancellationOptions, reportProblem } from '#lib/api/cancellations.ts';
	import { Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { cancelledHeadline } from '#lib/trips/cancellation.ts';
	import { BOOKING_CANCELLED, REPORT_SENT } from '#lib/trips/notices.ts';
	import { formatMoment } from '#lib/trips/trips.ts';
	import type { CancellationOptions, StayPhase } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		bookingId: string;
		phase: StayPhase;
		timeZone: string;
		onchanged: () => void;
	}

	let { bookingId, phase, timeZone, onchanged }: Props = $props();

	let options = $state<CancellationOptions | null>(null);
	let confirming = $state(false);
	let reporting = $state(false);
	let details = $state('');
	let busy = $state(false);
	let failed = $state(false);

	async function load(id: string, _seenPhase: StayPhase) {
		try {
			options = await getCancellationOptions(id);
			failed = false;
		} catch (error) {
			console.warn('Could not load the cancellation details', error);
			failed = true;
		}
	}

	$effect(() => {
		void load(bookingId, phase);
	});

	function cancellationWarning(terms: CancellationOptions): string {
		if (terms.role !== 'guest') {
			return 'These dates stay blocked.\nThree cancellations in 12 months pause the listing.';
		}
		return 'Confirmed bookings are non-refundable.\nThe host is told right away.';
	}

	async function run(
		action: () => Promise<CancellationOptions>,
		notice: (updated: CancellationOptions) => string
	) {
		if (busy) return;
		busy = true;
		try {
			const updated = await action();
			options = updated;
			showToast(notice(updated), { tone: 'info' });
			confirming = false;
			reporting = false;
			onchanged();
		} catch (error) {
			showToast(toastMessage(error));
			await load(bookingId, phase);
		} finally {
			busy = false;
		}
	}
</script>

{#if failed}
	<section class="card">
		<p role="alert">Booking details didn’t load.</p>
		<Button size="md" variant="secondary" fullWidth onclick={() => load(bookingId, phase)}
			>Try again</Button
		>
	</section>
{/if}

{#if options?.cancellation}
	<section class="card">
		<h2>{cancelledHeadline(options.cancellation.cancelledBy)}</h2>
	</section>
{/if}

{#if options?.report}
	<section class="card">
		<h2>{options.report.resolved ? 'Report reviewed' : 'Problem reported'}</h2>
		<p class="words">{options.report.details}</p>
		<p>{options.report.resolved ? options.report.note : 'In review.'}</p>
	</section>
{/if}

{#if options?.canReport && options.reportClosesAt}
	<section class="card">
		<h2>Something wrong?</h2>
		<p>
			Report entry or listing problems by {formatMoment(options.reportClosesAt, timeZone)}.
		</p>
		<Button size="md" variant="secondary" fullWidth onclick={() => (reporting = true)}>
			Report a problem
		</Button>
	</section>
{/if}

{#if options?.canCancel}
	<Button size="md" variant="ghost" onclick={() => (confirming = true)}>Cancel booking</Button>

	<ConfirmDelete
		bind:open={confirming}
		title="Cancel this booking?"
		message={cancellationWarning(options)}
		confirmLabel="Cancel booking"
		cancelLabel="Keep booking"
		busyLabel="Cancelling…"
		{busy}
		onconfirm={() =>
			run(
				() => cancelStay(bookingId),
				() => BOOKING_CANCELLED
			)}
	/>
{/if}

<Modal bind:open={reporting} title="Report a problem" narrow>
	<form
		class="sheet"
		onsubmit={(event) => {
			event.preventDefault();
			void run(
				() => reportProblem(bookingId, details),
				() => REPORT_SENT
			);
		}}
	>
		<label>
			<span>What happened?</span>
			<textarea bind:value={details} rows="5" maxlength="4000" required></textarea>
		</label>
		<Button type="submit" fullWidth loading={busy} disabled={!details.trim()}>Send report</Button>
	</form>
</Modal>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-top: 12px;
		padding-top: 24px;
		border-top: 1px solid var(--bg-hairline);
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	p {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.words {
		white-space: pre-line;
	}
	.sheet {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 15px;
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
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
</style>
