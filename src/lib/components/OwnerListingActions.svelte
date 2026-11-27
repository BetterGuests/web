<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import { Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import { forgetHostListing } from '#lib/stays/hostListings.ts';
	import { alreadyGone, DELETE_WARNING, refusalReason } from '#lib/stays/listingRemoval.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	let { listingId }: { listingId: string } = $props();

	const ctx = useClerkContext();

	let ownedId = $state('');
	let confirming = $state(false);
	let deleting = $state(false);
	let failure = $state('');

	$effect(() => {
		const id = listingId;
		let stale = false;
		ownedId = '';
		if (!ctx.auth.userId) return;
		listHostListings()
			.then((listings) => {
				if (!stale && listings.some((listing) => listing.id === id)) ownedId = id;
			})
			.catch((error: unknown) => {
				console.warn('Could not check who owns this listing', error);
			});
		return () => {
			stale = true;
		};
	});

	async function leaveDeleted() {
		const userId = ctx.auth.userId;
		if (userId) forgetHostListing(userId, listingId);
		confirming = false;
		showToast('Listing deleted', { tone: 'info' });
		await goto(resolve('/hosting/listings'), { replace: true, refreshAll: true });
	}

	async function destroy() {
		if (deleting) return;
		deleting = true;
		failure = '';
		try {
			await deleteListing(listingId);
			await leaveDeleted();
		} catch (error) {
			const refused = failureOf(error);
			if (alreadyGone(refused)) await leaveDeleted();
			else failure = refusalReason(refused);
		} finally {
			deleting = false;
		}
	}
</script>

{#if ownedId === listingId}
	<section class="owner" aria-label="Your listing">
		<span class="note">This is your listing.</span>
		<div class="actions">
			<Button
				variant="secondary"
				size="md"
				href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
			>
				Edit
			</Button>
			<Button
				variant="danger"
				size="md"
				onclick={() => {
					failure = '';
					confirming = true;
				}}
			>
				Delete listing
			</Button>
		</div>
	</section>
	<ConfirmDelete
		bind:open={confirming}
		title="Delete listing"
		message={DELETE_WARNING}
		busy={deleting}
		error={failure}
		onconfirm={destroy}
	/>
{/if}

<style>
	.owner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 20px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.note {
		font-size: 15px;
		font-weight: 500;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
</style>
