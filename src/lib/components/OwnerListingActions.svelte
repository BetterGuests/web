<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import CardMenu from '#lib/components/CardMenu.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import { forgetHostListing } from '#lib/stays/hostListings.ts';
	import {
		alreadyGone,
		refusalReason,
		removalTitle,
		removalWarning
	} from '#lib/stays/listingRemoval.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	let { listingId, title }: { listingId: string; title: string } = $props();

	const ctx = useClerkContext();

	let confirming = $state(false);
	let deleting = $state(false);
	let failure = $state('');

	async function leaveDeleted() {
		const userId = ctx.auth.userId;
		if (userId) forgetHostListing(userId, listingId);
		confirming = false;
		showToast('Listing deleted', { tone: 'info' });
		await goto(resolve('/hosting/listings'), { replace: true, refreshAll: true });
	}

	function edit() {
		void goto(resolve('/hosting/listings/[listingId]/photos', { listingId }));
	}

	function askToDelete() {
		failure = '';
		confirming = true;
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

<CardMenu label={title} editLabel="Edit" onedit={edit} ondelete={askToDelete} />
<ConfirmDelete
	bind:open={confirming}
	title={removalTitle(1)}
	message={removalWarning(1)}
	busy={deleting}
	error={failure}
	onconfirm={destroy}
/>
