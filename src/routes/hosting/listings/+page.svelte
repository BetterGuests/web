<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import '#lib/brand/components/stay-row.css';
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ManagedPlaceCard from '#lib/components/ManagedPlaceCard.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { forgetHostListing, type HostListing } from '#lib/stays/hostListings.ts';
	import { DELETE_WARNING, removeEach } from '#lib/stays/listingRemoval.ts';
	import { takePmsPass } from '#lib/stays/pmsHandoff.ts';
	import { notePmsImport, pmsImports } from '#lib/stays/pmsImports.svelte.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let listings = $state<HostListing[]>([]);

	let failure = $state<unknown>(null);

	const ctx = useClerkContext();

	const signedIn = takePmsPass();
	let importing = $state(signedIn !== null);

	let doomed = $state('');
	let confirming = $state(false);
	let deleting = $state(false);
	let refusal = $state('');

	function ask(listingId: string) {
		doomed = listingId;
		refusal = '';
		confirming = true;
	}

	async function destroy() {
		if (deleting) return;
		deleting = true;
		refusal = '';
		const { gone, reason } = await removeEach([doomed], deleteListing, failureOf);
		deleting = false;
		if (!gone.length) {
			refusal = `The listing was not deleted. ${reason}`;
			return;
		}
		const userId = ctx.auth.userId;
		if (userId) for (const listingId of gone) forgetHostListing(userId, listingId);
		listings = listings.filter((listing) => !gone.includes(listing.id));
		confirming = false;
		showToast('Listing deleted', { tone: 'info' });
	}

	async function refreshQuietly() {
		try {
			listings = await listHostListings();
		} catch {
			return;
		}
	}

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

	const importsAtMount = untrack(() => pmsImports.count);

	$effect(() => {
		if (pmsImports.count > importsAtMount) untrack(() => void refreshQuietly());
	});
</script>

<DashboardPage title="Listings">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="220px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		<PmsPrompt onimported={notePmsImport} />
		<ul class="bg-stay-list places" use:dragScroll>
			{#each listings as listing (listing.id)}
				<li class="bg-stay-item">
					<ManagedPlaceCard
						{listing}
						ondelete={() => {
							ask(listing.id);
						}}
					/>
				</li>
			{/each}
			<li class="bg-stay-item">
				<CreateCard label="Create listing" href={resolve('/hosting/new')} />
			</li>
		</ul>
	{/if}
</DashboardPage>

{#if signedIn}
	<PmsImportOverlay
		bind:open={importing}
		start={signedIn.provider}
		pass={signedIn.pass}
		onimported={notePmsImport}
	/>
{/if}

<ConfirmDelete
	bind:open={confirming}
	title="Delete listing"
	message={DELETE_WARNING}
	busy={deleting}
	error={refusal}
	onconfirm={destroy}
/>

<style>
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
