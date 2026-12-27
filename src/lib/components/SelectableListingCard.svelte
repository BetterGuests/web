<script lang="ts">
	import ManagedPlaceCard from '#lib/components/ManagedPlaceCard.svelte';
	import SelectMark from '#lib/components/SelectMark.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	interface Props {
		listing: HostListing;
		selecting: boolean;
		selected: boolean;
		ontoggle: () => void;
		onedit: () => void;
		ondelete: () => void;
	}

	let { listing, selecting, selected, ontoggle, onedit, ondelete }: Props = $props();
</script>

<div class="selectable">
	<div inert={selecting}>
		<ManagedPlaceCard {listing} menu={!selecting} {onedit} {ondelete} />
	</div>
	{#if selecting}
		<SelectMark label={listing.title} {selected} onclick={ontoggle} />
	{/if}
</div>

<style>
	.selectable {
		position: relative;
		min-width: 0;
	}
</style>
