<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import '#lib/brand/components/stay-row.css';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let listings = $state<HostListing[]>([]);

	let failure = $state<unknown>(null);

	async function load() {
		phase = 'loading';
		try {
			listings = await listHostListings();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Listings">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="220px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		<ul class="bg-stay-list places" use:dragScroll>
			{#each listings as listing (listing.id)}
				<li class="bg-stay-item">
					<HostPlaceCard {listing} />
				</li>
			{/each}
			<li class="bg-stay-item">
				<CreateCard label="Create listing" href={resolve('/hosting/new')} />
			</li>
		</ul>
	{/if}
</DashboardPage>

<style>
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
