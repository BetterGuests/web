<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { Avatar } from '#lib/brand/index.ts';
	import MessageGuestButton from '#lib/components/MessageGuestButton.svelte';

	let { stay }: { stay: BookingDetail } = $props();

	const WAITING: Partial<Record<BookingDetail['status'], string>> = {
		requested: 'Waiting for your answer',
		pending: 'Waiting for payment'
	};

	const waiting = $derived(WAITING[stay.status]);
</script>

<li class="row">
	<a
		class="stay"
		href={resolve('/hosting/reservations/[bookingId]', { bookingId: stay.id })}
		aria-label="{stay.guestName}, {stay.listingTitle}, {formatRange(
			stay.startsOn,
			stay.endsOn
		)}{waiting ? `. ${waiting}` : ''}"
	>
		<Avatar name={stay.guestName} src={stay.guestAvatarUrl} size="sm" />
		<span class="text">
			<span class="name">{stay.guestName}</span>
			<span class="listing">{stay.listingTitle}</span>
			{#if waiting}<span class="waiting">{waiting}</span>{/if}
		</span>
	</a>
	<MessageGuestButton bookingId={stay.id} guestName={stay.guestName} />
</li>

<style>
	.row {
		--chat-size: 44px;
		--chat-shadow: var(--bg-shadow-rest);
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
	}
	.stay {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: 12px;
		min-width: 0;
		color: inherit;
		text-decoration: none;
	}
	.stay:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-chip);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.name,
	.listing {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-size: 16px;
		font-weight: 600;
	}
	.listing {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.waiting {
		width: max-content;
		max-width: 100%;
		margin-top: 2px;
		padding: 3px 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
	}
</style>
