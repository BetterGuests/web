<script lang="ts">
	import { cancelStay, getCancellationOptions, reportProblem } from '#lib/api/cancellations.ts';
	import { formatMoney } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { cancelledHeadline } from '#lib/trips/cancellation.ts';
	import { bookingCancelledNotice, REPORT_SENT } from '#lib/trips/notices.ts';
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

	const money = (cents: number) => formatMoney(cents, options?.currency ?? 'usd');
	const isGuest = $derived(options?.role === 'guest');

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

	function cancelledNotice(updated: CancellationOptions): string {
		const refundCents = updated.cancellation?.refundCents ?? 0;
		const refund = refundCents > 0 ? formatMoney(refundCents, updated.currency) : undefined;
		return bookingCancelledNotice(updated.role, refund);
	}

	function cancellationWarning(terms: CancellationOptions): string {
		if (terms.role !== 'guest') {
			return `Your guest gets back all ${money(terms.refundCents)}. These dates stay blocked.\nThree cancellations in 12 months pause the listing.`;
		}
		const lines = [`You get back ${money(terms.refundCents)} of ${money(terms.amountCents)}.`];
		if (terms.cleaningFeeCents) {
			lines.push(`That includes your whole ${money(terms.cleaningFeeCents)} cleaning fee.`);
		}
		if (terms.freeUntil) {
			lines.push(`Full refund until ${formatMoment(terms.freeUntil, timeZone)}.`);
		}
		return lines.join('\n');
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
		<p role="alert">We could not load cancel and refund details.</p>
		<Button variant="secondary" fullWidth onclick={() => load(bookingId, phase)}>Try again</Button>
	</section>
{/if}

{#if options?.cancellation}
	<section class="card">
		<h2>{cancelledHeadline(options.cancellation.cancelledBy)}</h2>
		<p>
			{#if options.cancellation.refundFailed}
				The {money(options.cancellation.refundCents)} refund to {isGuest
					? 'your card'
					: 'the guest'} did not go through. Our team has to send it another way.
			{:else if options.cancellation.refundReturned}
				{money(options.cancellation.refundCents)} was returned to {isGuest ? 'you' : 'the guest'} another
				way.
			{:else if options.cancellation.refundCents > 0}
				{money(options.cancellation.refundCents)}
				{options.cancellation.refunded ? 'was refunded to' : 'is on its way back to'}
				{isGuest ? 'your card' : 'the guest'}.
			{:else if options.cancellation.cancelledBy === 'expired' || options.cancellation.cancelledBy === 'team'}
				No charge was made.
			{:else}
				No refund was due.
			{/if}
		</p>
	</section>
{/if}

{#if options?.report}
	<section class="card">
		<h2>{options.report.resolved ? 'Report reviewed' : 'Problem reported'}</h2>
		<p class="words">{options.report.details}</p>
		<p>
			{options.report.resolved
				? `Refund: ${money(options.report.refundCents)}. ${options.report.note}`
				: 'Our team is looking at it. The host payout waits until then.'}
			{#if options.report.refundFailed}
				The refund did not go through. Our team has to send it another way.
			{/if}
		</p>
	</section>
{/if}

{#if options?.canReport && options.reportClosesAt}
	<section class="card">
		<h2>Something wrong?</h2>
		<p>
			If you cannot get in, or the place is not as described, report it by
			{formatMoment(options.reportClosesAt, timeZone)}.
		</p>
		<Button variant="secondary" fullWidth onclick={() => (reporting = true)}>
			Report a problem
		</Button>
	</section>
{/if}

{#if options?.canCancel}
	<Button variant="ghost" onclick={() => (confirming = true)}>Cancel booking</Button>

	<ConfirmDelete
		bind:open={confirming}
		title="Cancel this booking?"
		message={cancellationWarning(options)}
		confirmLabel="Cancel booking"
		cancelLabel="Keep booking"
		busyLabel="Cancelling…"
		{busy}
		onconfirm={() => run(() => cancelStay(bookingId, options?.refundCents ?? 0), cancelledNotice)}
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
		padding-top: 14px;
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
