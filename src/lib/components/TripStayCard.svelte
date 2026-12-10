<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { Stay } from '#lib/stays/types.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		booking: BookingDetail;
		listing: Stay | null | undefined;
	}

	let { booking, listing }: Props = $props();

	const cover = $derived(listing?.cardPhotos[0]);

	async function share() {
		const url = new URL(resolve('/stays/[id]', { id: booking.listingId }), page.url.href).href;
		try {
			if (typeof navigator.share === 'function') {
				await navigator.share({ title: booking.listingTitle, url });
				return;
			}
			await navigator.clipboard.writeText(url);
			showToast('Link copied', { tone: 'info' });
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			showToast('We couldn’t share that link. Copy it from the address bar instead.');
		}
	}
</script>

<section class="stay bg-squircle" aria-labelledby="your-stay-heading">
	<h2 id="your-stay-heading">Your stay</h2>
	<svelte:element
		this={listing ? 'a' : 'div'}
		class="listing"
		href={listing ? resolve('/stays/[id]', { id: booking.listingId }) : undefined}
		role={listing ? 'link' : undefined}
	>
		<span class="cover">
			{#if cover}<img src={cover} alt="" />{/if}
		</span>
		<span class="text">
			<strong>{booking.listingTitle}</strong>
			<span>Hosted by {booking.hostName}</span>
			<span>{formatRange(booking.startsOn, booking.endsOn)}</span>
		</span>
	</svelte:element>
	{#if listing !== null}
		<Button size="md" variant="secondary" fullWidth disabled={!listing} onclick={share}>
			Share listing
			{#snippet trailing()}<Icon name="share" size={18} />{/snippet}
		</Button>
	{/if}
</section>

<style>
	.stay {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 18px;
		font-weight: 600;
	}
	.listing {
		display: flex;
		align-items: center;
		gap: 12px;
		color: inherit;
		text-decoration: none;
	}
	.cover {
		flex: 0 0 80px;
		height: 80px;
		overflow: hidden;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 4px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.text strong {
		overflow: hidden;
		color: var(--bg-ink);
		font-size: 16px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
