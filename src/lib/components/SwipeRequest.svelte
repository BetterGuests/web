<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { resolve } from '$app/paths';
	import { formatMoney, formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import { givenDiscount, tierName } from '#lib/stays/guestDiscount.ts';
	import { MAX_DECLINE_REASON, verdictFor, type Verdict } from '#lib/trips/swipe.ts';

	interface Props {
		request: BookingDetail;
		busy: Verdict | 'message' | null;
		error?: string;
		onaccept: () => void;
		onreject: (reason: string) => void;
		onmessage: () => void;
		onskip?: () => void;
	}

	let { request, busy, error, onaccept, onreject, onmessage, onskip }: Props = $props();

	const DRAG_SLOP_PX = 8;
	const TILT_PER_PX = 0.04;

	let card = $state<HTMLElement>();
	let start: { x: number; y: number } | null = null;
	let offset = $state(0);
	let dragging = $state(false);
	let rejecting = $state(false);
	let reason = $state('');

	const leaving = $derived(busy === 'accept' || busy === 'reject' ? busy : null);
	const leaning = $derived<Verdict | null>(
		leaving ?? (dragging ? verdictFor(offset, card?.offsetWidth ?? 0) : null)
	);
	const written = $derived(reason.trim());
	const tier = $derived(tierName(request.guestTier ?? ''));
	const given = $derived(givenDiscount(request, (cents) => formatMoney(cents, request.currency)));

	function press(event: PointerEvent) {
		const target = event.target;
		const onControl =
			target instanceof Element && target.closest('a, button, textarea, label, dialog') !== null;
		if (onControl || busy || rejecting || !event.isPrimary || event.button !== 0) return;
		start = { x: event.clientX, y: event.clientY };
	}

	function move(event: PointerEvent) {
		if (!start) return;
		const across = event.clientX - start.x;
		if (!dragging) {
			if (Math.abs(across) < DRAG_SLOP_PX) return;
			if (Math.abs(across) < Math.abs(event.clientY - start.y)) {
				start = null;
				return;
			}
			dragging = true;
			card?.setPointerCapture(event.pointerId);
		}
		event.preventDefault();
		offset = across;
	}

	function release() {
		const verdict = dragging ? verdictFor(offset, card?.offsetWidth ?? 0) : null;
		cancel();
		if (verdict === 'accept') onaccept();
		if (verdict === 'reject') rejecting = true;
	}

	function cancel() {
		start = null;
		dragging = false;
		offset = 0;
	}

	function send(event: SubmitEvent) {
		event.preventDefault();
		if (written && !busy) onreject(written);
	}

	function focusOnOpen(node: HTMLTextAreaElement) {
		node.focus();
	}
</script>

<article
	bind:this={card}
	class="card"
	class:dragging
	class:swipeable={!rejecting}
	data-leaving={leaving}
	style:transform={dragging ? `translateX(${offset}px) rotate(${offset * TILT_PER_PX}deg)` : null}
	aria-label="Request from {request.guestName}"
	onpointerdown={press}
	onpointermove={move}
	onpointerup={release}
	onpointercancel={cancel}
>
	{#if leaning}
		<span class="stamp" data-verdict={leaning} aria-hidden="true">
			{leaning === 'accept' ? 'Approve' : 'Deny'}
		</span>
	{/if}
	<h2 class="name">
		{request.guestName}
		{#if request.guestVerified}<span class="badge">Verified guest</span>{/if}
		{#if tier}<span class="badge">{tier}</span>{/if}
	</h2>
	<GuestRating bookingId={request.id} guestName={request.guestName} />
	<ReviewSummary source="guest" id={request.id} />
	<p class="meta">{request.listingTitle}</p>
	<p class="dates">{formatRange(request.startsOn, request.endsOn)}</p>
	<p class="meta">
		{request.nights}
		{request.nights === 1 ? 'night' : 'nights'} · {formatMoney(
			request.totalCents,
			request.currency
		)}
	</p>
	{#if given}<p class="meta">{given}</p>{/if}
	{#if request.cleaningFeeCents > 0}
		<p class="meta">
			Includes a {formatMoney(request.cleaningFeeCents, request.currency)} cleaning fee, refunded for
			chore photos you do not reject.
		</p>
	{/if}
	<ErrorToast message={error} />

	{#if rejecting}
		<form onsubmit={send}>
			<label>
				<span>Why are you denying {request.guestName}?</span>
				<textarea
					{@attach focusOnOpen}
					bind:value={reason}
					rows="4"
					maxlength={MAX_DECLINE_REASON}
					required></textarea>
			</label>
			<p class="meta">{request.guestName} will see this. Their card hold is released.</p>
			<div class="actions">
				<Button
					type="submit"
					size="md"
					variant="deny"
					loading={busy === 'reject'}
					disabled={!written}>Deny request</Button
				>
				<Button size="md" variant="ghost" disabled={!!busy} onclick={() => (rejecting = false)}
					>Back</Button
				>
			</div>
		</form>
	{:else}
		<div class="verdicts">
			<Button size="md" variant="deny" disabled={!!busy} onclick={() => (rejecting = true)}
				>Deny</Button
			>
			<Button
				size="md"
				variant="approve"
				loading={busy === 'accept'}
				disabled={!!busy}
				onclick={onaccept}>Approve</Button
			>
		</div>
		<a
			class="open"
			href={resolve('/hosting/reservations/[bookingId]', { bookingId: request.id })}
			aria-label="Full request details"
		>
			Details
		</a>
		<div class="actions">
			<Button size="md" variant="ghost" disabled={!!busy} onclick={onmessage}>Message</Button>
			{#if onskip}
				<Button size="md" variant="ghost" disabled={!!busy} onclick={onskip}>Skip</Button>
			{/if}
			<ReportButton
				target="guest"
				label="Report"
				name={request.guestName}
				context={{ bookingId: request.id }}
			/>
		</div>
	{/if}
</article>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		transition:
			transform 220ms ease,
			opacity 220ms ease;
	}
	.swipeable {
		touch-action: pan-y;
		cursor: grab;
	}
	.dragging {
		cursor: grabbing;
		user-select: none;
		transition: none;
	}
	.card[data-leaving='accept'] {
		transform: translateX(40%) rotate(6deg);
		opacity: 0.5;
	}
	.card[data-leaving='reject'] {
		transform: translateX(-40%) rotate(-6deg);
		opacity: 0.5;
	}
	.stamp {
		position: absolute;
		top: 18px;
		right: 18px;
		padding: 4px 14px;
		border: 2px solid currentcolor;
		border-radius: 999px;
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.stamp[data-verdict='reject'] {
		color: var(--bg-error);
	}
	.name {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 24px;
		font-weight: 600;
	}
	.badge {
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.meta,
	.dates {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.dates {
		color: var(--bg-ink);
		font-size: 18px;
	}
	.open {
		align-self: flex-start;
		margin-top: 8px;
		color: var(--bg-ink);
		font-size: 14px;
		text-underline-offset: 3px;
	}
	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}
	.verdicts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin: 14px 0 6px;
	}
	form {
		margin-top: 14px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 8px;
		font-size: 15px;
		font-weight: 500;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: 400 16px/1.4 var(--bg-sans);
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	@media (prefers-reduced-motion: reduce) {
		.card {
			transition: none;
		}
	}
</style>
