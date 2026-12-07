<script lang="ts">
	import { resolve } from '$app/paths';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { Stay } from '#lib/stays/types.ts';

	interface Props {
		booking: BookingDetail;
		listing: Stay | null | undefined;
	}

	let { booking, listing }: Props = $props();

	const cover = $derived(listing?.cardPhotos[0]);
	const href = $derived(
		listing === null
			? undefined
			: resolve(`/stays/${booking.listingId}?booking=${encodeURIComponent(booking.id)}` as '/')
	);
</script>

<div class="bg-squircle-lift">
<svelte:element this={href ? 'a' : 'div'} class="listing bg-squircle" {href}>
	<span class="cover">
		{#if cover}<img src={cover} alt="" />{/if}
	</span>
	<span class="text">
		<strong>{booking.listingTitle}</strong>
		<span class="muted">{booking.listingPlace}</span>
		<span class="action">
			{#if href}
				View listing<Icon name="chevron" size={14} />
			{:else}
				Listing unavailable
			{/if}
		</span>
	</span>
</svelte:element>
</div>

<style>
	.listing {
		display: flex;
		align-items: center;
		gap: 18px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 14px;
		--sq-r: 28px;
		background: var(--bg-card);
		color: inherit;
		text-decoration: none;
		transition: background var(--bg-hover-time) var(--bg-hover-ease);
	}
	a.listing:hover {
		background: var(--bg-sunken);
	}
	a.listing:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.cover {
		flex: none;
		corner-shape: squircle;
		width: 96px;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 20px;
		background: var(--bg-sunken);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	strong {
		font-size: 17px;
		font-weight: 600;
	}
	.muted {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.action {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-top: 4px;
		font-size: 14px;
		font-weight: 500;
	}
	@media (prefers-reduced-motion: reduce) {
		.listing {
			transition: none;
		}
	}
</style>
