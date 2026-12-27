<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import { onMount } from 'svelte';
	import { armSandSound } from '#lib/ui/sandSound.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import {
		forgetHostListing,
		type AskToDelete,
		type HostListing
	} from '#lib/stays/hostListings.ts';
	import {
		BACKGROUND_AFTER_MS,
		backgroundNotice,
		deletedNotice,
		lateRefusalReport,
		outlasts,
		refusalReport,
		removalTitle,
		removalWarning,
		removeEach,
		type Refusal
	} from '#lib/stays/listingRemoval.ts';
	import { showListings } from '#lib/stays/hiddenListings.ts';
	import { showBanner } from '#lib/notifications/banners.svelte.ts';
	import { CONFIRMATION_ICON, showToast } from '#lib/ui/toast.svelte.ts';

	const BACKGROUND_NOTICE_MS = 10_000;
	const LATE_REFUSAL_MS = 12_000;

	interface Props {
		ondeleted: (ids: readonly string[]) => void | Promise<void>;
		onfinished: () => void;
		children: Snippet<[AskToDelete]>;
	}

	let { ondeleted, onfinished, children }: Props = $props();

	const ctx = useClerkContext();

	onMount(armSandSound);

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

	function forget(userId: string | null | undefined, gone: readonly string[]) {
		if (userId) for (const listingId of gone) forgetHostListing(userId, listingId);
	}

	function named(kept: readonly Refusal[], targets: readonly HostListing[]) {
		return kept.map(({ id, reason }) => ({
			title: targets.find((listing) => listing.id === id)?.title ?? '',
			reason
		}));
	}

	async function destroy() {
		if (deleting) return;
		deleting = true;
		failure = '';
		const userId = ctx.auth.userId;
		const targets = doomed;
		const ids = targets.map((listing) => listing.id);
		const removal = removeEach(ids, deleteListing, failureOf);
		if (await outlasts(removal, BACKGROUND_AFTER_MS)) {
			confirming = false;
			showBanner({
				...backgroundNotice(ids.length),
				icon: CONFIRMATION_ICON,
				ms: BACKGROUND_NOTICE_MS
			});
			await ondeleted(ids);
			deleting = false;
			onfinished();
			const { gone, kept } = await removal;
			forget(userId, gone);
			showListings(kept.map(({ id }) => id));
			if (kept.length) {
				showToast(lateRefusalReport(gone.length, named(kept, targets)), { ms: LATE_REFUSAL_MS });
			} else {
				showToast(deletedNotice(gone.length), { tone: 'info' });
			}
			return;
		}
		const { gone, kept } = await removal;
		if (!kept.length) confirming = false;
		forget(userId, gone);
		await ondeleted(gone);
		deleting = false;
		if (gone.length) showToast(deletedNotice(gone.length), { tone: 'info' });
		if (!kept.length) {
			onfinished();
			return;
		}
		doomed = targets.filter((listing) => kept.some(({ id }) => id === listing.id));
		blocked = kept.every(({ final }) => final);
		failure = refusalReport(gone.length, named(kept, targets));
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
