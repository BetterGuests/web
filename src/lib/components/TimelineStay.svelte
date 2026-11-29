<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import MessageGuestButton from '#lib/components/MessageGuestButton.svelte';
	import { arrivalNote, type TimelineBar } from '#lib/stays/timeline.ts';

	let { bar, today }: { bar: TimelineBar<BookingDetail>; today: string } = $props();

	const stay = $derived(bar.stay);
	const note = $derived(arrivalNote(stay, today));
	const firstName = $derived(stay.guestName.trim().split(/\s+/)[0]);
	const paid = $derived(stay.status === 'confirmed' || stay.status === 'completed');
</script>

<li
	class="bar"
	class:waiting={!paid}
	class:arriving={paid && stay.startsOn === today}
	class:began-earlier={bar.from === 0}
	style:--from={bar.from}
	style:--length={bar.to - bar.from}
	style:--lane={bar.lane}
>
	<a
		class="stay"
		href={resolve('/hosting/reservations/[bookingId]', { bookingId: stay.id })}
		aria-label="{stay.guestName}, {stay.listingTitle}. {note}. {formatRange(
			stay.startsOn,
			stay.endsOn
		)}"
	></a>
	<span class="head">
		<MessageGuestButton bookingId={stay.id} guestName={stay.guestName} />
		<span class="who" aria-hidden="true">
			<span class="name">{firstName}</span>
			<span class="note">{note}</span>
		</span>
	</span>
</li>

<style>
	.bar {
		position: absolute;
		top: calc(var(--track-pad) + var(--lane) * var(--lane-height));
		left: calc(var(--from) * var(--day) + 2px);
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: calc(var(--length) * var(--day) - 4px);
		height: calc(var(--lane-height) - 6px);
		overflow: clip;
		container-type: inline-size;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
		color: var(--bg-ground);
		box-shadow: var(--bg-shadow-rest);
		transition:
			translate var(--bg-card-time) var(--bg-card-ease),
			box-shadow var(--bg-card-time) var(--bg-card-ease);
	}
	.began-earlier {
		border-start-start-radius: 0;
		border-end-start-radius: 0;
	}
	.arriving {
		background: var(--bg-accent);
		color: var(--bg-on-accent);
	}
	.waiting {
		border: 1.5px dashed var(--bg-sand-ink);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.stay {
		position: absolute;
		inset: 0;
	}
	.head {
		position: sticky;
		left: calc(var(--label) + 4px);
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		max-width: 100%;
		padding-inline: 6px 12px;
		box-sizing: border-box;
		pointer-events: none;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.25;
	}
	.name,
	.note {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-size: 14px;
		font-weight: 600;
	}
	.note {
		font-size: 12px;
	}
	.stay:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -4px;
		border-radius: var(--bg-radius-pill);
	}
	@container (max-width: 130px) {
		.note {
			display: none;
		}
	}
	@media (hover: hover) {
		.bar:hover {
			translate: 0 -2px;
			box-shadow: var(--bg-shadow-lift);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
		.bar:hover {
			translate: none;
		}
	}
</style>
