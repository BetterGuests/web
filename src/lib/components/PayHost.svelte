<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { openBookingLink } from '#lib/api/paymentLinks.ts';
	import { Button } from '#lib/brand/index.ts';
	import { keptTrip } from '#lib/requests/tripMemory.ts';
	import type { BookingPaymentLink } from '#lib/stays/paymentLink.ts';

	interface Props {
		booking: BookingDetail;
	}

	let { booking }: Props = $props();

	const CONFLICT = 409;

	let link = $state.raw<BookingPaymentLink | null>(null);
	let problem = $state('');
	let loading = $state(false);

	const dates = $derived(formatRange(booking.startsOn, booking.endsOn));
	const otherTotal = $derived(
		link?.totalCents !== undefined && link.totalCents !== booking.totalCents
			? formatMoney(link.totalCents, link.currency ?? booking.currency)
			: ''
	);

	function partyFor({ listingId, startsOn, endsOn }: BookingDetail) {
		const kept = keptTrip(listingId);
		return kept?.start === startsOn && kept.end === endsOn ? kept.party : undefined;
	}

	async function load() {
		if (loading) return;
		loading = true;
		problem = '';
		try {
			link = await openBookingLink(booking.id, partyFor(booking));
		} catch (error) {
			link = null;
			problem =
				failureOf(error).status === CONFLICT
					? `${booking.hostName}’s booking page does not show these dates as open. Message them before you pay.`
					: 'We could not load the payment page.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if link}
	<section class="pay" aria-label="Pay your host">
		<Button
			size="md"
			variant="accent"
			fullWidth
			href={link.url}
			target="_blank"
			rel="external noopener noreferrer"
		>
			Pay {booking.hostName}
		</Button>
		<p>
			Opens {link.site}.
			{link.fillsDates ? `Your dates are filled in: ${dates}.` : `Pick these dates: ${dates}.`}
			Check the dates, guests and total before you pay.
		</p>
		{#if otherTotal}
			<p role="status">
				That page shows {otherTotal}, not {formatMoney(booking.totalCents, booking.currency)}.
				Message {booking.hostName} if that looks wrong.
			</p>
		{/if}
	</section>
{:else if problem}
	<section class="pay" aria-label="Pay your host">
		<p role="alert">{problem}</p>
		<Button size="md" variant="secondary" fullWidth {loading} onclick={load}>Try again</Button>
	</section>
{/if}

<style>
	.pay {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
</style>
