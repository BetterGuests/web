<script lang="ts">
	import { resolve } from '$app/paths';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import { isNewListingPageOn } from '#lib/features.ts';
</script>

{#if isNewListingPageOn()}
	<CreateCard label="Create listing" href={resolve('/hosting/new')} />
{:else}
	<CreateCard label="Import places" href={resolve('/onboarding/step-2-import')} />
{/if}
