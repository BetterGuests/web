<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import {
		forgetHostListing,
		type AskToDelete,
		type HostListing
	} from '#lib/stays/hostListings.ts';
	import {
		deletedNotice,
		refusalReport,
		removalTitle,
		removalWarning,
		removeEach
	} from '#lib/stays/listingRemoval.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		ondeleted: (ids: readonly string[]) => void;
		onfinished: () => void;
		children: Snippet<[AskToDelete]>;
	}

	let { ondeleted, onfinished, children }: Props = $props();

	const ctx = useClerkContext();

	let doomed = $state.raw<readonly HostListing[]>([]);
	let confirming = $state(false);
	let deleting = $state(false);
	let failure = $state('');
	let blocked = $state(false);

	function ask(targets: readonly HostListing[]) {
		if (!deleting) {
			doomed = targets;
			failure = '';
			blocked = false;
		}
		confirming = true;
	}

	function drop(gone: readonly string[]) {
		const userId = ctx.auth.userId;
		if (userId) for (const listingId of gone) forgetHostListing(userId, listingId);
		ondeleted(gone);
	}

	async function destroy() {
		if (deleting) return;
		deleting = true;
		failure = '';
		const targets = doomed;
		const { gone, kept } = await removeEach(
			targets.map((listing) => listing.id),
			deleteListing,
			failureOf
		);
		drop(gone);
		deleting = false;
		if (gone.length) showToast(deletedNotice(gone.length), { tone: 'info' });
		if (!kept.length) {
			confirming = false;
			onfinished();
			return;
		}
		const refused = kept.map(({ id, reason }) => ({
			title: targets.find((listing) => listing.id === id)?.title ?? '',
			reason
		}));
		doomed = targets.filter((listing) => kept.some(({ id }) => id === listing.id));
		blocked = kept.every(({ final }) => final);
		failure = refusalReport(gone.length, refused);
		confirming = true;
	}
</script>

{@render children(ask)}

<ConfirmDelete
	bind:open={confirming}
	title={removalTitle(doomed.length)}
	message={removalWarning(doomed.length)}
	busy={deleting}
	{blocked}
	error={failure}
	onconfirm={destroy}
/>
