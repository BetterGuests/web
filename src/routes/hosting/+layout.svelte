<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import HostHubShell from '#lib/components/HostHubShell.svelte';

	let { children }: { children: Snippet } = $props();

	const HUB_ROUTES: readonly string[] = [
		'/hosting',
		'/hosting/listings',
		'/hosting/listings/[listingId]',
		'/hosting/payouts',
		'/hosting/discounts',
		'/hosting/requests',
		'/hosting/reservations/[bookingId]'
	];
	const inHub = $derived(HUB_ROUTES.includes(page.route.id ?? ''));
</script>

{#if inHub}
	<HostHubShell>
		{@render children()}
	</HostHubShell>
{:else}
	{@render children()}
{/if}
