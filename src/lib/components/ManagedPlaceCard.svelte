<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import CardMenu from '#lib/components/CardMenu.svelte';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	interface Props {
		listing: HostListing;
		menu?: boolean;
		ondelete: () => void;
	}

	let { listing, menu = true, ondelete }: Props = $props();

	let open = $state(false);

	function openMenu(event: MouseEvent) {
		if (!menu) return;
		event.preventDefault();
		open = true;
	}

	function edit() {
		void goto(resolve('/hosting/listings/[listingId]/photos', { listingId: listing.id }));
	}
</script>

<div class="managed" role="group" aria-label={listing.title} oncontextmenu={openMenu}>
	<HostPlaceCard {listing} />
	{#if menu}
		<div class="menu-spot">
			<CardMenu bind:open label={listing.title} editLabel="Edit" onedit={edit} {ondelete} />
		</div>
	{/if}
</div>

<style>
	.managed {
		position: relative;
	}
	.menu-spot {
		position: absolute;
		top: 10px;
		right: 10px;
	}
	@media (hover: hover) {
		.menu-spot {
			opacity: 0;
			transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
		}
		.managed:hover .menu-spot,
		.menu-spot:focus-within,
		.menu-spot:has(:global([aria-expanded='true'])) {
			opacity: 1;
		}
	}
</style>
